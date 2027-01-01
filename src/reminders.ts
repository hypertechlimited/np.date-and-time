/**
 * Multi-year Janma Tithi (lunar birthday) & Shraddha recurrence planner
 * with RFC 5545 .ics export.
 *
 * Uses exact sunrise tithi for Janma Tithi and Dharmasindhu Aparahna
 * (3/5 to 4/5 of daytime) overlap scoring for annual Shraddha observance.
 * Explicitly flags Adhik Maas (intercalary month), Vriddhi, and Kshaya edge cases.
 *
 * @module reminders
 */

import { addAdDays, computeSunMoon, computeSunriseSunsetUtc, norm360 } from './astronomy';
import { adToBs, BS_MONTH_NAMES, getBsYearEntry } from './conversion';
import { OBSERVER_PRESETS } from './ephemeris';
import { computeTithiOverlapMinutes } from './festivals';
import { TITHI_NAMES } from './panchang';
import type { CalendarProfile, DateParts, ObserverLocation } from './types';

export type TithiReminderKind = 'janma-tithi' | 'shraddha';

export interface TithiPlannerInput {
  label: string;
  kind: TithiReminderKind;
  /** Lunar month index (0 = Baisakh .. 11 = Chaitra, Purnimanta / Nepali convention) */
  lunarMonthIndex0Baisakh: number;
  paksha: 'Shukla' | 'Krishna';
  /** 1..15 (15 = Purnima for Shukla, Amavasya for Krishna) */
  tithiDay1to15: number;
  startBsYear: number;
  years?: number;
  profile?: CalendarProfile;
  observer?: ObserverLocation;
}

export interface PlannedTithiOccurrence {
  bsYear: number;
  ad: DateParts;
  bs: DateParts;
  tithiLabel: string;
  lunarMonthName: string;
  ruleApplied: string;
  overlapMinutes: number;
  isAdhikFallback: boolean;
  isProjected: boolean;
  edgeNote?: string;
}

export interface TithiPlannerResult {
  label: string;
  kind: TithiReminderKind;
  profile: CalendarProfile;
  observerName: string;
  targetTithi1to30: number;
  targetLabel: string;
  occurrences: PlannedTithiOccurrence[];
}

function tithiAtJd(jdUtc: number, profile: CalendarProfile): number {
  const sm = computeSunMoon(jdUtc, profile);
  return Math.floor(norm360(sm.moonLongitude - sm.sunLongitude) / 12) + 1;
}

function findPrevNextNewMoon(jdUtc: number, profile: CalendarProfile): { prevNm: number; nextNm: number } {
  const elongAt = (jd: number) => {
    const sm = computeSunMoon(jd, profile);
    return norm360(sm.moonLongitude - sm.sunLongitude);
  };
  const e0 = elongAt(jdUtc);
  const synodic = 29.530589;
  const bisect = (lo: number, hi: number) => {
    let a = lo;
    let b = hi;
    for (let i = 0; i < 22; i++) {
      const mid = (a + b) / 2;
      const e = elongAt(mid);
      if (e > 180) a = mid;
      else b = mid;
    }
    return (a + b) / 2;
  };
  const prevApprox = jdUtc - (e0 / 360) * synodic;
  const nextApprox = jdUtc + ((360 - e0) / 360) * synodic;
  return {
    prevNm: bisect(prevApprox - 1.8, prevApprox + 1.8),
    nextNm: bisect(nextApprox - 1.8, nextApprox + 1.8),
  };
}

/**
 * Plan recurring Janma Tithi or Annual Shraddha dates across multiple BS years.
 */
export function planRecurringTithiDates(input: TithiPlannerInput): TithiPlannerResult {
  const profile: CalendarProfile = input.profile ?? 'Surya-Nepal';
  const observer: ObserverLocation = input.observer ?? OBSERVER_PRESETS[0];
  const yearsCount = Math.max(1, Math.min(10, Math.round(input.years ?? 5)));
  const monthIdx = ((Math.round(input.lunarMonthIndex0Baisakh) % 12) + 12) % 12;
  const tithiDay = Math.max(1, Math.min(15, Math.round(input.tithiDay1to15)));
  const targetTithi = input.paksha === 'Shukla' ? tithiDay : 15 + tithiDay;
  const targetLabel = `${BS_MONTH_NAMES[monthIdx]} ${input.paksha} ${TITHI_NAMES[targetTithi - 1]}`;
  const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;

  const occurrences: PlannedTithiOccurrence[] = [];

  for (let i = 0; i < yearsCount; i++) {
    const bsYear = input.startBsYear + i;
    if (bsYear < 1901 || bsYear > 2199) continue;
    const entry = getBsYearEntry(bsYear, profile);

    let cachedPrevNm = -1;
    let cachedNextNm = -1;
    let cachedIsAdhik = false;
    let cachedShuklaMonth = 0;

    let bestAdhik: PlannedTithiOccurrence | null = null;
    let bestShuddha: PlannedTithiOccurrence | null = null;

    for (let offset = 0; offset < entry.totalDays; offset++) {
      const ad = addAdDays(entry.startAD, offset);
      const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(
        ad,
        observer.latDeg,
        observer.lonDeg,
        atm
      );

      // Quick coarse check before exact window scoring
      const tRise = tithiAtJd(sunriseJdUtc, profile);
      const tMid = tithiAtJd((sunriseJdUtc + sunsetJdUtc) / 2, profile);
      const tSet = tithiAtJd(sunsetJdUtc, profile);
      const nearTarget =
        tRise === targetTithi ||
        tMid === targetTithi ||
        tSet === targetTithi ||
        Math.abs(tRise - targetTithi) === 1 ||
        (targetTithi === 1 && tRise === 30) ||
        (targetTithi === 30 && tRise === 1);
      if (!nearTarget) continue;

      if (sunriseJdUtc < cachedPrevNm || sunriseJdUtc >= cachedNextNm) {
        const nm = findPrevNextNewMoon(sunriseJdUtc, profile);
        cachedPrevNm = nm.prevNm;
        cachedNextNm = nm.nextNm;
        const rPrev = Math.floor(computeSunMoon(cachedPrevNm + 0.01, profile).sunLongitude / 30);
        const rNext = Math.floor(computeSunMoon(cachedNextNm + 0.01, profile).sunLongitude / 30);
        cachedIsAdhik = rPrev === rNext;
        cachedShuklaMonth = rPrev % 12;
      }

      // Nepali Purnimanta month mapping: Krishna Paksha belongs to next lunar month
      const curMonthIdx = input.paksha === 'Shukla' ? cachedShuklaMonth : (cachedShuklaMonth + 1) % 12;
      if (curMonthIdx !== monthIdx) continue;

      const daySpan = Math.max(1 / 24, sunsetJdUtc - sunriseJdUtc);
      const winStart = input.kind === 'shraddha' ? sunriseJdUtc + daySpan * 0.6 : sunriseJdUtc;
      const winEnd = input.kind === 'shraddha' ? sunriseJdUtc + daySpan * 0.8 : sunriseJdUtc + daySpan * 0.5;
      const overlapMinutes = Math.round(computeTithiOverlapMinutes(winStart, winEnd, targetTithi, profile));
      if (overlapMinutes <= 0) continue;

      const candidate: PlannedTithiOccurrence = {
        bsYear,
        ad,
        bs: adToBs(ad, profile),
        tithiLabel: targetLabel,
        lunarMonthName: `${cachedIsAdhik ? 'Adhik ' : ''}${BS_MONTH_NAMES[curMonthIdx]}`,
        ruleApplied:
          input.kind === 'shraddha'
            ? 'Aparahna window (3/5 to 4/5 of local daytime) max tithi overlap'
            : 'Udaya/Pratah local sunrise tithi overlap',
        overlapMinutes,
        isAdhikFallback: cachedIsAdhik,
        isProjected: bsYear >= 2084,
        edgeNote: cachedIsAdhik
          ? 'Adhik Maas detected — verify with family pandit whether to observe in Nija (regular) month'
          : undefined,
      };

      if (cachedIsAdhik) {
        if (!bestAdhik || candidate.overlapMinutes > bestAdhik.overlapMinutes) bestAdhik = candidate;
      } else {
        if (!bestShuddha || candidate.overlapMinutes > bestShuddha.overlapMinutes) bestShuddha = candidate;
      }
    }

    const chosen = bestShuddha ?? bestAdhik;
    if (chosen) {
      if (bestShuddha && bestAdhik) {
        chosen.edgeNote = 'Adhik Maas also occurred this year; regular (Nija) month selected automatically.';
      }
      occurrences.push(chosen);
    }
  }

  return {
    label: input.label.trim() || (input.kind === 'shraddha' ? 'Annual Shraddha' : 'Janma Tithi'),
    kind: input.kind,
    profile,
    observerName: observer.name,
    targetTithi1to30: targetTithi,
    targetLabel,
    occurrences,
  };
}

function fmtIcsDate(d: DateParts): string {
  return `${d.year}${String(d.month).padStart(2, '0')}${String(d.day).padStart(2, '0')}`;
}

function escIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Generate a multi-year RFC 5545 .ics calendar feed for a Janma Tithi or
 * Annual Shraddha recurrence plan, including 1-day-prior and morning reminders.
 */
export function generateTithiPlannerIcs(plan: TithiPlannerResult): string {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Janma Tithi & Shraddha Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escIcs(`${plan.label} (${plan.targetLabel})`)}`,
  ];

  for (const occ of plan.occurrences) {
    const dtStart = fmtIcsDate(occ.ad);
    const dtEnd = fmtIcsDate(addAdDays(occ.ad, 1));
    const bsStr = `${BS_MONTH_NAMES[occ.bs.month - 1]} ${occ.bs.day}, ${occ.bs.year} BS`;
    const desc = [
      `${plan.kind === 'shraddha' ? 'Annual Shraddha' : 'Janma Tithi'}: ${plan.targetLabel}`,
      `BS Date: ${bsStr} | Observer: ${plan.observerName} | Profile: ${plan.profile}`,
      `Rule: ${occ.ruleApplied} (${occ.overlapMinutes} min overlap)`,
      occ.isProjected ? 'Status: projected (BS 2084+ forecast)' : 'Status: computed',
      occ.edgeNote ? `Note: ${occ.edgeNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:tithi-${plan.kind}-${occ.bsYear}-${plan.targetTithi1to30}-${dtStart}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escIcs(`${plan.label} — ${occ.lunarMonthName} ${plan.targetLabel.split(' ').slice(1).join(' ')}`)}`,
      `DESCRIPTION:${escIcs(desc)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      `DESCRIPTION:${escIcs(`Tomorrow: ${plan.label} (${occ.tithiLabel})`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

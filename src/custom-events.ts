/**
 * User-authored Custom Days & Festivals Engine for nMiti Core.
 *
 * Lets users build custom BS annual days, Lunar Tithi festivals/observances
 * (powered by our sunrise & Dharmasindhu Aparahna overlap engine), AD annual
 * dates, or one-time personal/community events — all resolved purely offline.
 *
 * @module custom-events
 */

import { addAdDays } from './astronomy';
import { adToBs, BS_MONTH_NAMES, bsToAd, getBsYearEntry, isValidAdDate } from './conversion';
import { OBSERVER_PRESETS } from './ephemeris';
import { TITHI_NAMES } from './panchang';
import { planRecurringTithiDates } from './reminders';
import type { CalendarProfile, DateParts, ObserverLocation } from './types';

export type CustomEventCategory = 'festival' | 'personal' | 'memorial' | 'community';
export type CustomEventRecurrence = 'bs-annual' | 'lunar-tithi' | 'ad-annual' | 'one-time';

export interface CustomEventRule {
  id: string;
  title: string;
  titleNe?: string;
  category: CustomEventCategory;
  recurrence: CustomEventRecurrence;
  bsYear?: number;
  bsMonth?: number; // 1..12
  bsDay?: number; // 1..32
  adYear?: number;
  adMonth?: number; // 1..12
  adDay?: number; // 1..31
  lunarMonthIndex0Baisakh?: number; // 0..11
  paksha?: 'Shukla' | 'Krishna';
  tithiDay1to15?: number; // 1..15
  observance?: 'sunrise' | 'aparahna';
  notes?: string;
  createdAt?: string;
}

export interface ResolvedCustomEvent {
  id: string;
  ruleId: string;
  title: string;
  titleNe?: string;
  category: CustomEventCategory;
  recurrence: CustomEventRecurrence;
  bs: DateParts;
  ad: DateParts;
  bsIso: string;
  adIso: string;
  ruleSummary: string;
  tithiName?: string;
  notes?: string;
}

function fmtIso(d: DateParts): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

function fmtIcsDate(d: DateParts): string {
  return `${d.year}${String(d.month).padStart(2, '0')}${String(d.day).padStart(2, '0')}`;
}

function escIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function csvCell(v: string | number | undefined): string {
  const s = v === undefined ? '' : String(v);
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function clampInt(val: unknown, min: number, max: number): number | undefined {
  const n = Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(min, Math.min(max, Math.round(n)));
}

/**
 * Validate and normalize user-saved or backup-restored custom event rules.
 */
export function sanitizeCustomEvents(raw: unknown): CustomEventRule[] {
  if (!Array.isArray(raw)) return [];
  const validCategories = new Set<CustomEventCategory>([
    'festival',
    'personal',
    'memorial',
    'community',
  ]);
  const validRecurrences = new Set<CustomEventRecurrence>([
    'bs-annual',
    'lunar-tithi',
    'ad-annual',
    'one-time',
  ]);

  const out: CustomEventRule[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim().slice(0, 80) : '';
    if (!title) continue;

    const recurrence: CustomEventRecurrence = validRecurrences.has(rec.recurrence as CustomEventRecurrence)
      ? (rec.recurrence as CustomEventRecurrence)
      : 'bs-annual';
    const category: CustomEventCategory = validCategories.has(rec.category as CustomEventCategory)
      ? (rec.category as CustomEventCategory)
      : 'personal';

    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim().slice(0, 64)
        : `custom-${out.length + 1}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 16)}`;

    const normalized: CustomEventRule = {
      id,
      title,
      titleNe: typeof rec.titleNe === 'string' && rec.titleNe.trim() ? rec.titleNe.trim().slice(0, 80) : undefined,
      category,
      recurrence,
      bsYear: clampInt(rec.bsYear, 1901, 2199),
      bsMonth: clampInt(rec.bsMonth, 1, 12),
      bsDay: clampInt(rec.bsDay, 1, 32),
      adYear: clampInt(rec.adYear, 1844, 2150),
      adMonth: clampInt(rec.adMonth, 1, 12),
      adDay: clampInt(rec.adDay, 1, 31),
      lunarMonthIndex0Baisakh: clampInt(rec.lunarMonthIndex0Baisakh, 0, 11),
      paksha: rec.paksha === 'Krishna' ? 'Krishna' : 'Shukla',
      tithiDay1to15: clampInt(rec.tithiDay1to15, 1, 15),
      observance: rec.observance === 'aparahna' ? 'aparahna' : 'sunrise',
      notes: typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim().slice(0, 240) : undefined,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt.slice(0, 40) : undefined,
    };

    out.push(normalized);
    if (out.length >= 200) break;
  }
  return out;
}

/**
 * Resolve all user-defined rules that fall inside `bsYear` using the core
 * Bikram Sambat and Dharmasindhu Panchang engines.
 */
export function resolveCustomEventsForBsYear(
  rules: readonly CustomEventRule[],
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): ResolvedCustomEvent[] {
  if (!Array.isArray(rules) || rules.length === 0) return [];
  if (bsYear < 1901 || bsYear > 2199) return [];

  const yearEntry = getBsYearEntry(bsYear, profile);
  const startAdIso = fmtIso(yearEntry.startAD);
  const endAdIso = fmtIso(addAdDays(yearEntry.startAD, yearEntry.totalDays - 1));
  const out: ResolvedCustomEvent[] = [];

  for (const rule of rules) {
    if (rule.recurrence === 'bs-annual') {
      const m = clampInt(rule.bsMonth, 1, 12) ?? 1;
      const maxLen = yearEntry.monthLengths[m - 1];
      const reqDay = clampInt(rule.bsDay, 1, 32) ?? 1;
      const d = Math.min(reqDay, maxLen);
      const bs: DateParts = { year: bsYear, month: m, day: d };
      const ad = bsToAd(bs, profile);
      const clampNote = d !== reqDay ? ` (clamped from day ${reqDay} to month max ${maxLen})` : '';
      out.push({
        id: `${rule.id}:${bsYear}`,
        ruleId: rule.id,
        title: rule.title,
        titleNe: rule.titleNe,
        category: rule.category,
        recurrence: rule.recurrence,
        bs,
        ad,
        bsIso: fmtIso(bs),
        adIso: fmtIso(ad),
        ruleSummary: `BS Annual · ${BS_MONTH_NAMES[m - 1]} ${d}${clampNote}`,
        notes: rule.notes,
      });
      continue;
    }

    if (rule.recurrence === 'lunar-tithi') {
      const mIdx = clampInt(rule.lunarMonthIndex0Baisakh, 0, 11) ?? 0;
      const paksha = rule.paksha === 'Krishna' ? 'Krishna' : 'Shukla';
      const tithiDay = clampInt(rule.tithiDay1to15, 1, 15) ?? 1;
      const kind = rule.observance === 'aparahna' ? 'shraddha' : 'janma-tithi';
      const plan = planRecurringTithiDates({
        label: rule.title,
        kind,
        lunarMonthIndex0Baisakh: mIdx,
        paksha,
        tithiDay1to15: tithiDay,
        startBsYear: bsYear,
        years: 1,
        profile,
        observer,
      });
      for (const occ of plan.occurrences) {
        const tIdx = paksha === 'Shukla' ? tithiDay : 15 + tithiDay;
        out.push({
          id: `${rule.id}:${bsYear}`,
          ruleId: rule.id,
          title: rule.title,
          titleNe: rule.titleNe,
          category: rule.category,
          recurrence: rule.recurrence,
          bs: occ.bs,
          ad: occ.ad,
          bsIso: fmtIso(occ.bs),
          adIso: fmtIso(occ.ad),
          ruleSummary: `${occ.lunarMonthName} ${paksha} ${TITHI_NAMES[tIdx - 1]} (${kind === 'shraddha' ? 'Aparahna' : 'Sunrise'})`,
          tithiName: `${paksha} ${TITHI_NAMES[tIdx - 1]}`,
          notes: rule.notes ?? occ.edgeNote,
        });
      }
      continue;
    }

    if (rule.recurrence === 'ad-annual') {
      const m = clampInt(rule.adMonth, 1, 12) ?? 1;
      const reqDay = clampInt(rule.adDay, 1, 31) ?? 1;
      const candidateYears = [yearEntry.startAD.year, yearEntry.startAD.year + 1];
      for (const adYr of candidateYears) {
        const isLeap = (adYr % 4 === 0 && adYr % 100 !== 0) || adYr % 400 === 0;
        const maxDaysInFeb = isLeap ? 29 : 28;
        const clampedDay = m === 2 ? Math.min(reqDay, maxDaysInFeb) : reqDay;
        const candAd: DateParts = { year: adYr, month: m, day: clampedDay };
        if (!isValidAdDate(candAd)) continue;
        const iso = fmtIso(candAd);
        if (iso < startAdIso || iso > endAdIso) continue;
        const bs = adToBs(candAd, profile);
        if (bs.year !== bsYear) continue;
        out.push({
          id: `${rule.id}:${adYr}`,
          ruleId: rule.id,
          title: rule.title,
          titleNe: rule.titleNe,
          category: rule.category,
          recurrence: rule.recurrence,
          bs,
          ad: candAd,
          bsIso: fmtIso(bs),
          adIso: iso,
          ruleSummary: `AD Annual · ${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`,
          notes: rule.notes,
        });
      }
      continue;
    }

    if (rule.recurrence === 'one-time') {
      if (rule.bsYear === bsYear && rule.bsMonth && rule.bsDay) {
        const maxLen = yearEntry.monthLengths[rule.bsMonth - 1];
        const d = Math.min(rule.bsDay, maxLen);
        const bs: DateParts = { year: bsYear, month: rule.bsMonth, day: d };
        const ad = bsToAd(bs, profile);
        out.push({
          id: `${rule.id}:${bsYear}`,
          ruleId: rule.id,
          title: rule.title,
          titleNe: rule.titleNe,
          category: rule.category,
          recurrence: rule.recurrence,
          bs,
          ad,
          bsIso: fmtIso(bs),
          adIso: fmtIso(ad),
          ruleSummary: `One-time · BS ${fmtIso(bs)}`,
          notes: rule.notes,
        });
      } else if (rule.adYear && rule.adMonth && rule.adDay) {
        const ad: DateParts = { year: rule.adYear, month: rule.adMonth, day: rule.adDay };
        if (isValidAdDate(ad)) {
          const iso = fmtIso(ad);
          if (iso >= startAdIso && iso <= endAdIso) {
            const bs = adToBs(ad, profile);
            out.push({
              id: `${rule.id}:${bsYear}`,
              ruleId: rule.id,
              title: rule.title,
              titleNe: rule.titleNe,
              category: rule.category,
              recurrence: rule.recurrence,
              bs,
              ad,
              bsIso: fmtIso(bs),
              adIso: iso,
              ruleSummary: `One-time · AD ${iso}`,
              notes: rule.notes,
            });
          }
        }
      }
    }
  }

  return out.sort((a, b) => a.adIso.localeCompare(b.adIso));
}

/**
 * Return custom events matching a specific Gregorian civil date.
 */
export function resolveCustomEventsForAdDate(
  rules: readonly CustomEventRule[],
  ad: DateParts,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): ResolvedCustomEvent[] {
  if (!Array.isArray(rules) || rules.length === 0) return [];
  const bs = adToBs(ad, profile);
  const targetIso = fmtIso(ad);
  return resolveCustomEventsForBsYear(rules, bs.year, profile, observer).filter(
    (ev) => ev.adIso === targetIso
  );
}

/**
 * Export resolved custom events for a BS year as an RFC 5545 .ics calendar feed.
 */
export function generateCustomEventsIcs(
  rules: readonly CustomEventRule[],
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): string {
  const resolved = resolveCustomEventsForBsYear(rules, bsYear, profile, observer);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Custom Days & Festivals//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:nMiti Custom Days BS ${bsYear} (${profile})`,
    'X-WR-TIMEZONE:Asia/Kathmandu',
  ];

  for (const ev of resolved) {
    const dtStart = fmtIcsDate(ev.ad);
    const dtEnd = fmtIcsDate(addAdDays(ev.ad, 1));
    const desc = [
      ev.titleNe ? `${ev.titleNe}` : '',
      `BS: ${ev.bsIso} · AD: ${ev.adIso}`,
      `Category: ${ev.category} · Rule: ${ev.ruleSummary}`,
      `Profile: ${profile} · Observer: ${observer.name}`,
      ev.notes ? `Notes: ${ev.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}-${profile}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escIcs(ev.title)}`,
      `DESCRIPTION:${escIcs(desc)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-P1D',
      `DESCRIPTION:${escIcs(`Tomorrow: ${ev.title} (${ev.bsIso} BS)`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/**
 * Export resolved custom events to RFC 4180 CSV.
 */
export function generateCustomEventsCsv(events: readonly ResolvedCustomEvent[]): string {
  const header = ['Title', 'Nepali Title', 'Category', 'Recurrence', 'BS Date', 'AD Date', 'Tithi', 'Rule', 'Notes'];
  const rows = events.map((e) => [
    csvCell(e.title),
    csvCell(e.titleNe ?? ''),
    csvCell(e.category),
    csvCell(e.recurrence),
    csvCell(e.bsIso),
    csvCell(e.adIso),
    csvCell(e.tithiName ?? ''),
    csvCell(e.ruleSummary),
    csvCell(e.notes ?? ''),
  ]);
  return [header.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n') + '\r\n';
}

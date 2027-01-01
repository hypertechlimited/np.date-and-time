/**
 * Zero-dependency RFC 5545 iCalendar (.ics) generator for Nepali festivals.
 *
 * Allows exporting any BS year's resolved festivals directly into Google
 * Calendar, Apple Calendar, or Outlook.
 *
 * @module ics
 */

import { addAdDays } from './astronomy';
import { BS_MONTH_NAMES } from './conversion';
import {
  getGlobalCityById,
  resolveCityUtcOffsetHours,
  type GlobalCity,
} from './data/global-cities';
import { getRajpatraHolidays } from './data/rajpatra-holidays';
import { resolveEkadashisForYear, resolveFestivalsForYear } from './festivals';
import { resolveAllMajorSaaitsForCity } from './saait';
import type { CalendarProfile, DateParts, EclipseEvent, ObserverLocation } from './types';

function fmtIcsDate(d: DateParts): string {
  return `${d.year}${String(d.month).padStart(2, '0')}${String(d.day).padStart(2, '0')}`;
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Generate an RFC 5545 .ics calendar feed for all resolved Nepali festivals
 * in the requested BS year.
 */
export function generateFestivalsIcs(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): string {
  const festivals = resolveFestivalsForYear(bsYear, profile);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Nepali Calendar Engine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Nepali Festivals BS ${bsYear} (${profile})`,
    'X-WR-TIMEZONE:Asia/Kathmandu',
  ];

  for (const f of festivals) {
    const dtStart = fmtIcsDate(f.ad);
    const dtEnd = fmtIcsDate(addAdDays(f.ad, 1));
    const bsStr = `${BS_MONTH_NAMES[f.bs.month - 1]} ${f.bs.day}, ${f.bs.year} BS`;
    const desc = `${f.nameNe} | ${bsStr} | ${f.tithiName} | Region: ${f.region} | Rule: ${f.provenance.rule}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${f.id}-${bsYear}-${profile}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(f.name)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      `LOCATION:${escapeIcsText(f.region === 'All Nepal' ? 'Nepal' : `${f.region}, Nepal`)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/**
 * Generate an RFC 5545 .ics calendar feed for Smarta & Vaishnava Ekadashis.
 */
export function generateEkadashiIcs(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): string {
  const list = resolveEkadashisForYear(bsYear, profile);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Ekadashi Calendar Engine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Ekadashi BS ${bsYear} (${profile})`,
    'X-WR-TIMEZONE:Asia/Kathmandu',
  ];

  for (const e of list) {
    const dtStart = fmtIcsDate(e.smartaAd);
    const dtEnd = fmtIcsDate(addAdDays(e.smartaAd, 1));
    const desc = `${e.lunarMonthName} ${e.paksha} | Smarta: ${fmtIcsDate(e.smartaAd)} | Vaishnava: ${fmtIcsDate(e.vaishnavaAd)} | ${e.provenance.rule}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:ekadashi-${dtStart}-${bsYear}-${profile}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(e.name + (e.isDashamiViddha ? ' (Smarta)' : ''))}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

/**
 * Generate an RFC 5545 .ics feed for dated Nepal Rajpatra public holidays
 * (secondary-reference tier; lunar variable blocks omitted unless dated).
 */
export function generateRajpatraIcs(bsYear: number): string {
  const list = getRajpatraHolidays(bsYear).filter((h) => h.ad);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Rajpatra Holidays//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Nepal Rajpatra Holidays BS ${bsYear}`,
    'X-WR-TIMEZONE:Asia/Kathmandu',
  ];

  for (const h of list) {
    const ad = h.ad!;
    const dtStart = fmtIcsDate(ad);
    const dtEnd = fmtIcsDate(addAdDays(ad, 1));
    const desc = `${h.nameNe} | Category: ${h.category} | Tier: ${h.tier} | Source: ${h.gazetteSource}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:rajpatra-${h.id}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(h.name)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'LOCATION:Nepal',
      'TRANSP:OPAQUE',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function parseHhMm(str: string): { hh: number; mm: number } {
  const [hStr, mStr] = str.split(':');
  return { hh: Number(hStr) || 0, mm: Number(mStr) || 0 };
}

function fmtUtcTimestamp(
  localAd: DateParts,
  hh: number,
  mm: number,
  utcOffsetHours: number
): string {
  const utcMs =
    Date.UTC(localAd.year, localAd.month - 1, localAd.day, hh, mm, 0) -
    Math.round(utcOffsetHours * 3600_000);
  const dt = new Date(utcMs);
  return (
    `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}` +
    `T${String(dt.getUTCHours()).padStart(2, '0')}${String(dt.getUTCMinutes()).padStart(2, '0')}00Z`
  );
}

/**
 * Generate a city-timed RFC 5545 .ics calendar feed for all 12 Global Saaits
 * in the selected city (exact local dates, peak Saait UTC start/end timestamps,
 * 30-minute reminder VALARM, Disha Shoola facing, and Rahu Kaal warning).
 */
export function generateGlobalSaaitIcs(
  bsYear: number,
  cityOrId: GlobalCity | string = 'kathmandu',
  profile: CalendarProfile = 'Surya-Nepal'
): string {
  const city = typeof cityOrId === 'string' ? getGlobalCityById(cityOrId) : cityOrId;
  const saaits = resolveAllMajorSaaitsForCity(bsYear, city, profile);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Global Saait Engine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:nMiti Global Saait BS ${bsYear} — ${escapeIcsText(city.name)}`,
  ];
  if (city.ianaTz) {
    lines.push(`X-WR-TIMEZONE:${city.ianaTz}`);
  }

  for (const s of saaits) {
    const off = resolveCityUtcOffsetHours(city, s.localAd);
    const [winStartStr, winEndStr] = s.auspiciousWindowLocal.split('–');
    const pk = parseHhMm(s.peakTimeLocal);
    const ws = parseHhMm(winStartStr || s.peakTimeLocal);
    const we = parseHhMm(winEndStr || s.peakTimeLocal);

    const startH = ws.hh * 60 + ws.mm <= pk.hh * 60 + pk.mm ? pk : ws;
    const endH =
      we.hh * 60 + we.mm >= pk.hh * 60 + pk.mm + 15 ? we : { hh: pk.hh, mm: pk.mm + 30 };

    const dtStart = fmtUtcTimestamp(s.localAd, startH.hh, startH.mm, off);
    const dtEnd = fmtUtcTimestamp(s.localAd, endH.hh, endH.mm, off);
    const desc = [
      `${s.festivalNameNe} | BS ${s.localBs.year}-${String(s.localBs.month).padStart(2, '0')}-${String(s.localBs.day).padStart(2, '0')}`,
      `Peak Saait: ${s.peakTimeLocal} ${s.tzLabel} | Window: ${s.auspiciousWindowLocal} ${s.tzLabel}`,
      `Receiver Faces: ${s.facingDirection} | Giver Faces: ${s.giverDirection}`,
      `Avoid Rahu Kaal: ${s.rahuKaalWindow} ${s.tzLabel}`,
      `Provenance: ${s.provenance.rule}`,
    ].join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:saait-${s.festivalId}-${city.id}-${bsYear}-${profile}@nmiti.dev`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${escapeIcsText(`${s.festivalName} Saait (${s.peakTimeLocal} ${s.tzLabel})`)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      `LOCATION:${escapeIcsText(`${city.name}, ${city.country}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT30M',
      `DESCRIPTION:${escapeIcsText(`${s.festivalName} Peak Saait in 30 minutes (${s.peakTimeLocal} ${s.tzLabel})`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

function jdToIcsStamp(jd: number): string {
  const ms = (jd - 2440587.5) * 86_400_000;
  const dt = new Date(ms);
  return (
    `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(dt.getUTCDate()).padStart(2, '0')}` +
    `T${String(dt.getUTCHours()).padStart(2, '0')}${String(dt.getUTCMinutes()).padStart(2, '0')}${String(dt.getUTCSeconds()).padStart(2, '0')}Z`
  );
}

/**
 * Generate an RFC 5545 .ics calendar invite for a Solar or Lunar eclipse
 * (with exact C1–C4 UTC window, Totality C2–C3 notes, Sutak alert, and 1h VALARM).
 */
export function generateEclipseIcs(
  event: EclipseEvent,
  observerName = 'Kathmandu, Nepal'
): string {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const halfSpanDays = Math.max(1 / 48, event.durationMinutes / 2880);
  const c1Jd = event.contactStartJdUtc ?? event.maxJdUtc - halfSpanDays;
  const c4Jd = event.contactEndJdUtc ?? event.maxJdUtc + halfSpanDays;
  const dStr = `${event.nptDate.year}${String(event.nptDate.month).padStart(2, '0')}${String(event.nptDate.day).padStart(2, '0')}`;
  const kindCap = event.kind === 'lunar' ? 'Lunar Eclipse' : 'Solar Eclipse';
  const phaseCap = event.phaseType.charAt(0).toUpperCase() + event.phaseType.slice(1);
  const summary = `${phaseCap} ${kindCap} (Max ${event.nptTime} NPT)`;
  const desc = [
    `Observer: ${observerName} (${event.visibleLocally ? `Visible, alt ${event.bodyAltitudeDeg} deg` : `Below horizon, alt ${event.bodyAltitudeDeg} deg`})`,
    `Magnitude: ${event.magnitude.toFixed(3)}${event.obscurationPct !== undefined ? ` | Obscuration: ${event.obscurationPct}%` : ''}`,
    `Contacts (NPT): C1 ${event.contactStartNpt ?? '--'} | Max ${event.nptTime} | C4 ${event.contactEndNpt ?? '--'}`,
    event.c2Npt && event.c3Npt ? `Totality/Annularity (C2-C3): ${event.c2Npt} - ${event.c3Npt} NPT` : '',
    event.sutakStartNpt && event.sutakEndNpt ? `Classical Sutak Window: ${event.sutakStartNpt} - ${event.sutakEndNpt} NPT` : 'Classical Sutak: None locally',
    `Rule: ${event.rule}`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//nMiti 2.0//Eclipse & Grahana Engine//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(summary)}`,
    'X-WR-TIMEZONE:Asia/Kathmandu',
    'BEGIN:VEVENT',
    `UID:eclipse-${event.kind}-${event.phaseType}-${dStr}@nmiti.dev`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${jdToIcsStamp(c1Jd)}`,
    `DTEND:${jdToIcsStamp(c4Jd)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(desc)}`,
    `LOCATION:${escapeIcsText(observerName)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT60M',
    `DESCRIPTION:${escapeIcsText(`${summary} begins in 60 minutes (${event.contactStartNpt ?? event.nptTime} NPT)`)}`,
    'END:VALARM',
  ];

  if (event.visibleLocally && event.sutakStartJdUtc) {
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `TRIGGER;VALUE=DATE-TIME:${jdToIcsStamp(event.sutakStartJdUtc)}`,
      `DESCRIPTION:${escapeIcsText(`Sutak Kaal begins for ${summary} (${event.sutakStartNpt} NPT)`)}`,
      'END:VALARM'
    );
  }

  lines.push('END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

export type { ObserverLocation };


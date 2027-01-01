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
import { resolveFestivalsForYear } from './festivals';
import type { CalendarProfile, DateParts } from './types';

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

/**
 * Zero-dependency RFC 4180 CSV exporters for Month Panchang,
 * 3-Profile Year Diff reports, and Eclipse Visibility Predictions.
 *
 * @module exports
 */

import { formatNptTime } from './astronomy';
import { BS_MONTH_NAMES, bsToAd, getBsYearEntry } from './conversion';
import { getRajpatraHolidays } from './data/rajpatra-holidays';
import { OBSERVER_PRESETS } from './ephemeris';
import { resolveFestivalsForYear } from './festivals';
import { getDayPanchang } from './panchang';
import type { ThreeProfileYearDiffReport } from './profile-diff';
import type { CalendarProfile, EclipseEvent, ObserverLocation } from './types';

function csvCell(v: string | number | boolean | undefined | null): string {
  if (v === undefined || v === null) return '';
  const s = String(v);
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function fmtIso(d: { year: number; month: number; day: number }): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

/**
 * Generate a complete day-by-day Panchang CSV for a BS month.
 */
export function generateMonthPanchangCsv(
  bsYear: number,
  bsMonth: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): string {
  const entry = getBsYearEntry(bsYear, profile);
  const m = Math.max(1, Math.min(12, Math.round(bsMonth)));
  const len = entry.monthLengths[m - 1];

  const hols = new Map<string, string>();
  for (const h of getRajpatraHolidays(bsYear)) {
    if (h.ad) hols.set(fmtIso(h.ad), `${h.name} (${h.category})`);
  }

  const fests = new Map<string, string[]>();
  try {
    for (const f of resolveFestivalsForYear(bsYear, profile, observer)) {
      const k = fmtIso(f.ad);
      const list = fests.get(k) ?? [];
      list.push(f.name);
      fests.set(k, list);
    }
  } catch {
    // Out-of-window fallback
  }

  const header = [
    'BS Date',
    'BS Month',
    'AD Date',
    'Weekday',
    'Sunrise (NPT)',
    'Sunset (NPT)',
    'Paksha',
    'Tithi',
    'Tithi Ends (NPT)',
    'Nakshatra',
    'Pada',
    'Yoga',
    'Karana',
    'Nepal Sambat',
    'Abhijit Muhurta',
    'Rahu Kaal',
    'Rajpatra Holiday',
    'Computed Festivals',
  ];

  const lines: string[] = [header.map(csvCell).join(',')];

  for (let day = 1; day <= len; day++) {
    const bs = { year: bsYear, month: m, day };
    const ad = bsToAd(bs, profile);
    const adIso = fmtIso(ad);
    const p = getDayPanchang(ad, profile, observer);
    const ns = p.nepalSambat.value;

    const row = [
      fmtIso(bs),
      BS_MONTH_NAMES[m - 1],
      adIso,
      p.vara.name,
      formatNptTime(p.sunriseJdUtc),
      formatNptTime(p.sunsetJdUtc),
      p.tithi.value.paksha,
      p.tithi.value.name,
      p.tithi.value.endsAt,
      p.nakshatra.value.name,
      p.nakshatra.value.pada,
      p.yoga.value.name,
      p.karana.value.name,
      `NS ${ns.year} ${ns.monthName} ${ns.paksha} ${ns.tithiDay}`,
      `${p.muhurta.abhijitMuhurta.startNpt}-${p.muhurta.abhijitMuhurta.endNpt}`,
      `${p.muhurta.rahuKaal.startNpt}-${p.muhurta.rahuKaal.endNpt}`,
      hols.get(adIso) ?? '',
      (fests.get(adIso) ?? []).join('; '),
    ];
    lines.push(row.map(csvCell).join(','));
  }

  return lines.join('\r\n') + '\r\n';
}

/**
 * Generate an RFC 4180 CSV export from a 3-Profile Year Diff Report.
 */
export function generateProfileDiffCsv(report: ThreeProfileYearDiffReport): string {
  const header = [
    'AD Date',
    'BS Surya-Nepal',
    'BS Ketaki-Nepal',
    'BS Modern-Drik',
    'BS Dates Differ',
    'Tithi Surya-Nepal',
    'Tithi Ketaki-Nepal',
    'Tithi Modern-Drik',
    'End Surya (NPT)',
    'End Ketaki (NPT)',
    'End Drik (NPT)',
    'End Delta S-K (min)',
    'End Delta K-D (min)',
    'End Delta S-D (min)',
  ];
  const lines: string[] = [header.map(csvCell).join(',')];

  for (const r of report.sampleDisagreements) {
    lines.push(
      [
        fmtIso(r.ad),
        fmtIso(r.bsSurya),
        fmtIso(r.bsKetaki),
        fmtIso(r.bsDrik),
        r.bsDatesDiffer,
        r.tithiSurya,
        r.tithiKetaki,
        r.tithiDrik,
        r.endSuryaNpt,
        r.endKetakiNpt,
        r.endDrikNpt,
        r.endDeltaSuryaKetakiMin,
        r.endDeltaKetakiDrikMin,
        r.endDeltaSuryaDrikMin,
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return lines.join('\r\n') + '\r\n';
}

/**
 * Generate an RFC 4180 CSV export for eclipse predictions in a Gregorian year.
 */
export function generateEclipsesCsv(events: readonly EclipseEvent[]): string {
  const header = [
    'Date (NPT)',
    'Time (NPT)',
    'Kind',
    'Phase',
    'Magnitude',
    'Obscuration %',
    'Visible Locally',
    'Peak Altitude deg',
    'C1 (NPT)',
    'C4 (NPT)',
    'Sutak Window (NPT)',
    'Surya Rule',
  ];
  const lines: string[] = [header.map(csvCell).join(',')];
  for (const ev of events) {
    lines.push(
      [
        fmtIso(ev.nptDate),
        ev.nptTime,
        ev.kind,
        ev.phaseType,
        ev.magnitude,
        ev.obscurationPct ?? '',
        ev.visibleLocally,
        ev.bodyAltitudeDeg,
        ev.contactStartNpt ?? '',
        ev.contactEndNpt ?? '',
        ev.sutakStartNpt && ev.sutakEndNpt ? `${ev.sutakStartNpt}-${ev.sutakEndNpt}` : 'None',
        ev.suryaAgrees ? `Agrees (${ev.rule})` : `Diverges (${ev.rule})`,
      ]
        .map(csvCell)
        .join(',')
    );
  }
  return lines.join('\r\n') + '\r\n';
}

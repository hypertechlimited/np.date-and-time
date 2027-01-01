/**
 * Verification workbench & BS 2082–2084 anchor scorer for nMiti Core.
 *
 * Parses user-supplied JSON or CSV anchors extracted from official NPNS PDFs
 * (or secondary reference tables) and scores them side-by-side against all
 * three isolated astronomical profiles (`Surya-Nepal`, `Ketaki-Nepal`,
 * `Modern-Drik`). Never labels unverified anchors as `official`.
 *
 * @module verification
 */

import { adDiffDays, addAdDays, formatNptTime, gregorianToJd, jdToNptDate } from './astronomy';
import { adToBs, bsToAd } from './conversion';
import {
  SECONDARY_REFERENCE_BENCHMARKS,
  type AnchorSourceType,
  type VerificationAnchor,
} from './data/secondary-benchmarks';
import { getDayPanchang, TITHI_NAMES } from './panchang';
import type { CalendarProfile, DateParts, ObserverLocation } from './types';

const PROFILES: readonly CalendarProfile[] = ['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik'];

export interface AnchorParseResult {
  anchors: VerificationAnchor[];
  warnings: string[];
}

export interface ProfileAnchorResult {
  profile: CalendarProfile;
  computedBs: DateParts;
  computedAdForBs?: DateParts;
  bsToAdDayDelta?: number;
  adToBsMatches?: boolean;
  computedTithiIndex: number;
  computedTithiName: string;
  computedTithiEndNpt: string;
  tithiMatch?: boolean;
  tithiEndDeltaMin?: number;
  computedNakshatraName: string;
  nakshatraMatch?: boolean;
  passed: boolean;
}

export interface ScoredAnchorRow {
  anchor: VerificationAnchor;
  byProfile: Record<CalendarProfile, ProfileAnchorResult>;
}

export interface ProfileAggregateScore {
  profile: CalendarProfile;
  totalAnchors: number;
  passedAnchors: number;
  dateChecked: number;
  dateExact: number;
  maxAbsDayDelta: number;
  tithiChecked: number;
  tithiExact: number;
  tithiEndChecked: number;
  tithiEndMaeMin: number | null;
  tithiEndWithinTolerance: number;
  nakshatraChecked: number;
  nakshatraExact: number;
}

export interface VerificationScoreReport {
  generatedAtIso: string;
  toleranceMinutes: number;
  totalAnchors: number;
  sourceBreakdown: Record<AnchorSourceType, number>;
  profiles: Record<CalendarProfile, ProfileAggregateScore>;
  rows: ScoredAnchorRow[];
}

function parseIsoDate(raw: string): DateParts | null {
  const m = raw.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isInteger(year) || month < 1 || month > 12 || day < 1 || day > 32) return null;
  return { year, month, day };
}

function parseHhMmToMinutes(hhmm: string): number | null {
  const m = hhmm.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function tithiLabel(index1to30: number): string {
  const clamped = Math.max(1, Math.min(30, Math.round(index1to30)));
  const paksha = clamped <= 15 ? 'Shukla' : 'Krishna';
  return `${paksha} ${TITHI_NAMES[clamped - 1]}`;
}

function resolveTithiIndexFromText(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (Number.isInteger(num) && num >= 1 && num <= 30) return num;
  const lower = trimmed.toLowerCase();
  const isKrishna = lower.includes('krishna') || lower.includes('ga');
  const isShukla = lower.includes('shukla') || lower.includes('thwa');
  for (let i = 0; i < 15; i++) {
    const base = TITHI_NAMES[i].toLowerCase();
    if (lower.includes(base)) {
      if (i === 14 && (lower.includes('amavasya') || lower.includes('aunsi'))) return 30;
      if (isKrishna) return 15 + (i + 1);
      if (isShukla) return i + 1;
      return i + 1;
    }
  }
  if (lower.includes('amavasya') || lower.includes('aunsi')) return 30;
  if (lower.includes('purnima') || lower.includes('punhi')) return 15;
  return undefined;
}

function splitCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

function normalizeAnchorObj(obj: Record<string, unknown>, idx: number, warnings: string[]): VerificationAnchor | null {
  const adRaw = obj.ad;
  let ad: DateParts | null = null;
  if (typeof adRaw === 'string') ad = parseIsoDate(adRaw);
  else if (adRaw && typeof adRaw === 'object') {
    const rec = adRaw as Record<string, unknown>;
    const year = Number(rec.year);
    const month = Number(rec.month);
    const day = Number(rec.day);
    if (Number.isInteger(year) && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      ad = { year, month, day };
    }
  }
  if (!ad) {
    warnings.push(`Row ${idx + 1}: missing or invalid AD date (expected YYYY-MM-DD or {year,month,day}).`);
    return null;
  }

  let bs: DateParts | undefined;
  if (typeof obj.bs === 'string' && obj.bs.trim()) {
    bs = parseIsoDate(obj.bs) ?? undefined;
  } else if (obj.bs && typeof obj.bs === 'object') {
    const rec = obj.bs as Record<string, unknown>;
    const year = Number(rec.year);
    const month = Number(rec.month);
    const day = Number(rec.day);
    if (Number.isInteger(year) && month >= 1 && month <= 12 && day >= 1 && day <= 32) {
      bs = { year, month, day };
    }
  }

  const rawTithiIdx = obj.tithiIndex1to30;
  const rawTithiName = typeof obj.tithiName === 'string' ? obj.tithiName : typeof obj.tithi === 'string' ? obj.tithi : '';
  const tithiIndex1to30 =
    typeof rawTithiIdx === 'number' && Number.isInteger(rawTithiIdx) && rawTithiIdx >= 1 && rawTithiIdx <= 30
      ? rawTithiIdx
      : resolveTithiIndexFromText(rawTithiName);

  const rawSrcType = String(obj.sourceType ?? 'user-pdf-import');
  const sourceType: AnchorSourceType =
    rawSrcType === 'secondary-reference' || rawSrcType === 'forecast-baseline'
      ? rawSrcType
      : 'user-pdf-import';

  const label = String(obj.label ?? obj.note ?? `Anchor ${idx + 1}`).trim() || `Anchor ${idx + 1}`;
  const source = String(obj.source ?? 'User-supplied verification anchor').trim() || 'User-supplied verification anchor';
  const tithiEndNpt =
    typeof obj.tithiEndNpt === 'string' && parseHhMmToMinutes(obj.tithiEndNpt) !== null
      ? obj.tithiEndNpt.trim()
      : undefined;
  const nakshatraName =
    typeof obj.nakshatraName === 'string' && obj.nakshatraName.trim()
      ? obj.nakshatraName.trim()
      : typeof obj.nakshatra === 'string' && obj.nakshatra.trim()
        ? obj.nakshatra.trim()
        : undefined;

  return {
    id: String(obj.id ?? `anchor-${idx + 1}`),
    label,
    bs,
    ad,
    tithiIndex1to30,
    tithiName: rawTithiName.trim() || (tithiIndex1to30 ? tithiLabel(tithiIndex1to30) : undefined),
    tithiEndNpt,
    nakshatraName,
    sourceType,
    source,
    notes: typeof obj.notes === 'string' ? obj.notes.trim() : undefined,
  };
}

/**
 * Parse JSON (array or `{ anchors: [...] }`) or CSV text into normalized
 * verification anchors with human-readable warnings.
 */
export function parseAnchorInput(rawText: string): AnchorParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) return { anchors: [], warnings: ['No anchor text provided.'] };

  const warnings: string[] = [];
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { anchors?: unknown }).anchors)
          ? (parsed as { anchors: unknown[] }).anchors
          : null;
      if (!list) {
        return { anchors: [], warnings: ['JSON must be an array or an object containing an "anchors" array.'] };
      }
      const anchors: VerificationAnchor[] = [];
      list.forEach((item, idx) => {
        if (!item || typeof item !== 'object') {
          warnings.push(`Row ${idx + 1}: expected an object.`);
          return;
        }
        const normalized = normalizeAnchorObj(item as Record<string, unknown>, idx, warnings);
        if (normalized) anchors.push(normalized);
      });
      return { anchors, warnings };
    } catch {
      return { anchors: [], warnings: ['Invalid JSON syntax. Check commas, quotes, and brackets.'] };
    }
  }

  // CSV mode: expects header row with at least `ad` column (optional: bs,label,tithi,tithiEndNpt,nakshatra,sourceType,source)
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  if (lines.length < 2) {
    return { anchors: [], warnings: ['CSV must include a header row and at least one data row.'] };
  }
  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idxOf = (names: string[]) => headers.findIndex((h) => names.includes(h));
  const adCol = idxOf(['ad', 'ad_date', 'addate']);
  if (adCol === -1) {
    return { anchors: [], warnings: ['CSV header must contain an "ad" column (YYYY-MM-DD).'] };
  }
  const bsCol = idxOf(['bs', 'bs_date', 'bsdate']);
  const labelCol = idxOf(['label', 'note', 'name', 'festival']);
  const tithiCol = idxOf(['tithi', 'tithiname', 'tithi_name', 'tithiindex']);
  const endCol = idxOf(['tithiendnpt', 'tithi_end_npt', 'tithiend']);
  const nakCol = idxOf(['nakshatra', 'nakshatraname']);
  const srcTypeCol = idxOf(['sourcetype', 'source_type']);
  const srcCol = idxOf(['source']);

  const anchors: VerificationAnchor[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const obj: Record<string, unknown> = {
      ad: cols[adCol] ?? '',
      bs: bsCol >= 0 ? cols[bsCol] : undefined,
      label: labelCol >= 0 ? cols[labelCol] : `CSV row ${i}`,
      tithi: tithiCol >= 0 ? cols[tithiCol] : '',
      tithiEndNpt: endCol >= 0 ? cols[endCol] : undefined,
      nakshatra: nakCol >= 0 ? cols[nakCol] : undefined,
      sourceType: srcTypeCol >= 0 ? cols[srcTypeCol] : 'user-pdf-import',
      source: srcCol >= 0 ? cols[srcCol] : 'User-supplied CSV anchor',
    };
    const normalized = normalizeAnchorObj(obj, i - 1, warnings);
    if (normalized) anchors.push(normalized);
  }
  return { anchors, warnings };
}

/**
 * Score a set of anchors against all three isolated astronomical profiles.
 */
export function scoreVerificationAnchors(
  anchors: readonly VerificationAnchor[] = SECONDARY_REFERENCE_BENCHMARKS,
  options?: { toleranceMinutes?: number; observer?: ObserverLocation }
): VerificationScoreReport {
  const toleranceMinutes = options?.toleranceMinutes ?? 1;
  const sourceBreakdown: Record<AnchorSourceType, number> = {
    'secondary-reference': 0,
    'user-pdf-import': 0,
    'forecast-baseline': 0,
  };

  const aggregates: Record<CalendarProfile, {
    passed: number;
    dateChecked: number;
    dateExact: number;
    maxAbsDayDelta: number;
    tithiChecked: number;
    tithiExact: number;
    tithiEndChecked: number;
    sumAbsEndDelta: number;
    tithiEndWithinTol: number;
    nakChecked: number;
    nakExact: number;
  }> = {
    'Surya-Nepal': { passed: 0, dateChecked: 0, dateExact: 0, maxAbsDayDelta: 0, tithiChecked: 0, tithiExact: 0, tithiEndChecked: 0, sumAbsEndDelta: 0, tithiEndWithinTol: 0, nakChecked: 0, nakExact: 0 },
    'Ketaki-Nepal': { passed: 0, dateChecked: 0, dateExact: 0, maxAbsDayDelta: 0, tithiChecked: 0, tithiExact: 0, tithiEndChecked: 0, sumAbsEndDelta: 0, tithiEndWithinTol: 0, nakChecked: 0, nakExact: 0 },
    'Modern-Drik': { passed: 0, dateChecked: 0, dateExact: 0, maxAbsDayDelta: 0, tithiChecked: 0, tithiExact: 0, tithiEndChecked: 0, sumAbsEndDelta: 0, tithiEndWithinTol: 0, nakChecked: 0, nakExact: 0 },
  };

  const rows: ScoredAnchorRow[] = [];

  for (const anchor of anchors) {
    sourceBreakdown[anchor.sourceType] = (sourceBreakdown[anchor.sourceType] ?? 0) + 1;
    const byProfile = {} as Record<CalendarProfile, ProfileAnchorResult>;

    for (const profile of PROFILES) {
      const agg = aggregates[profile];
      const computedBs = adToBs(anchor.ad, profile);
      const panchang = getDayPanchang(anchor.ad, profile, options?.observer);
      const tVal = panchang.tithi.value;
      const computedTithiName = tithiLabel(tVal.index);
      const computedTithiEndNpt = formatNptTime(tVal.endJdUtc);
      const computedNakshatraName = panchang.nakshatra.value.name;

      let computedAdForBs: DateParts | undefined;
      let bsToAdDayDelta: number | undefined;
      let adToBsMatches: boolean | undefined;
      let passed = true;

      if (anchor.bs) {
        agg.dateChecked++;
        try {
          computedAdForBs = bsToAd(anchor.bs, profile);
        } catch {
          // Extrapolate from day 1 of the target BS month when a profile has 29/30/31 vs 31/32 days
          computedAdForBs = addAdDays(
            bsToAd({ year: anchor.bs.year, month: anchor.bs.month, day: 1 }, profile),
            anchor.bs.day - 1
          );
        }
        bsToAdDayDelta = adDiffDays(anchor.ad, computedAdForBs);
        adToBsMatches =
          computedBs.year === anchor.bs.year &&
          computedBs.month === anchor.bs.month &&
          computedBs.day === anchor.bs.day;
        if (bsToAdDayDelta === 0 && adToBsMatches) agg.dateExact++;
        else passed = false;
        agg.maxAbsDayDelta = Math.max(agg.maxAbsDayDelta, Math.abs(bsToAdDayDelta));
      }

      let tithiMatch: boolean | undefined;
      if (anchor.tithiIndex1to30 !== undefined) {
        agg.tithiChecked++;
        tithiMatch = tVal.index === anchor.tithiIndex1to30;
        if (tithiMatch) agg.tithiExact++;
        else passed = false;
      }

      let tithiEndDeltaMin: number | undefined;
      if (anchor.tithiEndNpt) {
        const expMins = parseHhMmToMinutes(anchor.tithiEndNpt);
        if (expMins !== null) {
          agg.tithiEndChecked++;
          const endDateNpt = jdToNptDate(tVal.endJdUtc);
          const expectedJdUtc = gregorianToJd(
            endDateNpt.year,
            endDateNpt.month,
            endDateNpt.day,
            expMins / 60 - 5.75
          );
          let delta = Math.round((tVal.endJdUtc - expectedJdUtc) * 1440);
          if (delta > 720) delta -= 1440;
          if (delta < -720) delta += 1440;
          tithiEndDeltaMin = delta;
          agg.sumAbsEndDelta += Math.abs(delta);
          if (Math.abs(delta) <= toleranceMinutes) agg.tithiEndWithinTol++;
          else passed = false;
        }
      }

      let nakshatraMatch: boolean | undefined;
      if (anchor.nakshatraName) {
        agg.nakChecked++;
        nakshatraMatch = computedNakshatraName.toLowerCase() === anchor.nakshatraName.trim().toLowerCase();
        if (nakshatraMatch) agg.nakExact++;
        else passed = false;
      }

      if (passed) agg.passed++;

      byProfile[profile] = {
        profile,
        computedBs,
        computedAdForBs,
        bsToAdDayDelta,
        adToBsMatches,
        computedTithiIndex: tVal.index,
        computedTithiName,
        computedTithiEndNpt,
        tithiMatch,
        tithiEndDeltaMin,
        computedNakshatraName,
        nakshatraMatch,
        passed,
      };
    }

    rows.push({ anchor, byProfile });
  }

  const profiles = {} as Record<CalendarProfile, ProfileAggregateScore>;
  for (const profile of PROFILES) {
    const a = aggregates[profile];
    profiles[profile] = {
      profile,
      totalAnchors: anchors.length,
      passedAnchors: a.passed,
      dateChecked: a.dateChecked,
      dateExact: a.dateExact,
      maxAbsDayDelta: a.maxAbsDayDelta,
      tithiChecked: a.tithiChecked,
      tithiExact: a.tithiExact,
      tithiEndChecked: a.tithiEndChecked,
      tithiEndMaeMin: a.tithiEndChecked > 0 ? Number((a.sumAbsEndDelta / a.tithiEndChecked).toFixed(2)) : null,
      tithiEndWithinTolerance: a.tithiEndWithinTol,
      nakshatraChecked: a.nakChecked,
      nakshatraExact: a.nakExact,
    };
  }

  return {
    generatedAtIso: new Date().toISOString(),
    toleranceMinutes,
    totalAnchors: anchors.length,
    sourceBreakdown,
    profiles,
    rows,
  };
}

/**
 * Format a VerificationScoreReport as downloadable JSON for archiving or CI review.
 */
export function buildVerificationReportJson(report: VerificationScoreReport): string {
  return JSON.stringify(report, null, 2);
}

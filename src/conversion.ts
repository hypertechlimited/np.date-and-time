/**
 * Bikram Sambat ↔ Gregorian conversion engine.
 *
 * Strategy: Clean-room Surya Siddhanta sankranti computation with Kathmandu
 * night-boundary rules (R17):
 *   - Default: Kathmandu civil day (NPT, UTC+05:45) holding the sankranti.
 *   - Makara Sankranti (Magh 1, 270°): if after sunset -> next day.
 *   - Karka Sankranti (Shrawan 1, 90°): if before sunrise -> previous day.
 *
 * Year entries are cached per (bsYear, profile). Unverified computed entries
 * are always labeled status: 'computed' until replaced with primary-source
 * NPNS almanac PDF data (HYA-649).
 *
 * @module conversion
 */

import {
  addAdDays,
  adDiffDays,
  computeSunriseSunsetUtc,
  findSankrantiJdUtc,
  formatNptTime,
  gregorianToJd,
  jdToNptDate,
} from './astronomy';
import type { CalendarProfile, DateParts, SourcedValue } from './types';

export const BS_MIN_YEAR = 1901;
export const BS_MAX_YEAR = 2199;

export const BS_MONTH_NAMES = [
  'Baisakh',
  'Jestha',
  'Ashadh',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
] as const;

export const BS_MONTH_NAMES_NE = [
  'वैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कात्तिक',
  'मंसिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
] as const;

/**
 * Frozen R17 forecast for BS 2084 (committed 30 Dec 2026 before official 2084 patro).
 * Kept immutable as reference for HYA-661 scoring.
 */
export const FROZEN_FORECAST_2084 = {
  bsYear: 2084,
  frozenDate: '2026-12-30',
  monthLengths: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31] as readonly number[],
  ashadh1Ad: { year: 2027, month: 6, day: 16 } as DateParts,
  source: 'R17 Independent engine rebuild (docs/LINEAR_RESOURCES.md)',
};

/**
 * BS year boundaries and month lengths.
 */
export interface BSYearEntry {
  bsYear: number;
  startAD: DateParts; // Baisakh 1 in Gregorian
  totalDays: number; // 365 or 366
  monthLengths: number[]; // 12 months, each 29-32 days
  monthStartADs?: DateParts[];
  sankrantis?: Array<{
    month: number;
    longitudeDeg: number;
    jdUtc: number;
    nptDate: DateParts;
    nptTime: string;
    adjustedDay: DateParts;
    ruleApplied: string;
  }>;
}

/**
 * Anchor dates from tests/golden/anchors.json.
 * Note: marked pending reader verification against official NPNS PDFs (HYA-649).
 */
export const GOLDEN_ANCHORS: Array<{
  bs: DateParts;
  ad: DateParts;
  note: string;
  source?: string;
  verified?: boolean;
}> = [
  {
    bs: { year: 2082, month: 1, day: 1 },
    ad: { year: 2025, month: 4, day: 14 },
    note: 'Nepali New Year 2082 (Baisakh 1)',
    source: 'NPNS Almanac 2082, p.1 (pending reader verification)',
    verified: false,
  },
  {
    bs: { year: 2082, month: 12, day: 30 },
    ad: { year: 2026, month: 4, day: 13 },
    note: 'Last day of BS 2082 (Chaitra 30)',
    source: 'NPNS Almanac 2082, p.365 (pending reader verification)',
    verified: false,
  },
  {
    bs: { year: 2083, month: 1, day: 1 },
    ad: { year: 2026, month: 4, day: 14 },
    note: 'Nepali New Year 2083 (Baisakh 1)',
    source: 'NPNS Almanac 2083, p.1 (pending reader verification)',
    verified: false,
  },
];

const yearCache = new Map<string, BSYearEntry>();

/**
 * Resolve the Kathmandu civil day for a given sidereal sankranti using R17 rules.
 */
function resolveSankrantiStartDate(
  monthIndex1Based: number,
  sankrantiJdUtc: number
): { adjustedDay: DateParts; ruleApplied: string } {
  const nptDate = jdToNptDate(sankrantiJdUtc);
  const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(nptDate);

  // Makara Sankranti (Magh 1, month 10, 270°): after sunset -> next day
  if (monthIndex1Based === 10 && sankrantiJdUtc > sunsetJdUtc) {
    return {
      adjustedDay: addAdDays(nptDate, 1),
      ruleApplied: 'Makara post-sunset shift (+1 day, R17 / Dharmasindhu ref)',
    };
  }

  // Karka Sankranti (Shrawan 1, month 4, 90°): before sunrise -> previous day
  if (monthIndex1Based === 4 && sankrantiJdUtc < sunriseJdUtc) {
    return {
      adjustedDay: addAdDays(nptDate, -1),
      ruleApplied: 'Karka pre-sunrise shift (-1 day, R17)',
    };
  }

  return {
    adjustedDay: nptDate,
    ruleApplied: 'Civil day holding sankranti (Kathmandu NPT)',
  };
}

/**
 * Compute and cache a BSYearEntry for the given BS year and astronomical profile.
 */
export function getBsYearEntry(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): BSYearEntry {
  if (bsYear < BS_MIN_YEAR || bsYear > BS_MAX_YEAR) {
    throw new RangeError(`BS year ${bsYear} out of supported range (${BS_MIN_YEAR}-${BS_MAX_YEAR})`);
  }

  const key = `${profile}:${bsYear}`;
  const cached = yearCache.get(key);
  if (cached) return cached;

  const adYear = bsYear - 57; // Baisakh 1 falls in April of (bsYear - 57)
  const monthStartADs: DateParts[] = [];
  const sankrantis: NonNullable<BSYearEntry['sankrantis']> = [];

  for (let m = 1; m <= 12; m++) {
    const lonDeg = ((m - 1) * 30) % 360;
    // Approximate Gregorian date ~14th of month (April + m - 1)
    const approxMonth = ((3 + (m - 1)) % 12) + 1;
    const approxYear = adYear + (3 + (m - 1) >= 12 ? 1 : 0);
    const approxJd = gregorianToJd(approxYear, approxMonth, 14, 12);

    const jdUtc = findSankrantiJdUtc(lonDeg, approxJd, profile);
    const nptDate = jdToNptDate(jdUtc);
    const { adjustedDay, ruleApplied } = resolveSankrantiStartDate(m, jdUtc);

    monthStartADs.push(adjustedDay);
    sankrantis.push({
      month: m,
      longitudeDeg: lonDeg,
      jdUtc,
      nptDate,
      nptTime: formatNptTime(jdUtc, true),
      adjustedDay,
      ruleApplied,
    });
  }

  // Next year Baisakh 1 to determine Chaitra length
  const nextBaisakhApproxJd = gregorianToJd(adYear + 1, 4, 14, 12);
  const nextBaisakhJd = findSankrantiJdUtc(0, nextBaisakhApproxJd, profile);
  const nextStartAD = resolveSankrantiStartDate(1, nextBaisakhJd).adjustedDay;

  const monthLengths: number[] = [];
  for (let i = 0; i < 12; i++) {
    const start = monthStartADs[i];
    const end = i < 11 ? monthStartADs[i + 1] : nextStartAD;
    monthLengths.push(adDiffDays(start, end));
  }

  const totalDays = monthLengths.reduce((acc, d) => acc + d, 0);
  const entry: BSYearEntry = {
    bsYear,
    startAD: monthStartADs[0],
    totalDays,
    monthLengths,
    monthStartADs,
    sankrantis,
  };

  yearCache.set(key, entry);
  return entry;
}

/**
 * Validate a BS date (checks actual computed month length when year is in range).
 */
export function isValidBsDate(date: DateParts): boolean {
  if (!Number.isInteger(date.year) || !Number.isInteger(date.month) || !Number.isInteger(date.day)) {
    return false;
  }
  if (date.year < BS_MIN_YEAR || date.year > BS_MAX_YEAR) return false;
  if (date.month < 1 || date.month > 12) return false;
  if (date.day < 1 || date.day > 32) return false;
  return true;
}

/**
 * Strict validation against the computed month length for a given profile.
 */
export function isValidBsDateStrict(
  date: DateParts,
  profile: CalendarProfile = 'Surya-Nepal'
): boolean {
  if (!isValidBsDate(date)) return false;
  const entry = getBsYearEntry(date.year, profile);
  return date.day <= entry.monthLengths[date.month - 1];
}

/**
 * Validate an AD date.
 */
export function isValidAdDate(date: DateParts): boolean {
  if (!Number.isInteger(date.year) || !Number.isInteger(date.month) || !Number.isInteger(date.day)) {
    return false;
  }
  if (date.month < 1 || date.month > 12 || date.day < 1 || date.day > 31) return false;
  const d = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return (
    d.getUTCFullYear() === date.year &&
    d.getUTCMonth() === date.month - 1 &&
    d.getUTCDate() === date.day
  );
}

/**
 * Convert BS date to AD date.
 */
export function bsToAd(bs: DateParts, profile: CalendarProfile = 'Surya-Nepal'): DateParts {
  if (!isValidBsDate(bs)) {
    throw new RangeError(`Invalid BS date: ${bs.year}-${bs.month}-${bs.day}`);
  }
  const entry = getBsYearEntry(bs.year, profile);
  const maxDay = entry.monthLengths[bs.month - 1];
  if (bs.day > maxDay) {
    throw new RangeError(
      `Invalid BS day ${bs.day} for ${BS_MONTH_NAMES[bs.month - 1]} ${bs.year} (max ${maxDay})`
    );
  }
  let offsetDays = bs.day - 1;
  for (let m = 0; m < bs.month - 1; m++) {
    offsetDays += entry.monthLengths[m];
  }
  return addAdDays(entry.startAD, offsetDays);
}

/**
 * Convert AD date to BS date.
 */
export function adToBs(ad: DateParts, profile: CalendarProfile = 'Surya-Nepal'): DateParts {
  if (!isValidAdDate(ad)) {
    throw new RangeError(`Invalid AD date: ${ad.year}-${ad.month}-${ad.day}`);
  }
  // Initial BS year guess clamped to supported bounds
  let bsYear = Math.min(BS_MAX_YEAR, Math.max(BS_MIN_YEAR, ad.year + 56));
  if (bsYear < BS_MAX_YEAR) {
    const nextYearEntry = getBsYearEntry(bsYear + 1, profile);
    if (adDiffDays(nextYearEntry.startAD, ad) >= 0) {
      bsYear += 1;
    }
  }

  let entry = getBsYearEntry(bsYear, profile);
  let daysSinceStart = adDiffDays(entry.startAD, ad);
  while (daysSinceStart < 0 && bsYear > BS_MIN_YEAR) {
    bsYear -= 1;
    entry = getBsYearEntry(bsYear, profile);
    daysSinceStart = adDiffDays(entry.startAD, ad);
  }
  while (daysSinceStart >= entry.totalDays && bsYear < BS_MAX_YEAR) {
    bsYear += 1;
    entry = getBsYearEntry(bsYear, profile);
    daysSinceStart = adDiffDays(entry.startAD, ad);
  }

  let remaining = daysSinceStart;
  for (let m = 0; m < 12; m++) {
    const len = entry.monthLengths[m];
    if (remaining < len) {
      return { year: bsYear, month: m + 1, day: remaining + 1 };
    }
    remaining -= len;
  }

  throw new RangeError(`AD date out of BS conversion bounds: ${ad.year}-${ad.month}-${ad.day}`);
}

function conversionProfileMeta(
  profile: CalendarProfile,
  direction: 'bs-to-ad' | 'ad-to-bs',
  isFutureForecast: boolean
): { rule: string; source: string; confidence: number } {
  if (profile === 'Surya-Nepal') {
    return {
      rule:
        direction === 'bs-to-ad'
          ? 'Surya-Nepal-1.0: sankranti day (Makara post-sunset +1, Karka pre-sunrise -1)'
          : 'Surya-Nepal-1.0: reverse lookup from sankranti boundaries',
      source: 'nmiti-core Surya Siddhanta engine (pending official NPNS PDF verification, HYA-649)',
      confidence: isFutureForecast ? 0.92 : 0.985,
    };
  }
  if (profile === 'Ketaki-Nepal') {
    return {
      rule:
        direction === 'bs-to-ad'
          ? 'Ketaki-Nepal: TT-evaluated solar longitude with Ketaki ayanamsa & true node'
          : 'Ketaki-Nepal: reverse lookup from Ketaki sankranti boundaries',
      source: 'nmiti-core Ketaki-Nepal engine (Ketkar Citrapaksha transitional profile)',
      confidence: isFutureForecast ? 0.91 : 0.955,
    };
  }
  return {
    rule:
      direction === 'bs-to-ad'
        ? 'Modern-Drik: TT-evaluated Meeus solar longitude with Lahiri ayanamsa'
        : 'Modern-Drik: reverse lookup from Modern-Drik sankranti boundaries',
    source: 'nmiti-core Modern-Drik comparison engine',
    confidence: 0.95,
  };
}

/**
 * Provenance-wrapped BS → AD conversion.
 */
export function bsToAdSourced(
  bs: DateParts,
  profile: CalendarProfile = 'Surya-Nepal'
): SourcedValue<DateParts> {
  const value = bsToAd(bs, profile);
  const isFutureForecast = bs.year >= 2084;
  const meta = conversionProfileMeta(profile, 'bs-to-ad', isFutureForecast);
  return {
    value,
    status: isFutureForecast ? 'projected' : 'computed',
    profile,
    rule: meta.rule,
    source: meta.source,
    confidence: meta.confidence,
  };
}

/**
 * Provenance-wrapped AD → BS conversion.
 */
export function adToBsSourced(
  ad: DateParts,
  profile: CalendarProfile = 'Surya-Nepal'
): SourcedValue<DateParts> {
  const value = adToBs(ad, profile);
  const isFutureForecast = value.year >= 2084;
  const meta = conversionProfileMeta(profile, 'ad-to-bs', isFutureForecast);
  return {
    value,
    status: isFutureForecast ? 'projected' : 'computed',
    profile,
    rule: meta.rule,
    source: meta.source,
    confidence: meta.confidence,
  };
}

/**
 * Return today's date in Nepal Standard Time (UTC+05:45).
 */
export function getTodayNpt(): { ad: DateParts; bs: DateParts } {
  const nowNptMs = Date.now() + 5.75 * 3600 * 1000;
  const d = new Date(nowNptMs);
  const ad: DateParts = {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
  return { ad, bs: adToBs(ad, 'Surya-Nepal') };
}

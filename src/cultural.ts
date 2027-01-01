/**
 * Cultural & multi-tradition calendar engines for nMiti Core:
 *   - Islamic Hijri (tabular Kuwaiti algorithm with ±1 day sighting notice)
 *   - Himalayan Lhosar traditions (Tamu, Sonam, Gyalpo — Phugpa approximation)
 *   - Nepal Sambat / Newari cultural festivals
 *   - 3-way profile comparator (Surya-Nepal vs Ketaki-Nepal vs Modern-Drik)
 *
 * Pure zero-dependency calculations.
 *
 * @module cultural
 */

import {
  addAdDays,
  computeSunMoon,
  computeSunriseSunsetUtc,
  gregorianToJd,
  norm360,
  signedDiffDeg,
} from './astronomy';
import { adToBs, bsToAd, getBsYearEntry } from './conversion';
import { getNepalSambatAtJd } from './nepal-sambat';
import { TITHI_NAMES } from './panchang';
import type {
  CalendarProfile,
  DateParts,
  HijriDate,
  LhosarDate,
  NewariFestivalEntry,
  ThreeProfileDayDiff,
} from './types';

export const HIJRI_MONTH_NAMES: readonly string[] = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah',
];

/**
 * Convert a Gregorian date to tabular Islamic Hijri date (Kuwaiti algorithm).
 * Always carries `uncertaintyDays: 1` because Nepal Gazette Eid holidays follow
 * official local crescent sighting.
 */
export function computeHijriDate(ad: DateParts): HijriDate {
  const jd = Math.floor(gregorianToJd(ad.year, ad.month, ad.day, 12) + 0.5);
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return {
    year,
    month,
    monthName: HIJRI_MONTH_NAMES[(month - 1 + 12) % 12],
    day,
    uncertaintyDays: 1,
  };
}

function findLunarDayInBsYear(
  bsYear: number,
  targetShuklaMonthIdx: number, // 0=Baisakh..11=Chaitra
  targetTithi1to30: number,
  profile: CalendarProfile
): DateParts | null {
  const entry = getBsYearEntry(bsYear, profile);
  for (let offset = 0; offset < entry.totalDays; offset++) {
    const ad = addAdDays(entry.startAD, offset);
    const { sunriseJdUtc } = computeSunriseSunsetUtc(ad);
    const sm = computeSunMoon(sunriseJdUtc, profile);
    const tithi = Math.floor(norm360(sm.moonLongitude - sm.sunLongitude) / 12) + 1;
    if (tithi !== targetTithi1to30) continue;
    const sunRashi = Math.floor(sm.sunLongitude / 30);
    // For Shukla Pratipada (tithi 1), Sun sits in the previous sidereal sign vs Purnima
    const approxShuklaMonth = targetTithi1to30 <= 15 ? (sunRashi + 1) % 12 : sunRashi % 12;
    if (approxShuklaMonth === targetShuklaMonthIdx) {
      return ad;
    }
  }
  return null;
}

/**
 * Resolve Nepal's three major Himalayan Lhosar observances for a BS year:
 *   - Tamu Lhosar (Gurung):   Poush 15 (solar winter solstice tradition)
 *   - Sonam Lhosar (Tamang):  Magh Shukla Pratipada
 *   - Gyalpo Lhosar (Sherpa/Tibetan): Falgun Shukla Pratipada (Phugpa approx)
 */
export function resolveLhosarDates(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): LhosarDate[] {
  const out: LhosarDate[] = [];

  // 1. Tamu Lhosar — fixed solar Poush 15
  const tamuBs = { year: bsYear, month: 9, day: 15 };
  out.push({
    tradition: 'Tamu Lhosar',
    traditionNe: 'तमु ल्होसार',
    bs: tamuBs,
    ad: bsToAd(tamuBs, profile),
    rule: 'Fixed Poush 15 solar date (Gurung tradition)',
    confidence: 0.96,
  });

  // 2. Sonam Lhosar — Magh Shukla Pratipada (month index 9)
  const sonamAd = findLunarDayInBsYear(bsYear, 9, 1, profile);
  if (sonamAd) {
    out.push({
      tradition: 'Sonam Lhosar',
      traditionNe: 'सोनाम ल्होसार',
      bs: adToBs(sonamAd, profile),
      ad: sonamAd,
      rule: 'Magh Shukla Pratipada (Tamang tradition; verify vs Phugpa leap-month rules)',
      confidence: 0.85,
    });
  }

  // 3. Gyalpo Lhosar — Falgun Shukla Pratipada (month index 10)
  const gyalpoAd = findLunarDayInBsYear(bsYear, 10, 1, profile);
  if (gyalpoAd) {
    out.push({
      tradition: 'Gyalpo Lhosar',
      traditionNe: 'ग्याल्पो ल्होसार',
      bs: adToBs(gyalpoAd, profile),
      ad: gyalpoAd,
      rule: 'Falgun Shukla Pratipada (Tibetan Phugpa lunar approximation; may shift 1 month on intercalary years)',
      confidence: 0.8,
    });
  }

  return out;
}

/**
 * Resolve key Newari / Nepal Sambat lunar festivals for a BS year.
 */
export function resolveNewariFestivals(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): NewariFestivalEntry[] {
  const specs: Array<{
    id: string;
    name: string;
    nameNe: string;
    shuklaMonthIdx: number;
    tithi: number;
    rule: string;
  }> = [
    { id: 'sithi-nakha', name: 'Sithi Nakha', nameNe: 'सिथि नखः', shuklaMonthIdx: 1, tithi: 6, rule: 'Bachhala Thwa Sasthi (Jyestha Shukla 6)' },
    { id: 'indra-jatra', name: 'Indra Jatra (Yanya Punhi)', nameNe: 'इन्द्रजात्रा (यँया पुन्हि)', shuklaMonthIdx: 5, tithi: 15, rule: 'Yanla Thwa Purnima (Bhadra/Ashwin Shukla 15)' },
    { id: 'mha-puja', name: 'Mha Puja / Nepal Sambat New Year', nameNe: 'म्ह पूजा / नेपाल संवत् नयाँ वर्ष', shuklaMonthIdx: 6, tithi: 1, rule: 'Kachhala Thwa Pratipada (Kartik Shukla 1)' },
    { id: 'kija-puja', name: 'Kija Puja (Bhai Tika)', nameNe: 'किजा पूजा', shuklaMonthIdx: 6, tithi: 2, rule: 'Kachhala Thwa Dwitiya (Kartik Shukla 2)' },
    { id: 'yomari-punhi', name: 'Yomari Punhi (Udhauli)', nameNe: 'योमरी पुन्हि', shuklaMonthIdx: 8, tithi: 15, rule: 'Thinla Thwa Purnima (Mangsir Shukla 15)' },
    { id: 'pahan-charhe', name: 'Pahan Charhe / Ghode Jatra', nameNe: 'पाहँचःह्रे / घोडे जात्रा', shuklaMonthIdx: 10, tithi: 30, rule: 'Chilla Ga Amavasya (Chaitra Krishna Amavasya)' },
  ];

  const out: NewariFestivalEntry[] = [];
  for (const s of specs) {
    const ad = findLunarDayInBsYear(bsYear, s.shuklaMonthIdx, s.tithi, profile);
    if (!ad) continue;
    const { sunriseJdUtc } = computeSunriseSunsetUtc(ad);
    const ns = getNepalSambatAtJd(ad, sunriseJdUtc, profile).value;
    out.push({
      id: s.id,
      name: s.name,
      nameNe: s.nameNe,
      bs: adToBs(ad, profile),
      ad,
      nepalSambat: `${ns.year} ${ns.monthName} ${ns.paksha} ${ns.tithiDay}`,
      rule: s.rule,
    });
  }
  return out;
}

/**
 * Compare a single Gregorian civil day across all 3 isolated Nepal profiles:
 * Surya-Nepal, Ketaki-Nepal, and Modern-Drik.
 */
export function compareDayAcrossProfiles(ad: DateParts): ThreeProfileDayDiff {
  const { sunriseJdUtc } = computeSunriseSunsetUtc(ad);
  const sn = computeSunMoon(sunriseJdUtc, 'Surya-Nepal');
  const kt = computeSunMoon(sunriseJdUtc, 'Ketaki-Nepal');
  const dr = computeSunMoon(sunriseJdUtc, 'Modern-Drik');

  const tName = (s: { moonLongitude: number; sunLongitude: number }) => {
    const idx = Math.floor(norm360(s.moonLongitude - s.sunLongitude) / 12) + 1;
    const paksha = idx <= 15 ? 'Shukla' : 'Krishna';
    return `${paksha} ${TITHI_NAMES[idx - 1]}`;
  };

  const tSn = tName(sn);
  const tKt = tName(kt);
  const tDr = tName(dr);

  return {
    ad,
    bs: {
      'Surya-Nepal': adToBs(ad, 'Surya-Nepal'),
      'Ketaki-Nepal': adToBs(ad, 'Ketaki-Nepal'),
      'Modern-Drik': adToBs(ad, 'Modern-Drik'),
    },
    tithi: {
      'Surya-Nepal': tSn,
      'Ketaki-Nepal': tKt,
      'Modern-Drik': tDr,
    },
    moonDeltaSuryaKetakiDeg: Number(signedDiffDeg(sn.moonLongitude, kt.moonLongitude).toFixed(4)),
    moonDeltaKetakiDrikDeg: Number(signedDiffDeg(kt.moonLongitude, dr.moonLongitude).toFixed(4)),
    moonDeltaSuryaDrikDeg: Number(signedDiffDeg(sn.moonLongitude, dr.moonLongitude).toFixed(4)),
    sunDeltaSuryaKetakiDeg: Number(signedDiffDeg(sn.sunLongitude, kt.sunLongitude).toFixed(4)),
    sunDeltaKetakiDrikDeg: Number(signedDiffDeg(kt.sunLongitude, dr.sunLongitude).toFixed(4)),
    allTithisAgree: tSn === tKt && tKt === tDr,
  };
}

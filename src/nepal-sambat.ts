/**
 * Nepal Sambat (NS) lunisolar calendar derivation.
 *
 * Nepal Sambat begins in 880 CE and increments its year on
 * Kartik Shukla Pratipada (Mha Puja / Newar New Year), NOT on Baisakh 1.
 * Months run New Moon to New Moon (Amanta) with Analā as the Adhik (extra) month.
 *
 * @module nepal-sambat
 */

import { computeSunMoon, norm360 } from './astronomy';
import type { CalendarProfile, DateParts, NepalSambatDate, SourcedValue } from './types';

export const NS_MONTH_NAMES = [
  'Kachhala', // Kartik Shukla..Mangsir Krishna (starts around Oct/Nov)
  'Thinla',   // Mangsir Shukla
  'Pohela',   // Poush Shukla
  'Silla',    // Magh Shukla
  'Chilla',   // Falgun Shukla
  'Chaula',   // Chaitra Shukla
  'Bachhala', // Baisakh Shukla
  'Tachhala', // Jestha Shukla
  'Dilla',    // Ashadh Shukla
  'Gunla',    // Shrawan Shukla
  'Yanla',    // Bhadra Shukla
  'Kaula',    // Ashwin Shukla
] as const;

export const NS_MONTH_NAMES_NE = [
  'कछला',
  'थिंला',
  'पोहेला',
  'सिल्ला',
  'चिल्ला',
  'चौला',
  'बछला',
  'तछला',
  'दिल्ला',
  'गुँला',
  'ञला',
  'कौला',
] as const;

/**
 * Derive Nepal Sambat date from a Gregorian date's sunrise astronomical state.
 * Pass the already-computed Amanta lunar month index (0=Baisakh..11=Chaitra),
 * isAdhik flag, and tithiIndex (1..30) from Panchang.
 */
export function deriveNepalSambat(
  ad: DateParts,
  amantaMonthIndex0Baisakh: number,
  isAdhik: boolean,
  tithiIndex1to30: number,
  profile: CalendarProfile,
  status: 'official' | 'computed' | 'projected'
): SourcedValue<NepalSambatDate> {
  // Kartik = index 6 in 0=Baisakh..11=Chaitra -> Kachhala = index 0 in NS
  const nsMonthIndex = (amantaMonthIndex0Baisakh - 6 + 12) % 12;
  const isShukla = tithiIndex1to30 <= 15;
  const tithiDay = isShukla ? tithiIndex1to30 : tithiIndex1to30 - 15;

  // Epoch: NS 1 started on Oct 20, 879 CE (880 CE offset before Kartik Shukla Pratipada).
  // Kachhala (0), Thinla (1), and Pohela (2) in Oct–Dec belong to the new NS year (ad.year - 879);
  // Kaula (11) always precedes Kachhala, so it remains (ad.year - 880) even if it reaches November.
  const inLateGregorian = ad.month >= 10 && nsMonthIndex <= 2;
  const nsYear = inLateGregorian ? ad.year - 879 : ad.year - 880;

  return {
    value: {
      year: nsYear,
      monthIndex: nsMonthIndex,
      monthName: isAdhik ? 'Anala' : NS_MONTH_NAMES[nsMonthIndex],
      monthNameNe: isAdhik ? 'अनाला' : NS_MONTH_NAMES_NE[nsMonthIndex],
      isAdhik,
      paksha: isShukla ? 'Thwa' : 'Ga',
      pakshaNe: isShukla ? 'थ्व' : 'गा',
      tithiDay,
    },
    status,
    profile,
    rule: 'Amanta lunisolar month starting on Kartik Shukla Pratipada (Kachhala Thwa Pratipada, 879/880 CE epoch)',
    source: 'nmiti-core Nepal Sambat derivation (pending NPNS Newari months 2083 PDF verification)',
    confidence: 0.9,
  };
}

/**
 * Convenience helper computing Nepal Sambat directly from JD (UTC) of sunrise.
 */
export function getNepalSambatAtJd(
  ad: DateParts,
  sunriseJdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal'
): SourcedValue<NepalSambatDate> {
  const sm = computeSunMoon(sunriseJdUtc, profile);
  const elong = norm360(sm.moonLongitude - sm.sunLongitude);
  const tithiIdx = Math.floor(elong / 12) + 1;

  // Bracket surrounding new moons
  const elongFn = (jd: number) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  };
  const synodic = 29.530589;
  const approxPrev = sunriseJdUtc - (elong / 360) * synodic;
  const refine = (approx: number): number => {
    let lo = approx - 2;
    let hi = approx + 2;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      if (elongFn(mid) > 180) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const prevNm = refine(approxPrev);
  const nextNm = refine(approxPrev + synodic);
  const rPrev = Math.floor(computeSunMoon(prevNm + 0.01, profile).sunLongitude / 30);
  const rNext = Math.floor(computeSunMoon(nextNm + 0.01, profile).sunLongitude / 30);
  const isAdhik = rPrev === rNext;
  const amantaIdx = rPrev % 12;

  const status = ad.year >= 2027 ? 'projected' : 'computed';
  return deriveNepalSambat(ad, amantaIdx, isAdhik, tithiIdx, profile, status);
}

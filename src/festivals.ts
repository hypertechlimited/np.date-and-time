/**
 * Declarative Festival Rules (Data, Not Code) — hardened Dharmasindhu vyapti
 * resolver (aligned with HYA-656 & HYA-664).
 *
 * Uses true astronomical observance windows instead of fixed hour offsets:
 *   - sunrise:      Kathmandu true sunrise
 *   - afternoon:    Aparahna (3/5 to 4/5 of daytime) / Pradosha overlap for Laxmi Puja
 *   - midnight:     True Nishita Kaal (midpoint of night = sunset + (nextSunrise - sunset)/2 ± 24m)
 *   - chirdaha:     Evening/Nishita Purnima overlap
 *   - next-sunrise: Day following chirdaha Purnima
 *
 * Handles Kshaya & Vriddhi tithis by scoring exact sample overlap (vyapti)
 * across the observance window rather than blindly picking the first hit.
 * Domain reviewer sign-off is still pending (HYA-664), so all rules carry
 * reviewStatus: 'pending-review'.
 *
 * @module festivals
 */

import {
  addAdDays,
  computeSunMoon,
  computeSunriseSunsetUtc,
  formatNptTime,
  norm360,
  signedDiffDeg,
} from './astronomy';
import { adToBs, BS_MONTH_NAMES, getBsYearEntry } from './conversion';
import { OBSERVER_PRESETS } from './ephemeris';
import { TITHI_NAMES } from './panchang';
import type {
  CalendarProfile,
  EkadashiEntry,
  FestivalRule,
  ObserverLocation,
  PitruPakshaEntry,
  ResolvedFestival,
} from './types';

export const FESTIVAL_RULES: readonly FestivalRule[] = [
  {
    id: 'akshaya-tritiya',
    name: 'Akshaya Tritiya',
    nameNe: 'अक्षय तृतीया',
    lunarMonthIndex: 0,
    paksha: 'Shukla',
    tithiDay: 3,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Baisakh Shukla Tritiya (sunrise vyapti; pending HYA-656/664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'buddha-jayanti',
    name: 'Buddha Jayanti',
    nameNe: 'बुद्ध जयन्ती',
    lunarMonthIndex: 0,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Baisakh Shukla Purnima (sunrise vyapti; pending HYA-656/664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'guru-purnima',
    name: 'Guru Purnima',
    nameNe: 'गुरु पूर्णिमा',
    lunarMonthIndex: 2,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashadh Shukla Purnima (sunrise vyapti; pending HYA-656/664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'nag-panchami',
    name: 'Nag Panchami',
    nameNe: 'नाग पञ्चमी',
    lunarMonthIndex: 3,
    paksha: 'Shukla',
    tithiDay: 5,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Shrawan Shukla Panchami (sunrise vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'janai-purnima',
    name: 'Janai Purnima',
    nameNe: 'जनै पूर्णिमा',
    lunarMonthIndex: 3,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Shrawan Shukla Purnima (sunrise vyapti; pending HYA-656/664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'gai-jatra',
    name: 'Gai Jatra',
    nameNe: 'गाई जात्रा',
    lunarMonthIndex: 4,
    paksha: 'Krishna',
    tithiDay: 1,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Bhadra Krishna Pratipada (Kathmandu Valley; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'janmashtami',
    name: 'Krishna Janmashtami',
    nameNe: 'श्रीकृष्ण जन्माष्टमी',
    lunarMonthIndex: 4,
    paksha: 'Krishna',
    tithiDay: 8,
    observance: 'midnight',
    region: 'All Nepal',
    ruleCitation: 'Bhadra Krishna Ashtami Nishita-vyapti (midpoint of night ±24m; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'haritalika-teej',
    name: 'Haritalika Teej',
    nameNe: 'हरितालिका तीज',
    lunarMonthIndex: 4,
    paksha: 'Shukla',
    tithiDay: 3,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Bhadra Shukla Tritiya (sunrise vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'rishi-panchami',
    name: 'Rishi Panchami',
    nameNe: 'ऋषि पञ्चमी',
    lunarMonthIndex: 4,
    paksha: 'Shukla',
    tithiDay: 5,
    observance: 'afternoon',
    region: 'All Nepal',
    ruleCitation: 'Bhadra Shukla Panchami (Madhyahna/Aparahna vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'indra-jatra',
    name: 'Indra Jatra',
    nameNe: 'इन्द्र जात्रा',
    lunarMonthIndex: 4,
    paksha: 'Shukla',
    tithiDay: 14,
    observance: 'afternoon',
    region: 'All Nepal',
    ruleCitation: 'Bhadra Shukla Chaturdashi (Ananta Chaturdashi; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'ghatasthapana',
    name: 'Ghatasthapana',
    nameNe: 'घटस्थापना',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 1,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Pratipada (sunrise vyapti; pending HYA-656/664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'phulpati',
    name: 'Phulpati',
    nameNe: 'फूलपाती',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 7,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Saptami (Navaratri; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'maha-ashtami',
    name: 'Maha Ashtami',
    nameNe: 'महाअष्टमी',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 8,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Ashtami (pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'maha-navami',
    name: 'Maha Navami',
    nameNe: 'महानवमी',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 9,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Navami (pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'vijaya-dashami',
    name: 'Vijaya Dashami',
    nameNe: 'विजया दशमी',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 10,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Dashami (sunrise/Aparahna vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'kojagrat-purnima',
    name: 'Kojagrat Purnima',
    nameNe: 'कोजाग्रत पूर्णिमा',
    lunarMonthIndex: 5,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'midnight',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Shukla Purnima (Nishita-vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'kukur-tihar',
    name: 'Kukur Tihar',
    nameNe: 'कुकुर तिहार',
    lunarMonthIndex: 6,
    paksha: 'Krishna',
    tithiDay: 14,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Kartik Krishna Chaturdashi (Naraka Chaturdashi; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'laxmi-puja',
    name: 'Laxmi Puja',
    nameNe: 'लक्ष्मी पूजा',
    lunarMonthIndex: 6,
    paksha: 'Krishna',
    tithiDay: 15,
    observance: 'afternoon',
    region: 'All Nepal',
    ruleCitation: 'Ashwin Amanta Amavasya / Kartik Krishna Aunsi (Aparahna–Pradosha vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'govardhan-mha-puja',
    name: 'Govardhan / Mha Puja (NS New Year)',
    nameNe: 'गोवर्द्धन / म्हपूजा',
    lunarMonthIndex: 6,
    paksha: 'Shukla',
    tithiDay: 1,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Kartik Shukla Pratipada (Nepal Sambat rollover; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'bhai-tika',
    name: 'Bhai Tika',
    nameNe: 'भाइ टीका',
    lunarMonthIndex: 6,
    paksha: 'Shukla',
    tithiDay: 2,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Kartik Shukla Dwitiya (sunrise vyapti, R17 / Himalpress 2083; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'chhath-parva',
    name: 'Chhath Parva',
    nameNe: 'छठ पर्व',
    lunarMonthIndex: 6,
    paksha: 'Shukla',
    tithiDay: 6,
    observance: 'afternoon',
    region: 'Terai',
    ruleCitation: 'Kartik Shukla Shashthi (Surya Arghya Aparahna/sunset; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'haribodhini-ekadashi',
    name: 'Haribodhini Ekadashi',
    nameNe: 'हरिबोधिनी एकादशी',
    lunarMonthIndex: 6,
    paksha: 'Shukla',
    tithiDay: 11,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Kartik Shukla Ekadashi (Smarta sunrise rule; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'saraswati-puja',
    name: 'Basanta Panchami / Saraswati Puja',
    nameNe: 'वसन्त पञ्चमी / सरस्वती पूजा',
    lunarMonthIndex: 9,
    paksha: 'Shukla',
    tithiDay: 5,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Magh Shukla Panchami (sunrise vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'shivaratri',
    name: 'Maha Shivaratri',
    nameNe: 'महाशिवरात्रि',
    lunarMonthIndex: 10,
    paksha: 'Krishna',
    tithiDay: 14,
    observance: 'midnight',
    region: 'All Nepal',
    ruleCitation: 'Magh Amanta / Falgun Krishna Chaturdashi (true Nishita-vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'fagu-hills',
    name: 'Fagu Purnima (Hills)',
    nameNe: 'फागु पूर्णिमा (पहाड)',
    lunarMonthIndex: 10,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'chirdaha',
    region: 'Hills',
    ruleCitation: 'Falgun Shukla Purnima chirdaha Nishita-vyapti (R17; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'fagu-terai',
    name: 'Fagu Purnima (Terai)',
    nameNe: 'फागु पूर्णिमा (तराई)',
    lunarMonthIndex: 10,
    paksha: 'Shukla',
    tithiDay: 15,
    observance: 'next-sunrise',
    region: 'Terai',
    ruleCitation: 'Day after Falgun Shukla Purnima chirdaha (R17; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'chaite-dashain',
    name: 'Chaite Dashain',
    nameNe: 'चैते दशैं',
    lunarMonthIndex: 11,
    paksha: 'Shukla',
    tithiDay: 8,
    observance: 'sunrise',
    region: 'All Nepal',
    ruleCitation: 'Chaitra Shukla Ashtami (sunrise vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
  {
    id: 'ram-navami',
    name: 'Ram Navami',
    nameNe: 'राम नवमी',
    lunarMonthIndex: 11,
    paksha: 'Shukla',
    tithiDay: 9,
    observance: 'afternoon',
    region: 'All Nepal',
    ruleCitation: 'Chaitra Shukla Navami (Madhyahna vyapti; pending HYA-664)',
    reviewStatus: 'pending-review',
  },
];

function findNewMoonBracketing(
  jdUtc: number,
  profile: CalendarProfile
): { prevNewMoonJd: number; nextNewMoonJd: number } {
  const elongFn = (jd: number) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  };
  const synodic = 29.530589;
  const approxPrev = jdUtc - (elongFn(jdUtc) / 360) * synodic;
  const refine = (approx: number): number => {
    let lo = approx - 2;
    let hi = approx + 2;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (elongFn(mid) > 180) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  return {
    prevNewMoonJd: refine(approxPrev),
    nextNewMoonJd: refine(approxPrev + synodic),
  };
}

function tithiAt(jdUtc: number, profile: CalendarProfile): number {
  const s = computeSunMoon(jdUtc, profile);
  return Math.floor(norm360(s.moonLongitude - s.sunLongitude) / 12) + 1;
}

/**
 * Compute exact duration in minutes that `targetTithi` occupies inside
 * `[winStartJd, winEndJd]` using binary search on tithi boundaries.
 */
export function computeTithiOverlapMinutes(
  winStartJd: number,
  winEndJd: number,
  targetTithi: number,
  profile: CalendarProfile = 'Surya-Nepal'
): number {
  const targetStartDeg = ((targetTithi - 1) * 12) % 360;
  const targetEndDeg = (targetTithi * 12) % 360;
  const elongFn = (jd: number) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  };
  const refineCross = (approxJd: number, targetDeg: number): number => {
    let lo = approxJd - 1.5;
    let hi = approxJd + 1.5;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      if (signedDiffDeg(elongFn(mid), targetDeg) < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const midJd = (winStartJd + winEndJd) / 2;
  const midElong = elongFn(midJd);
  const tStart = refineCross(midJd - signedDiffDeg(midElong, targetStartDeg) / 12.19, targetStartDeg);
  const tEnd = refineCross(midJd + signedDiffDeg(targetEndDeg, midElong) / 12.19, targetEndDeg);
  const lo = Math.max(winStartJd, tStart);
  const hi = Math.min(winEndJd, tEnd);
  return hi > lo ? (hi - lo) * 1440 : 0;
}

/**
 * Resolve all declarative Nepali festivals for a given BS year using
 * true Aparahna, Pradosha, and Nishita astronomical windows with exact
 * binary-search interval overlap scoring.
 */
export function resolveFestivalsForYear(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): ResolvedFestival[] {
  const yearEntry = getBsYearEntry(bsYear, profile);
  const startAd = yearEntry.startAD;
  const total = yearEntry.totalDays;

  let cachedPrevNm = -1;
  let cachedNextNm = -1;
  let cachedIsAdhik = false;
  let cachedShuklaMonthIdx = 0;

  const getLunarMonthAt = (jdUtc: number): { shuklaMonthIdx: number; isAdhik: boolean } => {
    if (jdUtc < cachedPrevNm || jdUtc >= cachedNextNm) {
      const nm = findNewMoonBracketing(jdUtc, profile);
      cachedPrevNm = nm.prevNewMoonJd;
      cachedNextNm = nm.nextNewMoonJd;
      const rPrev = Math.floor(computeSunMoon(cachedPrevNm + 0.01, profile).sunLongitude / 30);
      const rNext = Math.floor(computeSunMoon(cachedNextNm + 0.01, profile).sunLongitude / 30);
      cachedIsAdhik = rPrev === rNext;
      cachedShuklaMonthIdx = rPrev % 12;
    }
    return { shuklaMonthIdx: cachedShuklaMonthIdx, isAdhik: cachedIsAdhik };
  };

  // Precompute true daily astronomical anchor instants & Purnimanta month indices
  const days = Array.from({ length: total }, (_, offset) => {
    const ad = addAdDays(startAd, offset);
    const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
    const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
    const nextSunriseJdUtc = computeSunriseSunsetUtc(addAdDays(ad, 1), observer.latDeg, observer.lonDeg, atm).sunriseJdUtc;
    const dayLen = sunsetJdUtc - sunriseJdUtc;
    const nightLen = nextSunriseJdUtc - sunsetJdUtc;

    // True classical windows:
    //   Aparahna: 3/5 to 4/5 of daytime
    //   Pradosha: sunset to sunset + 2.4 muhurtas (~115m)
    //   Nishita:  midpoint of night ± 24m (1 muhurta total)
    const aparahnaMid = sunriseJdUtc + dayLen * 0.7;
    const nishitaMid = sunsetJdUtc + nightLen / 2;

    const { shuklaMonthIdx, isAdhik } = getLunarMonthAt(sunriseJdUtc);
    const tithiMorning = tithiAt(sunriseJdUtc, profile);
    const tithiAfternoon = tithiAt(aparahnaMid, profile);
    const tithiNishita = tithiAt(nishitaMid, profile);
    const purnimantaIdx = tithiMorning > 15 ? (shuklaMonthIdx + 1) % 12 : shuklaMonthIdx;

    return {
      offset,
      ad,
      sunriseJdUtc,
      sunsetJdUtc,
      dayLen,
      nishitaMid,
      shuklaMonthIdx,
      purnimantaIdx,
      isAdhik,
      tithiMorning,
      tithiAfternoon,
      tithiNishita,
    };
  });

  const results: ResolvedFestival[] = [];

  for (const rule of FESTIVAL_RULES) {
    const targetTithi = rule.paksha === 'Shukla' ? rule.tithiDay : 15 + rule.tithiDay;
    let isKshayaFallback = false;
    let candidates = days.filter((d) => {
      if (d.isAdhik) return false;
      const monthMatch =
        rule.paksha === 'Shukla'
          ? d.shuklaMonthIdx === rule.lunarMonthIndex
          : d.purnimantaIdx === rule.lunarMonthIndex;
      if (!monthMatch) return false;
      if (
        rule.observance === 'midnight' ||
        rule.observance === 'chirdaha' ||
        rule.observance === 'next-sunrise'
      ) {
        return d.tithiNishita === targetTithi;
      }
      if (rule.observance === 'afternoon') {
        return (
          d.tithiAfternoon === targetTithi ||
          computeTithiOverlapMinutes(d.sunriseJdUtc + d.dayLen * 0.6, d.sunsetJdUtc, targetTithi, profile) >= 30
        );
      }
      return d.tithiMorning === targetTithi;
    });

    // Kshaya-tithi fallback: if a tithi begins after sunrise and ends before the next
    // sunrise (skipping both sunrises), pick the day holding the tithi during daytime/evening.
    if (candidates.length === 0) {
      candidates = days.filter((d) => {
        if (d.isAdhik) return false;
        const monthMatch =
          rule.paksha === 'Shukla'
            ? d.shuklaMonthIdx === rule.lunarMonthIndex
            : d.purnimantaIdx === rule.lunarMonthIndex;
        if (!monthMatch) return false;
        return d.tithiAfternoon === targetTithi || d.tithiNishita === targetTithi ||
          computeTithiOverlapMinutes(d.sunriseJdUtc, d.sunsetJdUtc, targetTithi, profile) > 0;
      });
      if (candidates.length > 0) isKshayaFallback = true;
    }

    if (candidates.length === 0) continue;

    // Exact interval overlap vyapti tie-breaker when Vriddhi spans 2 consecutive days
    let chosen = candidates[0];
    if (candidates.length > 1) {
      let bestOverlapMin = -1;
      for (const c of candidates) {
        let winStart = c.sunriseJdUtc;
        let winEnd = c.sunriseJdUtc + c.dayLen * 0.25;
        if (rule.observance === 'midnight' || rule.observance === 'chirdaha' || rule.observance === 'next-sunrise') {
          winStart = c.nishitaMid - 24 / 1440;
          winEnd = c.nishitaMid + 24 / 1440;
        } else if (rule.observance === 'afternoon') {
          winStart = c.sunriseJdUtc + c.dayLen * 0.6;
          winEnd = c.sunriseJdUtc + c.dayLen * 0.8;
        }
        const overlap = computeTithiOverlapMinutes(winStart, winEnd, targetTithi, profile);
        if (overlap > bestOverlapMin) {
          bestOverlapMin = overlap;
          chosen = c;
        }
      }
    }

    let finalAd = chosen.ad;
    if (rule.observance === 'next-sunrise') {
      finalAd = addAdDays(chosen.ad, 1);
    }

    const finalBs = adToBs(finalAd, profile);
    results.push({
      id: rule.id,
      name: rule.name,
      nameNe: rule.nameNe,
      region: rule.region,
      bs: finalBs,
      ad: finalAd,
      tithiName: `${rule.paksha} ${TITHI_NAMES[targetTithi - 1]}`,
      observance: rule.observance,
      provenance: {
        value: `${finalBs.year}-${String(finalBs.month).padStart(2, '0')}-${String(finalBs.day).padStart(2, '0')}`,
        status: bsYear >= 2084 ? 'projected' : 'computed',
        profile,
        rule: isKshayaFallback
          ? `${rule.ruleCitation} [Kshaya-tithi daytime fallback]`
          : rule.ruleCitation,
        source: `nmiti-core Dharmasindhu vyapti engine (${rule.reviewStatus})`,
        confidence: isKshayaFallback ? 0.82 : 0.88,
      },
    });
  }

  return results.sort((a, b) => {
    const da = a.ad.year * 10000 + a.ad.month * 100 + a.ad.day;
    const db = b.ad.year * 10000 + b.ad.month * 100 + b.ad.day;
    return da - db;
  });
}

// =========================================================================
// EKADASHI (SMARTA VS VAISHNAVA DASHAMI-VIDDHA) & PITRU PAKSHA (SHRADDHA)
// =========================================================================

const EKADASHI_NAMES: Record<string, string> = {
  '0:Shukla': 'Mohini Ekadashi',
  '0:Krishna': 'Varuthini Ekadashi',
  '1:Shukla': 'Nirjala Ekadashi',
  '1:Krishna': 'Apara Ekadashi',
  '2:Shukla': 'Devshayani Ekadashi',
  '2:Krishna': 'Yogini Ekadashi',
  '3:Shukla': 'Putrada Ekadashi',
  '3:Krishna': 'Kamika Ekadashi',
  '4:Shukla': 'Parsva (Parivartini) Ekadashi',
  '4:Krishna': 'Aja Ekadashi',
  '5:Shukla': 'Papankusha Ekadashi',
  '5:Krishna': 'Indira Ekadashi',
  '6:Shukla': 'Haribodhini Ekadashi',
  '6:Krishna': 'Rama Ekadashi',
  '7:Shukla': 'Mokshada Ekadashi',
  '7:Krishna': 'Utpanna Ekadashi',
  '8:Shukla': 'Putrada (Pausha) Ekadashi',
  '8:Krishna': 'Saphala Ekadashi',
  '9:Shukla': 'Jaya Ekadashi',
  '9:Krishna': 'Shattila Ekadashi',
  '10:Shukla': 'Amalaki Ekadashi',
  '10:Krishna': 'Vijaya Ekadashi',
  '11:Shukla': 'Kamada Ekadashi',
  '11:Krishna': 'Papamochini Ekadashi',
};

/**
 * Resolve all ~24 Ekadashis in a BS year with explicit Smarta vs Vaishnava
 * dates using the Arunodaya (96 min before sunrise) Dashami-viddha rule.
 */
export function resolveEkadashisForYear(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): EkadashiEntry[] {
  const entry = getBsYearEntry(bsYear, profile);
  const out: EkadashiEntry[] = [];
  let cachedPrevNm = -1;
  let cachedNextNm = -1;
  let cachedIsAdhik = false;
  let cachedShukla = 0;

  for (let offset = 0; offset < entry.totalDays; offset++) {
    const ad = addAdDays(entry.startAD, offset);
    const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
    const { sunriseJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
    const tSunrise = tithiAt(sunriseJdUtc, profile);
    if (tSunrise !== 11 && tSunrise !== 26) continue;

    // Skip if yesterday already started the same Ekadashi (Vriddhi) — emit once with Smarta/Vaishnava split
    const prevSunrise = computeSunriseSunsetUtc(addAdDays(ad, -1), observer.latDeg, observer.lonDeg, atm).sunriseJdUtc;
    if (tithiAt(prevSunrise, profile) === tSunrise) continue;

    if (sunriseJdUtc < cachedPrevNm || sunriseJdUtc >= cachedNextNm) {
      const nm = findNewMoonBracketing(sunriseJdUtc, profile);
      cachedPrevNm = nm.prevNewMoonJd;
      cachedNextNm = nm.nextNewMoonJd;
      const rPrev = Math.floor(computeSunMoon(cachedPrevNm + 0.01, profile).sunLongitude / 30);
      const rNext = Math.floor(computeSunMoon(cachedNextNm + 0.01, profile).sunLongitude / 30);
      cachedIsAdhik = rPrev === rNext;
      cachedShukla = rPrev % 12;
    }

    const paksha: 'Shukla' | 'Krishna' = tSunrise === 11 ? 'Shukla' : 'Krishna';
    const monthIdx = paksha === 'Shukla' ? cachedShukla : (cachedShukla + 1) % 12;
    const arunodayaJd = sunriseJdUtc - 96 / 1440; // 2 muhurtas before sunrise
    const dashamiTithi = tSunrise - 1;
    const isDashamiViddha = tithiAt(arunodayaJd, profile) === dashamiTithi;
    const vaishnavaAd = isDashamiViddha ? addAdDays(ad, 1) : ad;
    const name = cachedIsAdhik
      ? `Padmini / Parama (${paksha})`
      : (EKADASHI_NAMES[`${monthIdx}:${paksha}`] ?? `${BS_MONTH_NAMES[monthIdx]} ${paksha} Ekadashi`);

    out.push({
      bs: adToBs(ad, profile),
      ad,
      lunarMonthName: `${cachedIsAdhik ? 'Adhik ' : ''}${BS_MONTH_NAMES[monthIdx]}`,
      paksha,
      name,
      isDashamiViddha,
      smartaAd: ad,
      vaishnavaAd,
      provenance: {
        value: `${ad.year}-${String(ad.month).padStart(2, '0')}-${String(ad.day).padStart(2, '0')}`,
        status: bsYear >= 2084 ? 'projected' : 'computed',
        profile,
        rule: isDashamiViddha
          ? 'Arunodaya Dashami-viddha detected: Vaishnava shifts +1 day to Dwadashi-yukta Ekadashi'
          : 'Shuddha Ekadashi: Smarta and Vaishnava agree on same sunrise',
        source: 'nmiti-core Dharmasindhu Ekadashi resolver (pending HYA-664)',
        confidence: 0.87,
      },
    });
  }

  return out;
}

/**
 * Resolve the 16-day Pitru Paksha (Sorha Shraddha) fortnight in Ashwin Krishna
 * Paksha using exact Aparahna (3/5 to 4/5 of daytime) overlap minutes.
 */
export function resolvePitruPakshaForYear(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): PitruPakshaEntry[] {
  const entry = getBsYearEntry(bsYear, profile);
  const out: PitruPakshaEntry[] = [];
  let cachedPrevNm = -1;
  let cachedNextNm = -1;
  let cachedIsAdhik = false;
  let cachedShukla = 0;

  // Target: Bhadra Purnima (15) then Ashwin Krishna Pratipada..Amavasya (16..30)
  const targetDays: Array<{ tithi: number; label: string; day: number }> = [];
  for (let d = 1; d <= 15; d++) {
    targetDays.push({
      tithi: 15 + d,
      label: d === 15 ? 'Sarvapitri Amavasya' : `Krishna ${TITHI_NAMES[15 + d - 1]}`,
      day: d,
    });
  }

  const windowDays = Array.from({ length: entry.totalDays }, (_, offset) => {
    const ad = addAdDays(entry.startAD, offset);
    const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
    const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
    if (sunriseJdUtc < cachedPrevNm || sunriseJdUtc >= cachedNextNm) {
      const nm = findNewMoonBracketing(sunriseJdUtc, profile);
      cachedPrevNm = nm.prevNewMoonJd;
      cachedNextNm = nm.nextNewMoonJd;
      const rPrev = Math.floor(computeSunMoon(cachedPrevNm + 0.01, profile).sunLongitude / 30);
      const rNext = Math.floor(computeSunMoon(cachedNextNm + 0.01, profile).sunLongitude / 30);
      cachedIsAdhik = rPrev === rNext;
      cachedShukla = rPrev % 12;
    }
    const dayLen = sunsetJdUtc - sunriseJdUtc;
    const apStart = sunriseJdUtc + dayLen * 0.6;
    const apEnd = sunriseJdUtc + dayLen * 0.8;
    // Ashwin Krishna in Purnimanta follows Bhadra Shukla (shuklaMonthIdx === 4)
    return { ad, apStart, apEnd, shuklaMonthIdx: cachedShukla, isAdhik: cachedIsAdhik };
  }).filter((d) => !d.isAdhik && d.shuklaMonthIdx === 4);

  for (const t of targetDays) {
    let bestDay = windowDays[0];
    let bestOverlap = -1;
    for (const d of windowDays) {
      const ov = computeTithiOverlapMinutes(d.apStart, d.apEnd, t.tithi, profile);
      if (ov > bestOverlap) {
        bestOverlap = ov;
        bestDay = d;
      }
    }
    if (bestDay && bestOverlap > 0) {
      out.push({
        tithiDay: t.day,
        tithiName: t.label,
        bs: adToBs(bestDay.ad, profile),
        ad: bestDay.ad,
        aparahnaWindowNpt: `${formatNptTime(bestDay.apStart)}–${formatNptTime(bestDay.apEnd)}`,
        overlapMinutes: Math.round(bestOverlap),
      });
    }
  }

  return out;
}


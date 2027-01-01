/**
 * Hardened Panchang calculator — Five limbs (Vara, Tithi, Nakshatra, Yoga, Karana)
 * plus ghadi-pala end times, Kshaya/Vriddhi tithi detection, Rahu Kaal / Abhijit /
 * Brahma Muhurta windows, Rashi, Ayana, Ritu, Rahu/Ketu, and Nepal Sambat.
 *
 * All limbs are computed at true Kathmandu sunrise (UTC+05:45) with end times
 * solved via binary search to < 1 second precision.
 *
 * @module panchang
 */

import {
  addAdDays,
  computeSunMoon,
  computeSunriseSunsetUtc,
  daysToGhadiPala,
  formatNptTime,
  norm360,
  signedDiffDeg,
  weekdayIndex,
} from './astronomy';
import { adToBs, BS_MONTH_NAMES, BS_MONTH_NAMES_NE } from './conversion';
import { OBSERVER_PRESETS } from './ephemeris';
import { deriveNepalSambat } from './nepal-sambat';
import type {
  CalendarProfile,
  DateParts,
  DayPanchang,
  MuhurtaWindow,
  NakshatraInfo,
  ObserverLocation,
  PanchangLimb,
  TithiInfo,
} from './types';

export const VARA_NAMES = [
  { name: 'Sunday', nameNe: 'आइतबार' },
  { name: 'Monday', nameNe: 'सोमबार' },
  { name: 'Tuesday', nameNe: 'मंगलबार' },
  { name: 'Wednesday', nameNe: 'बुधबार' },
  { name: 'Thursday', nameNe: 'बिहिबार' },
  { name: 'Friday', nameNe: 'शुक्रबार' },
  { name: 'Saturday', nameNe: 'शनिबार' },
] as const;

export const RASHI_NAMES = [
  { name: 'Mesha', nameNe: 'मेष' },
  { name: 'Vrishabha', nameNe: 'वृषभ' },
  { name: 'Mithuna', nameNe: 'मिथुन' },
  { name: 'Karka', nameNe: 'कर्कट' },
  { name: 'Simha', nameNe: 'सिंह' },
  { name: 'Kanya', nameNe: 'कन्या' },
  { name: 'Tula', nameNe: 'तुला' },
  { name: 'Vrishchika', nameNe: 'वृश्चिक' },
  { name: 'Dhanu', nameNe: 'धनु' },
  { name: 'Makara', nameNe: 'मकर' },
  { name: 'Kumbha', nameNe: 'कुम्भ' },
  { name: 'Meena', nameNe: 'मीन' },
] as const;

export const RITU_NAMES = [
  { name: 'Vasanta (Spring)', nameNe: 'वसन्त' },
  { name: 'Grishma (Summer)', nameNe: 'ग्रीष्म' },
  { name: 'Varsha (Monsoon)', nameNe: 'वर्षा' },
  { name: 'Sharad (Autumn)', nameNe: 'शरद' },
  { name: 'Hemanta (Pre-winter)', nameNe: 'हेमन्त' },
  { name: 'Shishira (Winter)', nameNe: 'शिशिर' },
] as const;

export const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya',
] as const;

export const TITHI_NAMES_NE = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'पूर्णिमा',
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी',
  'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी', 'औंसी',
] as const;

export const NAKSHATRA_NAMES = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
] as const;

export const NAKSHATRA_NAMES_NE = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा',
  'पुनर्वसु', 'पुष्य', 'अश्लेषा', 'मघा', 'पूर्वफाल्गुनी', 'उत्तरफाल्गुनी',
  'हस्ता', 'चित्रा', 'स्वाती', 'विशाखा', 'अनुराधा', 'ज्येष्ठा',
  'मूल', 'पूर्वाषाढा', 'उत्तराषाढा', 'श्रवण', 'धनिष्ठा', 'शतभिषा',
  'पूर्वभाद्रपदा', 'उत्तरभाद्रपदा', 'रेवती',
] as const;

export const YOGA_NAMES = [
  'Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda',
  'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva',
  'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan',
  'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla',
  'Brahma', 'Indra', 'Vaidhriti',
] as const;

export const YOGA_NAMES_NE = [
  'विष्कम्भ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगण्ड',
  'सुकर्मा', 'धृति', 'शूल', 'गण्ड', 'वृद्धि', 'ध्रुव',
  'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान',
  'परिघ', 'शिव', 'सिद्ध', 'साध्य', 'शुभ', 'शुक्ल',
  'ब्रह्म', 'इन्द्र', 'वैधृति',
] as const;

const MOVABLE_KARANAS = [
  { name: 'Bava', nameNe: 'बव' },
  { name: 'Balava', nameNe: 'बालव' },
  { name: 'Kaulava', nameNe: 'कौलव' },
  { name: 'Taitila', nameNe: 'तैतिल' },
  { name: 'Gara', nameNe: 'गर' },
  { name: 'Vanija', nameNe: 'वणिज' },
  { name: 'Vishti', nameNe: 'विष्टि' },
] as const;

// 1-indexed octant (1..8 of daytime duration) by weekday (0=Sun..6=Sat)
const RAHU_KAAL_SLOT = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_SLOT = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_SLOT = [7, 6, 5, 4, 3, 2, 1];

function getKaranaInfo(index1to60: number): { name: string; nameNe: string } {
  if (index1to60 === 1) return { name: 'Kimstughna', nameNe: 'किंस्तुघ्न' };
  if (index1to60 === 58) return { name: 'Shakuni', nameNe: 'शकुनि' };
  if (index1to60 === 59) return { name: 'Chatushpada', nameNe: 'चतुष्पद' };
  if (index1to60 === 60) return { name: 'Naga', nameNe: 'नाग' };
  return MOVABLE_KARANAS[(index1to60 - 2) % 7];
}

function buildOctantWindow(
  label: string,
  sunriseJdUtc: number,
  sunsetJdUtc: number,
  slot1to8: number
): MuhurtaWindow {
  const safeDaySpan = Math.max(1 / 24, sunsetJdUtc - sunriseJdUtc);
  const part = safeDaySpan / 8;
  const startJd = sunriseJdUtc + part * (slot1to8 - 1);
  const endJd = startJd + part;
  return { label, startNpt: formatNptTime(startJd), endNpt: formatNptTime(endJd) };
}

function solveAngleEndJd(
  startJdUtc: number,
  targetDeg: number,
  maxHours: number,
  angleFn: (jd: number) => number
): number {
  const target = norm360(targetDeg);
  let lo = startJdUtc;
  let hi = startJdUtc + maxHours / 24;

  let guard = 0;
  while (signedDiffDeg(angleFn(hi), target) < 0 && guard < 6) {
    hi += 0.25;
    guard++;
  }

  for (let i = 0; i < 34; i++) {
    const mid = (lo + hi) / 2;
    if (signedDiffDeg(angleFn(mid), target) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function findSurroundingNewMoons(
  jdUtc: number,
  profile: CalendarProfile
): { prevNewMoonJd: number; nextNewMoonJd: number } {
  const elongFn = (jd: number) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  };
  const currentElong = elongFn(jdUtc);
  const synodic = 29.530589;
  const approxPrev = jdUtc - (currentElong / 360) * synodic;
  const refine = (approx: number): number => {
    let lo = approx - 2;
    let hi = approx + 2;
    for (let i = 0; i < 34; i++) {
      const mid = (lo + hi) / 2;
      if (signedDiffDeg(elongFn(mid), 0) < 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  return {
    prevNewMoonJd: refine(approxPrev),
    nextNewMoonJd: refine(approxPrev + synodic),
  };
}

/**
 * Compute full hardened Panchang for a Gregorian date.
 */
export function getDayPanchang(
  ad: DateParts,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): DayPanchang {
  const bs = adToBs(ad, profile);
  const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
  const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(
    ad,
    observer.latDeg,
    observer.lonDeg,
    atm
  );
  const prevSunriseJd = computeSunriseSunsetUtc(
    addAdDays(ad, -1),
    observer.latDeg,
    observer.lonDeg,
    atm
  ).sunriseJdUtc;
  const nextSunriseJd = computeSunriseSunsetUtc(
    addAdDays(ad, 1),
    observer.latDeg,
    observer.lonDeg,
    atm
  ).sunriseJdUtc;

  const sm = computeSunMoon(sunriseJdUtc, profile);
  const smPrev = computeSunMoon(prevSunriseJd, profile);
  const smNext = computeSunMoon(nextSunriseJd, profile);

  const elong = norm360(sm.moonLongitude - sm.sunLongitude);
  const tithiIdx = Math.floor(elong / 12) + 1;
  const prevTithiIdx = Math.floor(norm360(smPrev.moonLongitude - smPrev.sunLongitude) / 12) + 1;
  const nextTithiIdx = Math.floor(norm360(smNext.moonLongitude - smNext.sunLongitude) / 12) + 1;

  // Detect Vriddhi (repeated across two consecutive sunrises) and Kshaya (skipped tithi)
  const isVriddhi = tithiIdx === prevTithiIdx || tithiIdx === nextTithiIdx;
  const kshayaTithiIndices: number[] = [];
  const gap = (nextTithiIdx - tithiIdx + 30) % 30;
  if (gap >= 2 && gap <= 3) {
    for (let k = 1; k < gap; k++) {
      kshayaTithiIndices.push(((tithiIdx - 1 + k) % 30) + 1);
    }
  }

  const isShukla = tithiIdx <= 15;
  const pakshaDay = isShukla ? tithiIdx : tithiIdx - 15;
  const tithiEndJd = solveAngleEndJd(sunriseJdUtc, tithiIdx * 12, 30, (jd) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  });

  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(sm.moonLongitude / nakSpan) + 1;
  const pada = Math.floor((sm.moonLongitude % nakSpan) / (nakSpan / 4)) + 1;
  const nakEndJd = solveAngleEndJd(sunriseJdUtc, nakIdx * nakSpan, 32, (jd) => {
    return computeSunMoon(jd, profile).moonLongitude;
  });

  const yogaSum = norm360(sm.sunLongitude + sm.moonLongitude);
  const yogaIdx = Math.floor(yogaSum / nakSpan) + 1;
  const yogaEndJd = solveAngleEndJd(sunriseJdUtc, yogaIdx * nakSpan, 30, (jd) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.sunLongitude + s.moonLongitude);
  });

  const karanaIdx = Math.floor(elong / 6) + 1;
  const karanaMeta = getKaranaInfo(karanaIdx);
  const karanaEndJd = solveAngleEndJd(sunriseJdUtc, karanaIdx * 6, 18, (jd) => {
    const s = computeSunMoon(jd, profile);
    return norm360(s.moonLongitude - s.sunLongitude);
  });

  const { prevNewMoonJd, nextNewMoonJd } = findSurroundingNewMoons(sunriseJdUtc, profile);
  const rashiPrev = Math.floor(computeSunMoon(prevNewMoonJd + 0.01, profile).sunLongitude / 30);
  const rashiNext = Math.floor(computeSunMoon(nextNewMoonJd + 0.01, profile).sunLongitude / 30);
  const isAdhik = rashiPrev === rashiNext;
  const lunarMonthIdx = rashiPrev % 12;

  const wIdx = weekdayIndex(ad);
  const status = bs.year >= 2084 ? 'projected' : 'computed';
  const sourceBase =
    profile === 'Surya-Nepal'
      ? 'Surya Siddhanta (bija -4, bhujantara), Kathmandu true sunrise (R17)'
      : profile === 'Ketaki-Nepal'
        ? 'Ketaki-Nepal (40-term Meeus/ELP series on TT, Ketaki ayanamsa, true node)'
        : 'Modern-Drik (40-term Meeus/ELP series on TT, Lahiri ayanamsa, mean node)';
  const limbConfidence = profile === 'Surya-Nepal' ? 0.97 : profile === 'Ketaki-Nepal' ? 0.955 : 0.95;

  const sunRashiIdx = Math.floor(sm.sunLongitude / 30) % 12;
  const moonRashiIdx = Math.floor(sm.moonLongitude / 30) % 12;
  // Ayana: Makara (270°) to Karka (90°) = Uttarayana; else Dakshinayana
  const ayana: DayPanchang['ayana'] =
    sm.sunLongitude >= 270 || sm.sunLongitude < 90 ? 'Uttarayana' : 'Dakshinayana';
  // Ritu (2 solar months per season starting from Meena/Chaitra -> Vasanta)
  const rituIdx = Math.floor(((sunRashiIdx + 1) % 12) / 2);

  // Muhurta windows (clamped to >=1h synthetic solar window under polar extremes)
  const rawDayLenDays = Math.max(0, sunsetJdUtc - sunriseJdUtc);
  const dayLenDays = Math.max(1 / 24, rawDayLenDays);
  const muhurta15 = dayLenDays / 15;
  const abhijitStart = sunriseJdUtc + muhurta15 * 7;
  const abhijitEnd = sunriseJdUtc + muhurta15 * 8;
  const brahmaStart = sunriseJdUtc - 96 / 1440; // 2 muhurtas (96 min) before sunrise
  const brahmaEnd = sunriseJdUtc - 48 / 1440;

  const tithiValue: TithiInfo = {
    index: tithiIdx,
    name: TITHI_NAMES[tithiIdx - 1],
    nameNe: TITHI_NAMES_NE[tithiIdx - 1],
    paksha: isShukla ? 'Shukla' : 'Krishna',
    pakshaNe: isShukla ? 'शुक्ल' : 'कृष्ण',
    pakshaDay,
    endsAt: formatNptTime(tithiEndJd),
    endsAtGhadiPala: daysToGhadiPala(tithiEndJd - sunriseJdUtc),
    endJdUtc: tithiEndJd,
    isVriddhi,
    kshayaTithiIndices,
  };

  const nakshatraValue: NakshatraInfo = {
    index: nakIdx,
    name: NAKSHATRA_NAMES[nakIdx - 1],
    nameNe: NAKSHATRA_NAMES_NE[nakIdx - 1],
    pada,
    endsAt: formatNptTime(nakEndJd),
    endsAtGhadiPala: daysToGhadiPala(nakEndJd - sunriseJdUtc),
    endJdUtc: nakEndJd,
  };

  const yogaValue: PanchangLimb = {
    index: yogaIdx,
    name: YOGA_NAMES[yogaIdx - 1],
    nameNe: YOGA_NAMES_NE[yogaIdx - 1],
    endsAt: formatNptTime(yogaEndJd),
    endsAtGhadiPala: daysToGhadiPala(yogaEndJd - sunriseJdUtc),
    endJdUtc: yogaEndJd,
  };

  const karanaValue: PanchangLimb = {
    index: karanaIdx,
    name: karanaMeta.name,
    nameNe: karanaMeta.nameNe,
    endsAt: formatNptTime(karanaEndJd),
    endsAtGhadiPala: daysToGhadiPala(karanaEndJd - sunriseJdUtc),
    endJdUtc: karanaEndJd,
  };

  const altProfile: CalendarProfile = profile === 'Surya-Nepal' ? 'Modern-Drik' : 'Surya-Nepal';
  const altSm = computeSunMoon(sunriseJdUtc, altProfile);
  const altTithiIdx = Math.floor(norm360(altSm.moonLongitude - altSm.sunLongitude) / 12) + 1;
  const moonDiffDeg = Math.abs(signedDiffDeg(sm.moonLongitude, altSm.moonLongitude));
  const profileNote =
    altTithiIdx !== tithiIdx
      ? `${altProfile} differs: ${TITHI_NAMES[altTithiIdx - 1]} at sunrise (Moon Δ ${moonDiffDeg.toFixed(2)}°)`
      : `${profile} & ${altProfile} agree on ${tithiValue.name} (Moon Δ ${moonDiffDeg.toFixed(2)}°)`;

  return {
    bs,
    ad,
    profile,
    sunriseNpt: formatNptTime(sunriseJdUtc),
    sunsetNpt: formatNptTime(sunsetJdUtc),
    sunriseJdUtc,
    sunsetJdUtc,
    dayLengthMinutes: Math.round(rawDayLenDays * 1440),
    vara: { index: wIdx, name: VARA_NAMES[wIdx].name, nameNe: VARA_NAMES[wIdx].nameNe },
    tithi: {
      value: tithiValue,
      status,
      profile,
      rule: 'Elongation (Moon - Sun) / 12° at Kathmandu sunrise',
      source: sourceBase,
      confidence: limbConfidence,
    },
    nakshatra: {
      value: nakshatraValue,
      status,
      profile,
      rule: 'Sidereal Moon longitude / 13°20′ at Kathmandu sunrise',
      source: sourceBase,
      confidence: limbConfidence,
    },
    yoga: {
      value: yogaValue,
      status,
      profile,
      rule: '(Sidereal Sun + Moon) / 13°20′ at Kathmandu sunrise',
      source: sourceBase,
      confidence: limbConfidence,
    },
    karana: {
      value: karanaValue,
      status,
      profile,
      rule: 'Half-tithi (Moon - Sun) / 6° at Kathmandu sunrise',
      source: sourceBase,
      confidence: limbConfidence,
    },
    lunarMonth: {
      value: {
        index: lunarMonthIdx,
        name: `${isAdhik ? 'Adhik ' : ''}${BS_MONTH_NAMES[lunarMonthIdx]}`,
        nameNe: `${isAdhik ? 'अधिक ' : ''}${BS_MONTH_NAMES_NE[lunarMonthIdx]}`,
        isAdhik,
      },
      status,
      profile,
      rule: 'Amanta lunar month; Adhik when no sankranti falls between consecutive new moons',
      source: sourceBase,
      confidence: 0.96,
    },
    nepalSambat: deriveNepalSambat(ad, lunarMonthIdx, isAdhik, tithiIdx, profile, status),
    sunRashi: { index: sunRashiIdx, ...RASHI_NAMES[sunRashiIdx] },
    moonRashi: { index: moonRashiIdx, ...RASHI_NAMES[moonRashiIdx] },
    ayana,
    ritu: RITU_NAMES[rituIdx],
    muhurta: {
      brahmaMuhurta: {
        label: 'Brahma Muhurta',
        startNpt: formatNptTime(brahmaStart),
        endNpt: formatNptTime(brahmaEnd),
      },
      abhijitMuhurta: {
        label: 'Abhijit Muhurta',
        startNpt: formatNptTime(abhijitStart),
        endNpt: formatNptTime(abhijitEnd),
      },
      rahuKaal: buildOctantWindow('Rahu Kaal', sunriseJdUtc, sunsetJdUtc, RAHU_KAAL_SLOT[wIdx]),
      yamaganda: buildOctantWindow('Yamaganda', sunriseJdUtc, sunsetJdUtc, YAMAGANDA_SLOT[wIdx]),
      gulikaKaal: buildOctantWindow('Gulika Kaal', sunriseJdUtc, sunsetJdUtc, GULIKA_SLOT[wIdx]),
    },
    sunLongitude: sm.sunLongitude,
    moonLongitude: sm.moonLongitude,
    rahuLongitude: sm.rahuLongitude,
    ketuLongitude: sm.ketuLongitude,
    profileNote,
  };
}

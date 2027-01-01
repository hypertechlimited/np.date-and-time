/**
 * Core Jyotish, Lagna/Bhava, Muhurta (Choghadiya/Hora), Special Yogas, and
 * Vimshottari Dasha computation engine.
 *
 * All calculations run from first principles with zero external dependencies.
 *
 * @module jyotish
 */

import {
  addAdDays,
  computeSunriseSunsetUtc,
  formatNptTime,
  ghadiPalaToDays,
  gregorianToJd,
  jdToGregorian,
  norm360,
  weekdayIndex,
} from './astronomy';
import { bsToAd } from './conversion';
import {
  computeAllGrahas,
  computeNavamshaIndex,
  computeNutationAndObliquity,
  OBSERVER_PRESETS,
} from './ephemeris';
import { NAKSHATRA_NAMES, RASHI_NAMES } from './panchang';
import type {
  AntardashaPeriod,
  BhavaCusp,
  BirthRecordInput,
  BirthRecordResult,
  CalendarProfile,
  ChoghadiyaSlot,
  DashaYearMode,
  DateParts,
  GrahaAspect,
  GrahaId,
  GrahaPosition,
  HoraSlot,
  MahadashaPeriod,
  NavagrahaChart,
  ObserverLocation,
  SadeSatiReport,
  ShodashvargaMap,
  SpecialYogaHit,
  SuryaOptions,
  VargaDivision,
  VimshottariTimeline,
} from './types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Compute Greenwich Mean Sidereal Time (GMST) in degrees [0, 360) (Meeus Ch. 12).
 */
export function computeGmstDeg(jdUtc: number): number {
  const t = (jdUtc - 2451545.0) / 36525;
  const gmst =
    280.46061837 +
    360.98564736629 * (jdUtc - 2451545.0) +
    0.000387933 * t * t -
    (t * t * t) / 38710000;
  return norm360(gmst);
}

/**
 * Compute tropical Ascendant (Lagna) and Midheaven (MC) in degrees [0, 360).
 */
export function computeLagnaAndMcTropical(
  jdUtc: number,
  latDeg: number,
  lonDeg: number
): { gmstDeg: number; lstDeg: number; lagnaTropDeg: number; mcTropDeg: number } {
  const gmstDeg = computeGmstDeg(jdUtc);
  const { deltaPsiDeg, trueObliquityDeg } = computeNutationAndObliquity(jdUtc);
  const epsRad = trueObliquityDeg * DEG_TO_RAD;
  const gastDeg = norm360(gmstDeg + deltaPsiDeg * Math.cos(epsRad));
  const lstDeg = norm360(gastDeg + lonDeg);

  const theta = lstDeg * DEG_TO_RAD;
  const phi = latDeg * DEG_TO_RAD;

  const lagnaTropDeg = norm360(
    Math.atan2(
      Math.cos(theta),
      -(Math.sin(theta) * Math.cos(epsRad) + Math.tan(phi) * Math.sin(epsRad))
    ) * RAD_TO_DEG
  );

  const mcTropDeg = norm360(
    Math.atan2(Math.sin(theta), Math.cos(theta) * Math.cos(epsRad)) * RAD_TO_DEG
  );

  return { gmstDeg, lstDeg, lagnaTropDeg, mcTropDeg };
}

/**
 * Compute Porphyry / Sripati quadrant house cusps from sidereal Ascendant and MC.
 */
function buildBhavas(lagnaSidDeg: number, mcSidDeg: number): BhavaCusp[] {
  const lagnaRashiIdx = Math.floor(norm360(lagnaSidDeg) / 30) % 12;
  const ic = norm360(mcSidDeg + 180);
  const dsc = norm360(lagnaSidDeg + 180);

  const spanForward = (fromDeg: number, toDeg: number) => norm360(toDeg - fromDeg);
  const q1 = spanForward(lagnaSidDeg, ic) / 3; // Houses 1->4
  const q2 = spanForward(ic, dsc) / 3; // Houses 4->7
  const q3 = spanForward(dsc, mcSidDeg) / 3; // Houses 7->10
  const q4 = spanForward(mcSidDeg, lagnaSidDeg) / 3; // Houses 10->1

  const cusps = [
    lagnaSidDeg,
    norm360(lagnaSidDeg + q1),
    norm360(lagnaSidDeg + 2 * q1),
    ic,
    norm360(ic + q2),
    norm360(ic + 2 * q2),
    dsc,
    norm360(dsc + q3),
    norm360(dsc + 2 * q3),
    mcSidDeg,
    norm360(mcSidDeg + q4),
    norm360(mcSidDeg + 2 * q4),
  ];

  return cusps.map((cusp, idx) => {
    const rIdx = (lagnaRashiIdx + idx) % 12;
    return {
      house: idx + 1,
      rashiIndex: rIdx,
      rashiName: RASHI_NAMES[rIdx].name,
      wholeSignStartDeg: rIdx * 30,
      sripatiCuspDeg: Number(cusp.toFixed(4)),
    };
  });
}

/**
 * Compute full 9-planet Navagraha chart with Lagna, MC, Navamsha, and 12 Bhavas
 * for any UTC Julian Day, observer location, and calendar profile.
 */
export function computeNavagrahaChart(
  jdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal',
  observer: ObserverLocation = OBSERVER_PRESETS[0],
  options?: SuryaOptions
): NavagrahaChart {
  const { grahas, ayanamsaDeg, deltaTSeconds } = computeAllGrahas(jdUtc, profile, options);
  const { gmstDeg, lstDeg, lagnaTropDeg, mcTropDeg } = computeLagnaAndMcTropical(
    jdUtc,
    observer.latDeg,
    observer.lonDeg
  );

  const lagnaSiderealDeg = norm360(lagnaTropDeg - ayanamsaDeg);
  const mcSiderealDeg = norm360(mcTropDeg - ayanamsaDeg);
  const lagnaRashiIdx = Math.floor(lagnaSiderealDeg / 30) % 12;
  const lagnaNavIdx = computeNavamshaIndex(lagnaSiderealDeg);

  return {
    jdUtc,
    profile,
    observer,
    deltaTSeconds: Number(deltaTSeconds.toFixed(2)),
    ayanamsaDeg: Number(ayanamsaDeg.toFixed(4)),
    gmstDeg: Number(gmstDeg.toFixed(4)),
    lstDeg: Number(lstDeg.toFixed(4)),
    lagnaSiderealDeg: Number(lagnaSiderealDeg.toFixed(4)),
    lagnaRashi: {
      index: lagnaRashiIdx,
      ...RASHI_NAMES[lagnaRashiIdx],
      degreeInSign: Number((lagnaSiderealDeg % 30).toFixed(4)),
    },
    lagnaNavamsha: {
      index: lagnaNavIdx,
      ...RASHI_NAMES[lagnaNavIdx],
    },
    mcSiderealDeg: Number(mcSiderealDeg.toFixed(4)),
    grahas,
    bhavas: buildBhavas(lagnaSiderealDeg, mcSiderealDeg),
  };
}

// =========================================================================
// CHOGHADIYA (8 DAY + 8 NIGHT) & HORA (24 PLANETARY HOURS)
// =========================================================================

const CHALDEAN_ORDER: readonly GrahaId[] = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
];

const WEEKDAY_LORDS: readonly GrahaId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

const CHOGHADIYA_META: Record<
  ChoghadiyaSlot['name'],
  { ruler: GrahaId; quality: ChoghadiyaSlot['quality'] }
> = {
  Udveg: { ruler: 'Sun', quality: 'inauspicious' },
  Char: { ruler: 'Venus', quality: 'neutral' },
  Labh: { ruler: 'Mercury', quality: 'auspicious' },
  Amrit: { ruler: 'Moon', quality: 'auspicious' },
  Kaal: { ruler: 'Saturn', quality: 'inauspicious' },
  Shubh: { ruler: 'Jupiter', quality: 'auspicious' },
  Rog: { ruler: 'Mars', quality: 'inauspicious' },
};

const DAY_CHOGHADIYA_SEQ: readonly ChoghadiyaSlot['name'][] = [
  'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog',
];
const NIGHT_CHOGHADIYA_SEQ: readonly ChoghadiyaSlot['name'][] = [
  'Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg',
];

const DAY_START_OFFSET = [0, 3, 6, 2, 5, 1, 4]; // Sunday=Udveg, Mon=Amrit, Tue=Rog, etc.
const NIGHT_START_OFFSET = [0, 2, 4, 6, 1, 3, 5]; // Sunday=Shubh, Mon=Char, Tue=Kaal, etc.

/**
 * Compute 16 Choghadiya periods (8 daytime + 8 nighttime) for a civil date.
 */
export function computeChoghadiya(
  ad: DateParts,
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): ChoghadiyaSlot[] {
  const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
  const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
  const nextSunriseJd = computeSunriseSunsetUtc(
    addAdDays(ad, 1),
    observer.latDeg,
    observer.lonDeg,
    atm
  ).sunriseJdUtc;
  const wIdx = weekdayIndex(ad);
  const slots: ChoghadiyaSlot[] = [];

  const safeDaySpan = Math.max(1 / 24, sunsetJdUtc - sunriseJdUtc);
  const effectiveSunsetJd = sunriseJdUtc + safeDaySpan;
  const safeNightSpan = Math.max(1 / 24, nextSunriseJd - effectiveSunsetJd);

  const dayPart = safeDaySpan / 8;
  for (let i = 0; i < 8; i++) {
    const name = DAY_CHOGHADIYA_SEQ[(DAY_START_OFFSET[wIdx] + i) % 7];
    const startJd = sunriseJdUtc + i * dayPart;
    const endJd = startJd + dayPart;
    slots.push({
      index: i + 1,
      period: 'day',
      name,
      ruler: CHOGHADIYA_META[name].ruler,
      quality: CHOGHADIYA_META[name].quality,
      startNpt: formatNptTime(startJd),
      endNpt: formatNptTime(endJd),
    });
  }

  const nightPart = safeNightSpan / 8;
  for (let i = 0; i < 8; i++) {
    const name = NIGHT_CHOGHADIYA_SEQ[(NIGHT_START_OFFSET[wIdx] + i) % 7];
    const startJd = effectiveSunsetJd + i * nightPart;
    const endJd = startJd + nightPart;
    slots.push({
      index: i + 9,
      period: 'night',
      name,
      ruler: CHOGHADIYA_META[name].ruler,
      quality: CHOGHADIYA_META[name].quality,
      startNpt: formatNptTime(startJd),
      endNpt: formatNptTime(endJd),
    });
  }

  return slots;
}

/**
 * Compute 24 planetary Hora windows (12 day + 12 night) in Chaldean sequence.
 */
export function computeHora(
  ad: DateParts,
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): HoraSlot[] {
  const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
  const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
  const nextSunriseJd = computeSunriseSunsetUtc(
    addAdDays(ad, 1),
    observer.latDeg,
    observer.lonDeg,
    atm
  ).sunriseJdUtc;
  const wIdx = weekdayIndex(ad);
  const startChaldeanIdx = CHALDEAN_ORDER.indexOf(WEEKDAY_LORDS[wIdx]);

  const slots: HoraSlot[] = [];
  const safeDaySpan = Math.max(1 / 24, sunsetJdUtc - sunriseJdUtc);
  const effectiveSunsetJd = sunriseJdUtc + safeDaySpan;
  const safeNightSpan = Math.max(1 / 24, nextSunriseJd - effectiveSunsetJd);
  const dayHour = safeDaySpan / 12;
  const nightHour = safeNightSpan / 12;

  for (let i = 0; i < 24; i++) {
    const isDay = i < 12;
    const startJd = isDay ? sunriseJdUtc + i * dayHour : effectiveSunsetJd + (i - 12) * nightHour;
    const endJd = startJd + (isDay ? dayHour : nightHour);
    slots.push({
      index: i + 1,
      period: isDay ? 'day' : 'night',
      ruler: CHALDEAN_ORDER[(startChaldeanIdx + i) % 7],
      startNpt: formatNptTime(startJd),
      endNpt: formatNptTime(endJd),
    });
  }

  return slots;
}

// =========================================================================
// SPECIAL PANCHANG YOGAS (SARVARTHA SIDDHI, AMRIT SIDDHI, BHADRA, ETC.)
// =========================================================================

// 1-indexed nakshatra sets by weekday (0=Sun..6=Sat)
const SARVARTHA_SIDDHI_NAK: readonly number[][] = [
  [1, 4, 8, 12, 13, 19, 21], // Sun
  [4, 5, 8, 17, 22],         // Mon
  [1, 3, 9, 21],             // Tue
  [3, 4, 5, 13, 17],         // Wed
  [1, 7, 8, 17, 27],         // Thu
  [1, 17, 22, 27],           // Fri
  [4, 15, 22],               // Sat
];

const AMRIT_SIDDHI_NAK: readonly number[] = [
  13, // Sun + Hasta
  5,  // Mon + Mrigashira
  1,  // Tue + Ashwini
  17, // Wed + Anuradha
  8,  // Thu + Pushya
  27, // Fri + Revati
  4,  // Sat + Rohini
];

/**
 * Evaluate classical special Panchang yogas at sunrise.
 */
export function evaluateSpecialYogas(
  weekdayIdx0Sun: number,
  tithiIdx1to30: number,
  nakshatraIdx1to27: number,
  karanaName: string
): SpecialYogaHit[] {
  const hits: SpecialYogaHit[] = [];

  if (SARVARTHA_SIDDHI_NAK[weekdayIdx0Sun].includes(nakshatraIdx1to27)) {
    hits.push({
      name: 'Sarvartha Siddhi Yoga',
      kind: 'auspicious',
      rule: `Weekday + ${NAKSHATRA_NAMES[nakshatraIdx1to27 - 1]} nakshatra combination`,
    });
  }
  if (AMRIT_SIDDHI_NAK[weekdayIdx0Sun] === nakshatraIdx1to27) {
    hits.push({
      name: 'Amrit Siddhi Yoga',
      kind: 'auspicious',
      rule: `Weekday + ${NAKSHATRA_NAMES[nakshatraIdx1to27 - 1]} auspicious conjunction`,
    });
  }
  if (
    [0, 2, 6].includes(weekdayIdx0Sun) &&
    [2, 7, 12, 17, 22, 27].includes(tithiIdx1to30) &&
    [3, 7, 12, 16, 21, 25].includes(nakshatraIdx1to27)
  ) {
    hits.push({
      name: 'Tripushkara Yoga',
      kind: 'caution',
      rule: 'Sun/Tue/Sat + Bhadra tithi + three-pada nakshatra (events tend to repeat)',
    });
  }
  if (karanaName === 'Vishti') {
    hits.push({
      name: 'Bhadra (Vishti Karana)',
      kind: 'caution',
      rule: 'Vishti karana active at sunrise — traditionally avoided for auspicious starts',
    });
  }

  return hits;
}

// =========================================================================
// VIMSHOTTARI DASHA (120-YEAR CYCLE FROM EXACT MOON LONGITUDE)
// =========================================================================

const VIMSHOTTARI_SEQ: readonly { lord: GrahaId; years: number }[] = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

const DASHA_YEAR_DAYS: Record<DashaYearMode, number> = {
  solar: 365.2425,
  sidereal: 365.25636,
  savana: 360.0,
};

/**
 * Compute full 120-year Vimshottari Mahadasha + Antardasha timeline
 * from the sidereal Moon longitude and birth date, supporting solar,
 * sidereal, or traditional 360-day Savana year conventions.
 */
export function computeVimshottariDasha(
  moonSiderealLonDeg: number,
  birthAd: DateParts,
  yearMode: DashaYearMode = 'solar'
): VimshottariTimeline {
  const daysPerYear = DASHA_YEAR_DAYS[yearMode];
  const normMoon = norm360(moonSiderealLonDeg);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(normMoon / nakSpan) % 27;
  const fractionElapsed = (normMoon % nakSpan) / nakSpan;
  const startSeqIdx = nakIdx % 9;
  const birthJd = gregorianToJd(birthAd.year, birthAd.month, birthAd.day, 0);

  const mahadashas: MahadashaPeriod[] = [];
  let cursorJd = birthJd;

  for (let i = 0; i < 9; i++) {
    const seqIdx = (startSeqIdx + i) % 9;
    const item = VIMSHOTTARI_SEQ[seqIdx];
    const remainingYears = i === 0 ? item.years * (1 - fractionElapsed) : item.years;
    const mStartJd = i === 0 ? birthJd - item.years * fractionElapsed * daysPerYear : cursorJd;
    const mEndJd = cursorJd + remainingYears * daysPerYear;

    const antardashas: AntardashaPeriod[] = [];
    let adCursor = mStartJd;
    for (let j = 0; j < 9; j++) {
      const adItem = VIMSHOTTARI_SEQ[(seqIdx + j) % 9];
      const adYears = (item.years * adItem.years) / 120;
      const adEnd = adCursor + adYears * daysPerYear;
      antardashas.push({
        lord: adItem.lord,
        years: Number(adYears.toFixed(4)),
        startAd: jdToGregorian(adCursor).date,
        endAd: jdToGregorian(adEnd).date,
      });
      adCursor = adEnd;
    }

    mahadashas.push({
      lord: item.lord,
      years: item.years,
      remainingYears: Number(remainingYears.toFixed(4)),
      startAd: jdToGregorian(cursorJd).date,
      endAd: jdToGregorian(mEndJd).date,
      antardashas,
    });
    cursorJd = mEndJd;
  }

  return {
    birthNakshatra: NAKSHATRA_NAMES[nakIdx],
    birthNakshatraLord: VIMSHOTTARI_SEQ[startSeqIdx].lord,
    fractionElapsed: Number(fractionElapsed.toFixed(6)),
    mahadashas,
  };
}

// =========================================================================
// SHODASHVARGA (ALL 16 PARASHARI DIVISIONAL CHARTS, D1–D60)
// =========================================================================

function vargaEntry(rIdx: number) {
  const idx = ((rIdx % 12) + 12) % 12;
  return { rashiIndex: idx, rashiName: RASHI_NAMES[idx].name, rashiNameNe: RASHI_NAMES[idx].nameNe };
}

/**
 * Compute all 16 classical Parashari divisional charts (Shodashvarga D1–D60)
 * for any sidereal ecliptic longitude.
 */
export function computeShodashvarga(siderealLonDeg: number): ShodashvargaMap {
  const lon = norm360(siderealLonDeg);
  const sign = Math.floor(lon / 30) % 12; // 0=Aries..11=Pisces
  const deg = lon % 30;
  const isOdd = sign % 2 === 0; // Aries (0) = odd sign in classical 1-based counting
  const modality = sign % 3; // 0=Movable, 1=Fixed, 2=Dual

  // D2 Hora (Parashari Sun/Moon hora)
  const d2 = isOdd ? (deg < 15 ? 4 : 3) : (deg < 15 ? 3 : 4);
  // D3 Drekkana (1st, 5th, 9th)
  const d3 = (sign + Math.floor(deg / 10) * 4) % 12;
  // D4 Chaturthamsha (1st, 4th, 7th, 10th)
  const d4 = (sign + Math.floor(deg / 7.5) * 3) % 12;
  // D7 Saptamsha
  const d7 = ((isOdd ? sign : sign + 6) + Math.floor((deg * 7) / 30)) % 12;
  // D9 Navamsha
  const d9 = computeNavamshaIndex(lon);
  // D10 Dashamsha
  const d10 = ((isOdd ? sign : sign + 8) + Math.floor((deg * 10) / 30)) % 12;
  // D12 Dwadashamsha
  const d12 = (sign + Math.floor((deg * 12) / 30)) % 12;
  // D16 Shodashamsha
  const d16Start = modality === 0 ? 0 : modality === 1 ? 4 : 8;
  const d16 = (d16Start + Math.floor((deg * 16) / 30)) % 12;
  // D20 Vimshamsha
  const d20Start = modality === 0 ? 0 : modality === 1 ? 8 : 4;
  const d20 = (d20Start + Math.floor((deg * 20) / 30)) % 12;
  // D24 Chaturvimshamsha
  const d24 = ((isOdd ? 4 : 3) + Math.floor((deg * 24) / 30)) % 12;
  // D27 Saptavimshamsha (Bhamsha)
  const d27Start = [0, 3, 6, 9][sign % 4];
  const d27 = (d27Start + Math.floor((deg * 27) / 30)) % 12;
  // D30 Trimshamsha (Parashari unequal degrees)
  let d30: number;
  if (isOdd) {
    if (deg < 5) d30 = 0; // Mars (Aries)
    else if (deg < 10) d30 = 10; // Saturn (Aquarius)
    else if (deg < 18) d30 = 8; // Jupiter (Sagittarius)
    else if (deg < 25) d30 = 2; // Mercury (Gemini)
    else d30 = 6; // Venus (Libra)
  } else {
    if (deg < 5) d30 = 1; // Venus (Taurus)
    else if (deg < 12) d30 = 5; // Mercury (Virgo)
    else if (deg < 20) d30 = 11; // Jupiter (Pisces)
    else if (deg < 25) d30 = 9; // Saturn (Capricorn)
    else d30 = 7; // Mars (Scorpio)
  }
  // D40 Khavedamsha
  const d40 = ((isOdd ? 0 : 6) + Math.floor((deg * 40) / 30)) % 12;
  // D45 Akshavedamsha
  const d45Start = modality === 0 ? 0 : modality === 1 ? 4 : 8;
  const d45 = (d45Start + Math.floor((deg * 45) / 30)) % 12;
  // D60 Shashtiamsha
  const d60 = (sign + Math.floor((deg * 60) / 30)) % 12;

  const map: Record<VargaDivision, ReturnType<typeof vargaEntry>> = {
    D1: vargaEntry(sign),
    D2: vargaEntry(d2),
    D3: vargaEntry(d3),
    D4: vargaEntry(d4),
    D7: vargaEntry(d7),
    D9: vargaEntry(d9),
    D10: vargaEntry(d10),
    D12: vargaEntry(d12),
    D16: vargaEntry(d16),
    D20: vargaEntry(d20),
    D24: vargaEntry(d24),
    D27: vargaEntry(d27),
    D30: vargaEntry(d30),
    D40: vargaEntry(d40),
    D45: vargaEntry(d45),
    D60: vargaEntry(d60),
  };
  return map;
}

// =========================================================================
// SADE SATI & VEDIC DRISHTI (PLANETARY ASPECTS)
// =========================================================================

export function computeSadeSatiStatus(
  natalMoonRashiIndex: number,
  transitSaturnRashiIndex: number
): SadeSatiReport {
  const houseFromMoon = ((transitSaturnRashiIndex - natalMoonRashiIndex + 12) % 12) + 1;
  let phase: SadeSatiReport['phase'] = 'None';
  if (houseFromMoon === 12) phase = 'Rising (12th)';
  else if (houseFromMoon === 1) phase = 'Peak (1st)';
  else if (houseFromMoon === 2) phase = 'Setting (2nd)';

  return {
    natalMoonRashiIndex,
    natalMoonRashiName: RASHI_NAMES[natalMoonRashiIndex].name,
    transitSaturnRashiIndex,
    transitSaturnRashiName: RASHI_NAMES[transitSaturnRashiIndex].name,
    houseFromMoon,
    phase,
    isActive: phase !== 'None',
  };
}

const SPECIAL_ASPECTS: Partial<Record<GrahaId, readonly number[]>> = {
  Mars: [4, 8],
  Jupiter: [5, 9],
  Saturn: [3, 10],
  Rahu: [5, 9],
  Ketu: [5, 9],
};

export function computeGrahaAspects(grahas: readonly GrahaPosition[]): GrahaAspect[] {
  const aspects: GrahaAspect[] = [];
  for (const g of grahas) {
    const r7 = (g.rashi.index + 6) % 12;
    aspects.push({
      from: g.id,
      toRashiIndex: r7,
      toRashiName: RASHI_NAMES[r7].name,
      aspectHouse: 7,
      isSpecial: false,
    });
    const specials = SPECIAL_ASPECTS[g.id] ?? [];
    for (const h of specials) {
      const target = (g.rashi.index + h - 1) % 12;
      aspects.push({
        from: g.id,
        toRashiIndex: target,
        toRashiName: RASHI_NAMES[target].name,
        aspectHouse: h,
        isSpecial: true,
      });
    }
  }
  return aspects;
}

// =========================================================================
// HISTORICAL NEPALI BIRTH-RECORD GHADI-PALA CONVERTER (HYA-667)
// =========================================================================

/**
 * Convert a traditional Nepali birth record (BS date + ghadi/pala/vipala
 * after local sunrise) into exact AD date, NPT clock time, full Navagraha
 * chart, Moon Shodashvarga (D1–D60), Vimshottari Dasha, and Sade Sati status.
 */
export function convertGhadiPalaBirthRecord(input: BirthRecordInput): BirthRecordResult {
  const profile = input.profile ?? 'Surya-Nepal';
  const observer = input.observer ?? OBSERVER_PRESETS[0];
  const ad = bsToAd(input.bs, profile);
  const atm = observer.elevationM !== undefined ? { elevationM: observer.elevationM } : undefined;
  const { sunriseJdUtc } = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, atm);
  const offsetDays = ghadiPalaToDays({
    ghadi: input.ghadi,
    pala: input.pala,
    vipala: input.vipala ?? 0,
  });
  const birthJdUtc = sunriseJdUtc + offsetDays;
  const chart = computeNavagrahaChart(birthJdUtc, profile, observer);
  const moonG = chart.grahas.find((g) => g.id === 'Moon')!;
  const dasha = computeVimshottariDasha(
    moonG.siderealLonDeg,
    ad,
    input.dashaYearMode ?? 'solar'
  );
  const moonShodashvarga = computeShodashvarga(moonG.siderealLonDeg);

  // Current transit Saturn for Sade Sati evaluation
  const nowJd = Date.now() / 86400000 + 2440587.5;
  const nowSat = computeAllGrahas(nowJd, profile).grahas.find((g) => g.id === 'Saturn')!;
  const sadeSatiNow = computeSadeSatiStatus(moonG.rashi.index, nowSat.rashi.index);

  return {
    input,
    ad,
    sunriseNpt: formatNptTime(sunriseJdUtc, true),
    birthTimeNpt: formatNptTime(birthJdUtc, true),
    birthJdUtc,
    chart,
    dasha,
    moonShodashvarga,
    sadeSatiNow,
  };
}


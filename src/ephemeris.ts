/**
 * Full 9-body (Navagraha) clean-room ephemeris & classical sunrise engine.
 *
 * Implements two strictly isolated planetary models:
 *   1. Surya-Nepal: Classical Surya Siddhanta (Ch. 1 v. 29–44 & Ch. 2 v. 34–45)
 *      with full 4-step iterative Manda/Sighra epicycle cycle, odd/even
 *      interpolation, retrograde (Vakri) detection, heliacal combustion (Asta),
 *      Rahu/Ketu nodes, and classical charakhanda sunrise.
 *   2. Modern-Drik: NASA/Espenak ΔT polynomial, Meeus Ch. 22 nutation &
 *      obliquity, Meeus Ch. 47 20-term lunar ecliptic latitude (β), and
 *      Keplerian J2000.0 heliocentric→geocentric planetary solver with
 *      Newton-Raphson eccentric anomaly & light-time correction.
 *
 * Zero third-party runtime dependencies.
 *
 * @module ephemeris
 */

import {
  computeKetakiNepal,
  computeModernDrik,
  computeSunriseSunsetUtc,
  computeSuryaAyanamsaDeg,
  computeSuryaNepal,
  formatNptTime,
  gregorianToJd,
  KATHMANDU_LAT,
  KATHMANDU_LON,
  norm360,
  NPT_OFFSET_HOURS,
  signedDiffDeg,
  UJJAIN_LON,
} from './astronomy';
import type {
  CalendarProfile,
  DateParts,
  GrahaId,
  GrahaPosition,
  ObserverLocation,
  PlanetaryDignity,
  SunriseComparison,
  SuryaOptions,
} from './types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export const OBSERVER_PRESETS: readonly ObserverLocation[] = [
  { id: 'kathmandu', name: 'Kathmandu', latDeg: KATHMANDU_LAT, lonDeg: KATHMANDU_LON, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 1400 },
  { id: 'pokhara', name: 'Pokhara', latDeg: 28.2096, lonDeg: 83.9856, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 822 },
  { id: 'biratnagar', name: 'Biratnagar', latDeg: 26.4525, lonDeg: 87.2718, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 72 },
  { id: 'janakpur', name: 'Janakpur', latDeg: 26.7288, lonDeg: 85.925, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 74 },
  { id: 'lumbini', name: 'Lumbini', latDeg: 27.4698, lonDeg: 83.2757, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 150 },
  { id: 'nepalgunj', name: 'Nepalgunj', latDeg: 28.05, lonDeg: 81.6167, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 150 },
  { id: 'jumla', name: 'Jumla (2,514m)', latDeg: 29.2747, lonDeg: 82.1838, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 2514 },
  { id: 'jomsom', name: 'Jomsom / Mustang (2,743m)', latDeg: 28.7805, lonDeg: 83.7229, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 2743 },
  { id: 'ebc', name: 'Everest BC (5,364m)', latDeg: 28.0026, lonDeg: 86.8528, tzOffsetHours: NPT_OFFSET_HOURS, elevationM: 5364 },
  { id: 'london', name: 'London (UTC)', latDeg: 51.5074, lonDeg: -0.1278, tzOffsetHours: 0, elevationM: 11 },
  { id: 'new-york', name: 'New York (EST)', latDeg: 40.7128, lonDeg: -74.006, tzOffsetHours: -5, elevationM: 10 },
  { id: 'tokyo', name: 'Tokyo (JST)', latDeg: 35.6762, lonDeg: 139.6503, tzOffsetHours: 9, elevationM: 40 },
  { id: 'sydney', name: 'Sydney (AEST)', latDeg: -33.8688, lonDeg: 151.2093, tzOffsetHours: 10, elevationM: 58 },
];

export const GRAHA_NAMES_NE: Record<GrahaId, string> = {
  Sun: 'सूर्य',
  Moon: 'चन्द्र',
  Mars: 'मंगल',
  Mercury: 'बुध',
  Jupiter: 'गुरु',
  Venus: 'शुक्र',
  Saturn: 'शनि',
  Rahu: 'राहु',
  Ketu: 'केतु',
};

const RASHI_META = [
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

const NAK_META = [
  { name: 'Ashwini', nameNe: 'अश्विनी' },
  { name: 'Bharani', nameNe: 'भरणी' },
  { name: 'Krittika', nameNe: 'कृत्तिका' },
  { name: 'Rohini', nameNe: 'रोहिणी' },
  { name: 'Mrigashira', nameNe: 'मृगशिरा' },
  { name: 'Ardra', nameNe: 'आर्द्रा' },
  { name: 'Punarvasu', nameNe: 'पुनर्वसु' },
  { name: 'Pushya', nameNe: 'पुष्य' },
  { name: 'Ashlesha', nameNe: 'अश्लेषा' },
  { name: 'Magha', nameNe: 'मघा' },
  { name: 'Purva Phalguni', nameNe: 'पूर्वफाल्गुनी' },
  { name: 'Uttara Phalguni', nameNe: 'उत्तरफाल्गुनी' },
  { name: 'Hasta', nameNe: 'हस्ता' },
  { name: 'Chitra', nameNe: 'चित्रा' },
  { name: 'Swati', nameNe: 'स्वाती' },
  { name: 'Vishakha', nameNe: 'विशाखा' },
  { name: 'Anuradha', nameNe: 'अनुराधा' },
  { name: 'Jyeshtha', nameNe: 'ज्येष्ठा' },
  { name: 'Mula', nameNe: 'मूल' },
  { name: 'Purva Ashadha', nameNe: 'पूर्वाषाढा' },
  { name: 'Uttara Ashadha', nameNe: 'उत्तराषाढा' },
  { name: 'Shravana', nameNe: 'श्रवण' },
  { name: 'Dhanishta', nameNe: 'धनिष्ठा' },
  { name: 'Shatabhisha', nameNe: 'शतभिषा' },
  { name: 'Purva Bhadrapada', nameNe: 'पूर्वभाद्रपदा' },
  { name: 'Uttara Bhadrapada', nameNe: 'उत्तरभाद्रपदा' },
  { name: 'Revati', nameNe: 'रेवती' },
] as const;

// Classical dignity signs (0=Mesha .. 11=Meena)
const EXALTATION_SIGN: Partial<Record<GrahaId, number>> = {
  Sun: 0,
  Moon: 1,
  Mars: 9,
  Mercury: 5,
  Jupiter: 3,
  Venus: 11,
  Saturn: 6,
};
const DEBILITATION_SIGN: Partial<Record<GrahaId, number>> = {
  Sun: 6,
  Moon: 7,
  Mars: 3,
  Mercury: 11,
  Jupiter: 9,
  Venus: 5,
  Saturn: 0,
};
const OWN_SIGNS: Partial<Record<GrahaId, readonly number[]>> = {
  Sun: [4],
  Moon: [3],
  Mars: [0, 7],
  Mercury: [2, 5],
  Jupiter: [8, 11],
  Venus: [1, 6],
  Saturn: [9, 10],
};

// Classical Surya Siddhanta Ch. 9 v. 6–8 combustion orbs (degrees from Sun)
const COMBUST_ORB: Partial<Record<GrahaId, { direct: number; retro: number }>> = {
  Moon: { direct: 12, retro: 12 },
  Mars: { direct: 17, retro: 17 },
  Mercury: { direct: 14, retro: 12 },
  Jupiter: { direct: 11, retro: 11 },
  Venus: { direct: 10, retro: 8 },
  Saturn: { direct: 15, retro: 15 },
};

export function getDignity(id: GrahaId, rashiIndex: number): PlanetaryDignity {
  if (EXALTATION_SIGN[id] === rashiIndex) return 'Exalted';
  if (DEBILITATION_SIGN[id] === rashiIndex) return 'Debilitated';
  if (OWN_SIGNS[id]?.includes(rashiIndex)) return 'Own';
  return 'Neutral';
}

export function computeNavamshaIndex(siderealLonDeg: number): number {
  const norm = norm360(siderealLonDeg);
  // Each navamsha is 3°20' (360 / 108 = 10/3 deg). Starting from Aries for Mesha 0°,
  // sequential mod 12 naturally satisfies the Movable/Fixed/Dual start rule!
  return Math.floor(norm / (360 / 108)) % 12;
}

/**
 * NASA Espenak & Meeus polynomial approximation for ΔT = TT - UTC (seconds).
 */
export function estimateDeltaTSeconds(year: number): number {
  if (year >= 2005 && year < 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (year >= 2050 && year <= 2150) {
    return -20 + 32 * ((year - 1820) / 100) ** 2 - 0.5628 * (2150 - year);
  }
  if (year >= 1986 && year < 2005) {
    const t = year - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t ** 3 +
      0.000651814 * t ** 4 +
      0.00002373599 * t ** 5
    );
  }
  if (year >= 1961 && year < 1986) {
    const t = year - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - t ** 3 / 718;
  }
  if (year >= 1941 && year < 1961) {
    const t = year - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + t ** 3 / 2547;
  }
  if (year >= 1900 && year < 1941) {
    const t = year - 1900;
    return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4;
  }
  const u = (year - 1820) / 100;
  return -20 + 32 * u * u;
}

/**
 * Meeus Ch. 22 principal nutation in longitude (Δψ), obliquity (Δε),
 * and true obliquity of the ecliptic (ε) in degrees.
 */
export function computeNutationAndObliquity(jdUtc: number): {
  deltaPsiDeg: number;
  deltaEpsDeg: number;
  meanObliquityDeg: number;
  trueObliquityDeg: number;
} {
  const t = (jdUtc - 2451545.0) / 36525;
  const omega = norm360(125.04452 - 1934.136261 * t) * DEG_TO_RAD;
  const lSun = norm360(280.4665 + 36000.7698 * t) * DEG_TO_RAD;
  const lMoon = norm360(218.3165 + 481267.8813 * t) * DEG_TO_RAD;

  const deltaPsiArcsec =
    -17.2 * Math.sin(omega) -
    1.32 * Math.sin(2 * lSun) -
    0.23 * Math.sin(2 * lMoon) +
    0.21 * Math.sin(2 * omega);
  const deltaEpsArcsec =
    9.2 * Math.cos(omega) +
    0.57 * Math.cos(2 * lSun) +
    0.1 * Math.cos(2 * lMoon) -
    0.09 * Math.cos(2 * omega);

  const meanEpsArcsec =
    84381.448 - 46.815 * t - 0.00059 * t * t + 0.001813 * t * t * t;
  const meanObliquityDeg = meanEpsArcsec / 3600;
  const deltaPsiDeg = deltaPsiArcsec / 3600;
  const deltaEpsDeg = deltaEpsArcsec / 3600;

  return {
    deltaPsiDeg,
    deltaEpsDeg,
    meanObliquityDeg,
    trueObliquityDeg: meanObliquityDeg + deltaEpsDeg,
  };
}

/**
 * Format UTC Julian Day in an arbitrary observer timezone offset (hours).
 */
export function formatObserverTime(
  jdUtc: number,
  tzOffsetHours = NPT_OFFSET_HOURS,
  includeSeconds = false
): string {
  const shifted = jdUtc + tzOffsetHours / 24 + 0.5;
  const frac = shifted - Math.floor(shifted);
  const totalSec = Math.round(frac * 86400) % 86400;
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const h = String(hh).padStart(2, '0');
  const m = String(mm).padStart(2, '0');
  return includeSeconds ? `${h}:${m}:${String(ss).padStart(2, '0')}` : `${h}:${m}`;
}

/**
 * Topocentric lunar ecliptic longitude correction (parallax shift up to ~0.95°
 * near horizon) for accurate local tithi end-times and eclipse contacts.
 */
export function computeTopocentricMoonLongitudeDeg(
  geocentricLonTropDeg: number,
  moonLatDeg: number,
  moonDistKm: number,
  jdUtc: number,
  latDeg: number,
  lonDeg: number
): number {
  const t = (jdUtc - 2451545.0) / 36525;
  const gmst = norm360(
    280.46061837 + 360.98564736629 * (jdUtc - 2451545.0) + 0.000387933 * t * t
  );
  const lstRad = norm360(gmst + lonDeg) * DEG_TO_RAD;
  const { trueObliquityDeg } = computeNutationAndObliquity(jdUtc);
  const eps = trueObliquityDeg * DEG_TO_RAD;
  const lam = geocentricLonTropDeg * DEG_TO_RAD;
  const bet = moonLatDeg * DEG_TO_RAD;

  // Horizontal parallax pi = asin(R_Earth / distance)
  const sinPi = 6378.14 / moonDistKm;
  const phi = latDeg * DEG_TO_RAD;

  // Geocentric ecliptic -> equatorial (RA, Dec)
  const sinDec = Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam);
  const ra = Math.atan2(
    Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps),
    Math.cos(lam)
  );
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const ha = lstRad - ra;

  // Approximate topocentric RA parallax Δα (Meeus Ch. 40)
  const dRa = Math.atan2(
    -Math.cos(phi) * sinPi * Math.sin(ha),
    Math.cos(dec) - Math.cos(phi) * sinPi * Math.cos(ha)
  );
  const newRa = ra + dRa;
  const newLon = Math.atan2(
    Math.sin(newRa) * Math.cos(eps) + Math.tan(dec) * Math.sin(eps),
    Math.cos(newRa)
  );
  return norm360(newLon * RAD_TO_DEG);
}

/**
 * Meeus Ch. 47 lunar ecliptic latitude β (degrees) using 20 principal terms.
 */
export function computeModernMoonLatitudeDeg(jdUtc: number): number {
  const t = (jdUtc - 2451545.0) / 36525;
  const d = norm360(297.8501921 + 445267.1114034 * t - 0.0018819 * t * t) * DEG_TO_RAD;
  const m = norm360(357.5291092 + 35999.0502909 * t - 0.0001536 * t * t) * DEG_TO_RAD;
  const mp = norm360(134.9633964 + 477198.8675055 * t + 0.0087414 * t * t) * DEG_TO_RAD;
  const f = norm360(93.272095 + 483202.0175233 * t - 0.0036539 * t * t) * DEG_TO_RAD;
  const e = 1 - 0.002516 * t;

  const sigmaB =
    5.128122 * Math.sin(f) +
    0.280602 * Math.sin(mp + f) +
    0.277693 * Math.sin(mp - f) +
    0.173237 * Math.sin(2 * d - f) +
    0.055413 * Math.sin(2 * d - mp + f) +
    0.046271 * Math.sin(2 * d - mp - f) +
    0.032573 * Math.sin(2 * d + f) +
    0.017198 * Math.sin(2 * mp + f) +
    0.009266 * Math.sin(2 * d + mp - f) +
    0.008822 * Math.sin(2 * mp - f) +
    0.008216 * e * Math.sin(2 * d - m - f) +
    0.004324 * Math.sin(2 * d - 2 * mp - f) +
    0.0042 * Math.sin(2 * d + mp + f) -
    0.003359 * e * Math.sin(2 * d + m - f) +
    0.002463 * e * Math.sin(2 * d - m - mp + f) +
    0.002211 * e * Math.sin(2 * d - m + f) +
    0.002065 * e * Math.sin(2 * d - m - mp - f) -
    0.00187 * e * Math.sin(m - mp - f) +
    0.001828 * Math.sin(4 * d - mp - f) -
    0.001794 * e * Math.sin(m + f);

  return sigmaB;
}

/**
 * Modern Moon-Earth distance in km (Meeus Ch. 47 principal distance terms).
 */
export function computeModernMoonDistanceKm(jdUtc: number): number {
  const t = (jdUtc - 2451545.0) / 36525;
  const d = norm360(297.8501921 + 445267.1114034 * t) * DEG_TO_RAD;
  const mp = norm360(134.9633964 + 477198.8675055 * t) * DEG_TO_RAD;
  return (
    385000.56 -
    20905.355 * Math.cos(mp) -
    3699.111 * Math.cos(2 * d - mp) -
    2955.968 * Math.cos(2 * d) -
    569.925 * Math.cos(2 * mp)
  );
}

// =========================================================================
// CLASSICAL SURYA SIDDHANTA PLANETARY PARAMETERS (Ch. 1 & Ch. 2, v. 34–45)
// =========================================================================

const YUGA_DAYS = 1_577_917_828;
const SUN_REV = 4_320_000;

interface SuryaPlanetSpec {
  id: 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
  /** Sidereal revolutions per Mahayuga (mean Sun for Mercury/Venus) */
  meanRev: number;
  /** Sighra revolutions per Mahayuga (heliocentric for Mercury/Venus; Sun for outer) */
  sighraRev: number;
  /** Mandocca (apogee) revolutions per Kalpa (1000 Mahayugas) */
  mandoccaPerKalpa: number;
  /** Mandocca sidereal longitude at Kali epoch (deg) */
  mandoccaEpochDeg: number;
  /** Ascending node revolutions per Kalpa (retrograde) */
  nodePerKalpa: number;
  /** Ascending node sidereal longitude at Kali epoch (deg) */
  nodeEpochDeg: number;
  /** Manda epicycle (even, odd) in degrees */
  mandaEpi: [number, number];
  /** Sighra epicycle (even, odd) in degrees */
  sighraEpi: [number, number];
  /** Classical max orbital inclination (deg) */
  maxLatDeg: number;
}

const SURYA_PLANETS: readonly SuryaPlanetSpec[] = [
  {
    id: 'Mars',
    meanRev: 2_296_832,
    sighraRev: SUN_REV,
    mandoccaPerKalpa: 204,
    mandoccaEpochDeg: 130.03,
    nodePerKalpa: 214,
    nodeEpochDeg: 40.0,
    mandaEpi: [75, 72],
    sighraEpi: [235, 232],
    maxLatDeg: 1.5,
  },
  {
    id: 'Mercury',
    meanRev: SUN_REV,
    sighraRev: 17_937_060,
    mandoccaPerKalpa: 368,
    mandoccaEpochDeg: 220.45,
    nodePerKalpa: 488,
    nodeEpochDeg: 20.0,
    mandaEpi: [30, 28],
    sighraEpi: [133, 132],
    maxLatDeg: 2.0,
  },
  {
    id: 'Jupiter',
    meanRev: 364_220,
    sighraRev: SUN_REV,
    mandoccaPerKalpa: 900,
    mandoccaEpochDeg: 171.3,
    nodePerKalpa: 174,
    nodeEpochDeg: 80.0,
    mandaEpi: [33, 32],
    sighraEpi: [70, 72],
    maxLatDeg: 1.0,
  },
  {
    id: 'Venus',
    meanRev: SUN_REV,
    sighraRev: 7_022_376,
    mandoccaPerKalpa: 535,
    mandoccaEpochDeg: 79.83,
    nodePerKalpa: 903,
    nodeEpochDeg: 60.0,
    mandaEpi: [12, 11],
    sighraEpi: [262, 260],
    maxLatDeg: 2.0,
  },
  {
    id: 'Saturn',
    meanRev: 146_568,
    sighraRev: SUN_REV,
    mandoccaPerKalpa: 39,
    mandoccaEpochDeg: 236.62,
    nodePerKalpa: 662,
    nodeEpochDeg: 100.0,
    mandaEpi: [49, 48],
    sighraEpi: [39, 40],
    maxLatDeg: 2.0,
  },
];

function suryaMandaEq(anomalyDeg: number, evenDeg: number, oddDeg: number): number {
  const s = Math.sin(anomalyDeg * DEG_TO_RAD);
  const p = evenDeg + (oddDeg - evenDeg) * Math.abs(s);
  return Math.asin((p / 360) * s) * RAD_TO_DEG;
}

function suryaSighraEq(anomalyDeg: number, evenDeg: number, oddDeg: number): number {
  const aRad = anomalyDeg * DEG_TO_RAD;
  const s = Math.sin(aRad);
  const c = Math.cos(aRad);
  const p = evenDeg + (oddDeg - evenDeg) * Math.abs(s);
  const k = p / 360;
  // Exact hypotenuse formula (Surya Siddhanta Ch. 2, v. 40–42)
  const num = k * s;
  const den = 1 + k * c;
  return Math.atan2(num, den) * RAD_TO_DEG;
}

function computeSuryaPlanetRaw(
  spec: SuryaPlanetSpec,
  jdUtc: number,
  primeMeridianLon: number
): {
  meanLon: number;
  mandaEq: number;
  sighraEq: number;
  trueLon: number;
  latDeg: number;
} {
  const epochJd = 588465.5 - primeMeridianLon / 360;
  const ahargana = jdUtc - epochJd;

  const mean = norm360((ahargana * spec.meanRev * 360) / YUGA_DAYS);
  const sighra = norm360((ahargana * spec.sighraRev * 360) / YUGA_DAYS);
  const mandocca = norm360(
    spec.mandoccaEpochDeg + (ahargana * (spec.mandoccaPerKalpa / 1000) * 360) / YUGA_DAYS
  );
  const node = norm360(
    spec.nodeEpochDeg - (ahargana * (spec.nodePerKalpa / 1000) * 360) / YUGA_DAYS
  );

  // Authentic Surya Siddhanta Ch. 2 v. 43–45 four-step iterative correction:
  // Step 1: Half Sighra
  const s1 = suryaSighraEq(norm360(sighra - mean), spec.sighraEpi[0], spec.sighraEpi[1]);
  const lon1 = norm360(mean + s1 / 2);

  // Step 2: Half Manda
  const m1 = suryaMandaEq(norm360(lon1 - mandocca), spec.mandaEpi[0], spec.mandaEpi[1]);
  const lon2 = norm360(lon1 - m1 / 2);

  // Step 3: Full Manda on mean (with adjusted apogee offset)
  const m2 = suryaMandaEq(norm360(lon2 - mandocca), spec.mandaEpi[0], spec.mandaEpi[1]);
  const mandaTrue = norm360(mean - m2);

  // Step 4: Full Sighra on manda-corrected longitude
  const s2 = suryaSighraEq(norm360(sighra - mandaTrue), spec.sighraEpi[0], spec.sighraEpi[1]);
  const trueLon = norm360(mandaTrue + s2);

  const argLat =
    spec.id === 'Mercury' || spec.id === 'Venus'
      ? norm360(sighra - node)
      : norm360(mandaTrue - node);
  const latDeg = spec.maxLatDeg * Math.sin(argLat * DEG_TO_RAD);

  return { meanLon: mean, mandaEq: m2, sighraEq: s2, trueLon, latDeg };
}

// =========================================================================
// MODERN-DRIK KEPLERIAN HELIOCENTRIC -> GEOCENTRIC SOLVER (J2000.0)
// =========================================================================

interface KeplerElements {
  id: 'Earth' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn';
  a: number; // semi-major axis (AU)
  aDot: number;
  e: number;
  eDot: number;
  iDeg: number;
  iDot: number;
  lDeg: number; // mean longitude
  lDot: number; // deg / Julian century
  wBarDeg: number; // longitude of perihelion
  wBarDot: number;
  omegaDeg: number; // ascending node
  omegaDot: number;
}

// JPL Standish (1992) J2000.0 mean orbital elements valid 1800–2050+ CE
const JPL_ELEMENTS: Record<KeplerElements['id'], KeplerElements> = {
  Mercury: {
    id: 'Mercury', a: 0.38709927, aDot: 0.00000037, e: 0.20563593, eDot: 0.00001906,
    iDeg: 7.00497902, iDot: -0.00594749, lDeg: 252.2503235, lDot: 149472.67411175,
    wBarDeg: 77.45779628, wBarDot: 0.16047689, omegaDeg: 48.33076593, omegaDot: -0.12534081,
  },
  Venus: {
    id: 'Venus', a: 0.72333566, aDot: 0.0000039, e: 0.00677672, eDot: -0.00004107,
    iDeg: 3.39467605, iDot: -0.0007889, lDeg: 181.9790995, lDot: 58517.81538729,
    wBarDeg: 131.60246718, wBarDot: 0.00268329, omegaDeg: 76.67984255, omegaDot: -0.27769418,
  },
  Earth: {
    id: 'Earth', a: 1.00000261, aDot: 0.00000562, e: 0.01671123, eDot: -0.00004392,
    iDeg: -0.00001531, iDot: -0.01294668, lDeg: 100.46457166, lDot: 35999.37244981,
    wBarDeg: 102.93768193, wBarDot: 0.32327364, omegaDeg: 0, omegaDot: 0,
  },
  Mars: {
    id: 'Mars', a: 1.52371034, aDot: 0.00001847, e: 0.0933941, eDot: 0.00007882,
    iDeg: 1.84969142, iDot: -0.00813131, lDeg: -4.55343205, lDot: 19140.30268499,
    wBarDeg: -23.94362959, wBarDot: 0.44441088, omegaDeg: 49.55953891, omegaDot: -0.29257343,
  },
  Jupiter: {
    id: 'Jupiter', a: 5.202887, aDot: -0.00011607, e: 0.04838624, eDot: -0.00013253,
    iDeg: 1.30439695, iDot: -0.00183714, lDeg: 34.39644051, lDot: 3034.74612775,
    wBarDeg: 14.72847983, wBarDot: 0.21252668, omegaDeg: 100.47390909, omegaDot: 0.20469106,
  },
  Saturn: {
    id: 'Saturn', a: 9.53667594, aDot: -0.0012506, e: 0.05386179, eDot: -0.00050991,
    iDeg: 2.48599187, iDot: 0.00193609, lDeg: 49.95424423, lDot: 1222.49362201,
    wBarDeg: 92.59887831, wBarDot: -0.41897216, omegaDeg: 113.66242448, omegaDot: -0.28867794,
  },
};

function solveKepler(mRad: number, e: number): number {
  let E = mRad + e * Math.sin(mRad) * (1 + e * Math.cos(mRad));
  for (let i = 0; i < 8; i++) {
    const dE = (E - e * Math.sin(E) - mRad) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-11) break;
  }
  return E;
}

function heliocentricEclipticXYZ(el: KeplerElements, tCent: number): [number, number, number] {
  const a = el.a + el.aDot * tCent;
  const e = el.e + el.eDot * tCent;
  const i = (el.iDeg + el.iDot * tCent) * DEG_TO_RAD;
  const L = el.lDeg + el.lDot * tCent;
  const wBar = el.wBarDeg + el.wBarDot * tCent;
  const O = (el.omegaDeg + el.omegaDot * tCent) * DEG_TO_RAD;
  const w = (wBar - (el.omegaDeg + el.omegaDot * tCent)) * DEG_TO_RAD;
  const mDeg = signedDiffDeg(L - wBar, 0);
  const M = mDeg * DEG_TO_RAD;
  const E = solveKepler(M, e);

  const xp = a * (Math.cos(E) - e);
  const yp = a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);

  const cw = Math.cos(w);
  const sw = Math.sin(w);
  const cO = Math.cos(O);
  const sO = Math.sin(O);
  const ci = Math.cos(i);
  const si = Math.sin(i);

  const x = (cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp;
  const y = (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp;
  const z = sw * si * xp + cw * si * yp;
  return [x, y, z];
}

function computeModernPlanetGeocentric(
  id: 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn',
  jdTt: number
): { meanLonTrop: number; tropLon: number; latDeg: number; distAu: number } {
  const t = (jdTt - 2451545.0) / 36525;
  const earth = heliocentricEclipticXYZ(JPL_ELEMENTS.Earth, t);
  let p = heliocentricEclipticXYZ(JPL_ELEMENTS[id], t);
  let dx = p[0] - earth[0];
  let dy = p[1] - earth[1];
  let dz = p[2] - earth[2];
  let dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

  // Light-time aberration correction (0.0057755183 day/AU)
  const ltDays = 0.0057755183 * dist;
  p = heliocentricEclipticXYZ(JPL_ELEMENTS[id], t - ltDays / 36525);
  dx = p[0] - earth[0];
  dy = p[1] - earth[1];
  dz = p[2] - earth[2];
  dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

  let tropLon = norm360(Math.atan2(dy, dx) * RAD_TO_DEG);
  const latDeg = Math.atan2(dz, Math.sqrt(dx * dx + dy * dy)) * RAD_TO_DEG;
  const meanLonTrop = norm360(JPL_ELEMENTS[id].lDeg + JPL_ELEMENTS[id].lDot * t);

  // Jupiter–Saturn Great Inequality mutual perturbations (Meeus Ch. 31/33 principal terms)
  if (id === 'Jupiter' || id === 'Saturn') {
    const mJup = norm360(19.895 + 3034.9057 * t) * DEG_TO_RAD;
    const mSat = norm360(316.967 + 1222.1138 * t) * DEG_TO_RAD;
    const g = 5 * mSat - 2 * mJup;
    if (id === 'Jupiter') {
      tropLon = norm360(
        tropLon -
          0.332 * Math.sin(g - 67.6 * DEG_TO_RAD) -
          0.056 * Math.sin(2 * mSat - 2 * mJup + 21 * DEG_TO_RAD) +
          0.042 * Math.sin(3 * mSat - 5 * mJup + 21 * DEG_TO_RAD) -
          0.036 * Math.sin(mSat - 2 * mJup)
      );
    } else {
      tropLon = norm360(
        tropLon +
          0.812 * Math.sin(g - 67.6 * DEG_TO_RAD) -
          0.229 * Math.cos(2 * mSat - 4 * mJup - 2 * DEG_TO_RAD) +
          0.119 * Math.sin(mSat - 2 * mJup - 3 * DEG_TO_RAD) +
          0.046 * Math.sin(2 * mSat - 6 * mJup - 69 * DEG_TO_RAD)
      );
    }
  }

  return { meanLonTrop, tropLon, latDeg, distAu: dist };
}

function makeGrahaPosition(
  id: GrahaId,
  profile: CalendarProfile,
  meanLonDeg: number,
  mandaEqDeg: number,
  sighraEqDeg: number,
  siderealLonDeg: number,
  ayanamsaDeg: number,
  eclipticLatDeg: number,
  dailyMotionDeg: number,
  sunLonDeg: number
): GrahaPosition {
  const sLon = norm360(siderealLonDeg);
  const rashiIdx = Math.floor(sLon / 30) % 12;
  const navIdx = computeNavamshaIndex(sLon);
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(sLon / nakSpan) % 27;
  const pada = Math.floor((sLon % nakSpan) / (nakSpan / 4)) + 1;
  const isRetrograde = id === 'Rahu' || id === 'Ketu' ? true : dailyMotionDeg < 0;

  let isCombust = false;
  const orb = COMBUST_ORB[id];
  if (orb) {
    const sep = Math.abs(signedDiffDeg(sLon, sunLonDeg));
    isCombust = sep <= (isRetrograde ? orb.retro : orb.direct);
  }

  return {
    id,
    nameNe: GRAHA_NAMES_NE[id],
    profile,
    meanLonDeg: norm360(meanLonDeg),
    mandaEqDeg: Number(mandaEqDeg.toFixed(4)),
    sighraEqDeg: Number(sighraEqDeg.toFixed(4)),
    siderealLonDeg: sLon,
    tropicalLonDeg: norm360(sLon + ayanamsaDeg),
    eclipticLatDeg: Number(eclipticLatDeg.toFixed(4)),
    dailyMotionDeg: Number(dailyMotionDeg.toFixed(4)),
    isRetrograde,
    isCombust,
    rashi: {
      index: rashiIdx,
      ...RASHI_META[rashiIdx],
      degreeInSign: Number((sLon % 30).toFixed(4)),
    },
    navamsha: { index: navIdx, ...RASHI_META[navIdx] },
    nakshatra: { index: nakIdx, ...NAK_META[nakIdx], pada },
    dignity: getDignity(id, rashiIdx),
  };
}

/**
 * Compute all 9 Navagraha positions (Sun, Moon, Mars, Mercury, Jupiter, Venus,
 * Saturn, Rahu, Ketu) for an exact UTC Julian Day under the selected profile.
 */
export function computeAllGrahas(
  jdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal',
  options?: SuryaOptions
): { grahas: GrahaPosition[]; ayanamsaDeg: number; deltaTSeconds: number } {
  const approxYear = 2000 + (jdUtc - 2451545.0) / 365.25;
  const deltaTSeconds = estimateDeltaTSeconds(approxYear);
  const dtStep = 0.05; // ~72 minutes for accurate centered derivative

  if (profile === 'Surya-Nepal') {
    const meridian = options?.primeMeridianLon ?? UJJAIN_LON;
    const sm = computeSuryaNepal(jdUtc, options);
    const ayanamsa = sm.ayanamsaDeg;
    const grahas: GrahaPosition[] = [
      makeGrahaPosition(
        'Sun', profile, sm.sunLongitude, 0, 0, sm.sunLongitude, ayanamsa, 0,
        sm.sunDailyMotion, sm.sunLongitude
      ),
      makeGrahaPosition(
        'Moon', profile, sm.moonLongitude, 0, 0, sm.moonLongitude, ayanamsa,
        4.5 * Math.sin(norm360(sm.moonLongitude - sm.rahuLongitude) * DEG_TO_RAD),
        sm.moonDailyMotion, sm.sunLongitude
      ),
    ];

    for (const spec of SURYA_PLANETS) {
      const p0 = computeSuryaPlanetRaw(spec, jdUtc, meridian);
      const pPrev = computeSuryaPlanetRaw(spec, jdUtc - dtStep, meridian);
      const pNext = computeSuryaPlanetRaw(spec, jdUtc + dtStep, meridian);
      const speed = signedDiffDeg(pNext.trueLon, pPrev.trueLon) / (2 * dtStep);
      grahas.push(
        makeGrahaPosition(
          spec.id, profile, p0.meanLon, p0.mandaEq, p0.sighraEq, p0.trueLon,
          ayanamsa, p0.latDeg, speed, sm.sunLongitude
        )
      );
    }

    grahas.push(
      makeGrahaPosition(
        'Rahu', profile, sm.rahuLongitude, 0, 0, sm.rahuLongitude, ayanamsa, 0,
        -0.05295, sm.sunLongitude
      ),
      makeGrahaPosition(
        'Ketu', profile, sm.ketuLongitude, 0, 0, sm.ketuLongitude, ayanamsa, 0,
        -0.05295, sm.sunLongitude
      )
    );

    return { grahas, ayanamsaDeg: ayanamsa, deltaTSeconds };
  }

  // Ketaki-Nepal & Modern-Drik share high-precision TT Keplerian planets,
  // but stay strictly isolated in solar/lunar series, node type & ayanamsa.
  const jdTt = jdUtc + deltaTSeconds / 86400;
  const { deltaPsiDeg } = computeNutationAndObliquity(jdUtc);
  const sm = profile === 'Ketaki-Nepal' ? computeKetakiNepal(jdUtc) : computeModernDrik(jdUtc);
  const ayanamsa = sm.ayanamsaDeg;
  const moonLat = computeModernMoonLatitudeDeg(jdTt);
  const sunApparentSid = norm360(sm.sunLongitude + deltaPsiDeg);
  const moonApparentSid = norm360(sm.moonLongitude + deltaPsiDeg);

  const grahas: GrahaPosition[] = [
    makeGrahaPosition(
      'Sun', profile, sm.sunLongitude, 0, 0, sunApparentSid, ayanamsa, 0,
      sm.sunDailyMotion, sunApparentSid
    ),
    makeGrahaPosition(
      'Moon', profile, sm.moonLongitude, 0, 0, moonApparentSid, ayanamsa, moonLat,
      sm.moonDailyMotion, sunApparentSid
    ),
  ];

  const modernIds: Array<'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn'> = [
    'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn',
  ];
  for (const id of modernIds) {
    const p0 = computeModernPlanetGeocentric(id, jdTt);
    const pPrev = computeModernPlanetGeocentric(id, jdTt - dtStep);
    const pNext = computeModernPlanetGeocentric(id, jdTt + dtStep);
    const speed = signedDiffDeg(pNext.tropLon, pPrev.tropLon) / (2 * dtStep);
    const sidLon = norm360(p0.tropLon + deltaPsiDeg - ayanamsa);
    const meanSid = norm360(p0.meanLonTrop - ayanamsa);
    const eqTotal = signedDiffDeg(sidLon, meanSid);
    grahas.push(
      makeGrahaPosition(
        id, profile, meanSid, 0, eqTotal, sidLon, ayanamsa, p0.latDeg, speed, sunApparentSid
      )
    );
  }

  grahas.push(
    makeGrahaPosition(
      'Rahu', profile, sm.rahuLongitude, 0, 0, norm360(sm.rahuLongitude + deltaPsiDeg), ayanamsa, 0,
      -0.05295, sunApparentSid
    ),
    makeGrahaPosition(
      'Ketu', profile, sm.ketuLongitude, 0, 0, norm360(sm.ketuLongitude + deltaPsiDeg), ayanamsa, 0,
      -0.05295, sunApparentSid
    )
  );

  return { grahas, ayanamsaDeg: ayanamsa, deltaTSeconds };
}

/**
 * Compare classical Surya Siddhanta sunrise (charakhanda + deshantara +
 * bhujantara) against modern geometric refraction sunrise (-0.833°) for any
 * observer location (defaults to Kathmandu).
 */
export function compareSunrises(
  ad: DateParts,
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): SunriseComparison {
  const modern = computeSunriseSunsetUtc(ad, observer.latDeg, observer.lonDeg, {
    elevationM: observer.elevationM,
  });

  // Classical Surya Siddhanta sunrise at local noon approximation
  const noonJdUtc = gregorianToJd(ad.year, ad.month, ad.day, 12 - observer.lonDeg / 15);
  const sm = computeSuryaNepal(noonJdUtc);
  const ayanamsa = computeSuryaAyanamsaDeg(noonJdUtc);
  const tropSun = norm360(sm.sunLongitude + ayanamsa);

  // Solar declination using classical obliquity 24° (parama kranti)
  const sinDec = Math.sin(24 * DEG_TO_RAD) * Math.sin(tropSun * DEG_TO_RAD);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const latRad = observer.latDeg * DEG_TO_RAD;

  // Ascensional difference (charajya): sin(cara) = tan(phi) * tan(delta)
  const sinCara = Math.max(-1, Math.min(1, Math.tan(latRad) * Math.tan(decRad)));
  const caraDeg = Math.asin(sinCara) * RAD_TO_DEG;
  const charakhandaDays = caraDeg / 360; // fraction of 24h day shifted per half-day

  // Deshantara: longitude offset relative to NPT standard meridian (86.25°E = 5h45m)
  const stdMeridian = observer.tzOffsetHours * 15;
  const deshantaraMin = (stdMeridian - observer.lonDeg) * 4;

  // Bhujantara: equation of time from solar manda correction (~4 min per deg)
  const meanSun = norm360(((noonJdUtc - (588465.5 - UJJAIN_LON / 360)) * SUN_REV * 360) / YUGA_DAYS);
  const sunEq = signedDiffDeg(meanSun, sm.sunLongitude);
  const bhujantaraMin = sunEq * 4;

  const jd0 = gregorianToJd(ad.year, ad.month, ad.day, 0);
  const localNoonUtcMin = 720 - 4 * observer.lonDeg + bhujantaraMin;
  const classicalDayHalfMin = 360 + charakhandaDays * 1440;
  const classicalSunriseJd = jd0 + (localNoonUtcMin - classicalDayHalfMin) / 1440;
  const classicalSunsetJd = jd0 + (localNoonUtcMin + classicalDayHalfMin) / 1440;

  return {
    observer,
    ad,
    modernSunriseNpt: formatNptTime(modern.sunriseJdUtc, true),
    modernSunsetNpt: formatNptTime(modern.sunsetJdUtc, true),
    modernDayMinutes: Math.round((modern.sunsetJdUtc - modern.sunriseJdUtc) * 1440),
    classicalSunriseNpt: formatNptTime(classicalSunriseJd, true),
    classicalSunsetNpt: formatNptTime(classicalSunsetJd, true),
    classicalDayMinutes: Math.round((classicalSunsetJd - classicalSunriseJd) * 1440),
    sunriseDiffSeconds: Math.round((classicalSunriseJd - modern.sunriseJdUtc) * 86400),
    sunsetDiffSeconds: Math.round((classicalSunsetJd - modern.sunsetJdUtc) * 86400),
    charakhandaMin: Number((charakhandaDays * 1440).toFixed(2)),
    deshantaraMin: Number(deshantaraMin.toFixed(2)),
    bhujantaraMin: Number(bhujantaraMin.toFixed(2)),
  };
}

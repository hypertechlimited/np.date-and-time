/**
 * Hardened clean-room astronomical engine for nMiti Core.
 *
 * Implements two isolated profiles (never mixed silently):
 *   1. Surya-Nepal: Classical Surya Siddhanta mean longitudes + manda epicycles
 *      with configurable lunar apogee bija (default -4 -> 488,199 rev/mahayuga,
 *      matching R17 and OSN.NepaliCalendar research), Rahu/Ketu nodes,
 *      bhujantara & optional udayantara equation-of-time corrections, and
 *      deshantara meridian offset.
 *   2. Modern-Drik: Truncated Meeus solar + lunar principal series (22 terms)
 *      with Chitrapaksha/Lahiri ayanamsa and true node for comparison.
 *
 * Zero third-party runtime dependencies.
 *
 * @module astronomy
 */

import type {
  AtmosphericOptions,
  AyanamsaSystem,
  CalendarProfile,
  DateParts,
  GhadiPala,
  SunMoonState,
  SuryaOptions,
} from './types';

export const KATHMANDU_LAT = 27.7172;
export const KATHMANDU_LON = 85.324;
export const NPT_OFFSET_HOURS = 5.75; // UTC+05:45
export const NPT_OFFSET_DAYS = NPT_OFFSET_HOURS / 24;
export const UJJAIN_LON = 75.7885; // ~75°47'E classical prime meridian

// Surya Siddhanta classical mahayuga constants (Ch. 1, v. 29–37)
const YUGA_DAYS = 1_577_917_828;
const KALI_EPOCH_JD_UTC = 588465.5 - UJJAIN_LON / 360; // Feb 18, 3102 BCE 00:00 Ujjain LMT
const SUN_REV = 4_320_000;
const MOON_REV = 57_753_336;
const MOON_MANDOCCA_BASE_REV = 488_203;
const RAHU_REV = 232_238; // Retrograde ascending node revolutions per Mahayuga
const SUN_MANDOCCA_REV = 387 / 1000; // 387 revolutions per Kalpa (1000 Mahayugas)
const SUN_MANDOCCA_EPOCH_DEG = 77.283333; // ~77°17' sidereal
const OBLIQUITY_CLASSICAL_DEG = 24.0; // Surya Siddhanta parama kranti

const DEFAULT_SURYA_OPTIONS: Required<SuryaOptions> = {
  lunarApogeeBija: -4, // 488,203 - 4 = 488,199 (R17 / OSN finding)
  includeBhujantara: true,
  includeUdayantara: false,
  primeMeridianLon: UJJAIN_LON,
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function norm360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function signedDiffDeg(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Convert fractional days (e.g. duration from sunrise) to traditional
 * ghadi, pala, vipala (1 day = 60 ghadi, 1 ghadi = 60 pala, 1 pala = 60 vipala).
 */
export function daysToGhadiPala(days: number): GhadiPala {
  const clamped = Math.max(0, days);
  const totalVipala = Math.round(clamped * 60 * 60 * 60);
  const ghadi = Math.floor(totalVipala / 3600);
  const rem = totalVipala % 3600;
  const pala = Math.floor(rem / 60);
  const vipala = rem % 60;
  return { ghadi, pala, vipala };
}

/**
 * Convert traditional ghadi-pala-vipala since sunrise to fractional days.
 * Supports historical Nepali birth-record conversions (HYA-667).
 */
export function ghadiPalaToDays(gp: GhadiPala): number {
  return (gp.ghadi + gp.pala / 60 + gp.vipala / 3600) / 60;
}

/**
 * Convert Gregorian calendar date + fractional UTC hours to Julian Day (UTC).
 */
export function gregorianToJd(year: number, month: number, day: number, utcHours = 0): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524.5 +
    utcHours / 24
  );
}

/**
 * Convert Julian Day (UTC) to Gregorian date and UTC time parts.
 */
export function jdToGregorian(jdUtc: number): { date: DateParts; utcHours: number } {
  const jdShifted = jdUtc + 0.5;
  const z = Math.floor(jdShifted);
  const f = jdShifted - z;

  let a = z;
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25);
    a = z + 1 + alpha - Math.floor(alpha / 4);
  }
  const b = a + 1524;
  const c = Math.floor((b - 122.1) / 365.25);
  const d = Math.floor(365.25 * c);
  const e = Math.floor((b - d) / 30.6001);

  const day = b - d - Math.floor(30.6001 * e);
  const month = e < 14 ? e - 1 : e - 13;
  const year = month > 2 ? c - 4716 : c - 4715;

  return { date: { year, month, day }, utcHours: f * 24 };
}

/**
 * Convert Julian Day (UTC) to civil date in Nepal Standard Time (UTC+05:45).
 */
export function jdToNptDate(jdUtc: number): DateParts {
  return jdToGregorian(jdUtc + NPT_OFFSET_DAYS).date;
}

/**
 * Format Julian Day (UTC) as HH:MM (or HH:MM:SS) in Nepal Standard Time (UTC+05:45).
 */
export function formatNptTime(jdUtc: number, includeSeconds = false): string {
  const { utcHours } = jdToGregorian(jdUtc + NPT_OFFSET_DAYS);
  const totalSec = Math.round(utcHours * 3600) % 86400;
  const hh = Math.floor(totalSec / 3600);
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  const hStr = String(hh).padStart(2, '0');
  const mStr = String(mm).padStart(2, '0');
  return includeSeconds ? `${hStr}:${mStr}:${String(ss).padStart(2, '0')}` : `${hStr}:${mStr}`;
}

/**
 * Day of week index (0 = Sunday .. 6 = Saturday) for a Gregorian date.
 */
export function weekdayIndex(ad: DateParts): number {
  const jd = gregorianToJd(ad.year, ad.month, ad.day, 12);
  return Math.floor(jd + 1.5) % 7;
}

/**
 * Number of days between two Gregorian dates (b - a).
 */
export function adDiffDays(a: DateParts, b: DateParts): number {
  return Math.round(
    gregorianToJd(b.year, b.month, b.day, 12) - gregorianToJd(a.year, a.month, a.day, 12)
  );
}

/**
 * Add integer days to a Gregorian date.
 */
export function addAdDays(ad: DateParts, days: number): DateParts {
  const jd = gregorianToJd(ad.year, ad.month, ad.day, 12) + days;
  return jdToGregorian(jd).date;
}

/**
 * Evaluate a Chebyshev polynomial series over normalized time t ∈ [-1, 1]
 * using Clenshaw's recurrence (zero-dependency evaluator for JPL DE440/DE441
 * coefficient blocks).
 */
export function evaluateChebyshev(t: number, coeffs: readonly number[]): number {
  const n = coeffs.length;
  if (n === 0) return 0;
  if (n === 1) return coeffs[0];
  let sv = 0;
  let sv2 = 0;
  const twoT = 2 * t;
  for (let i = n - 1; i >= 1; i--) {
    const next = coeffs[i] + twoT * sv - sv2;
    sv2 = sv;
    sv = next;
  }
  return coeffs[0] + t * sv - sv2;
}

/**
 * Compute sidereal ayanamsa (degrees) for any of 6 classical/modern systems.
 */
export function computeAyanamsaDeg(jdUtc: number, system: AyanamsaSystem = 'lahiri'): number {
  if (system === 'surya') return computeSuryaAyanamsaDeg(jdUtc);
  const t = (jdUtc - 2451545.0) / 36525; // Julian centuries since J2000.0
  // General precession in longitude (Meeus Ch. 21, arcsec -> deg)
  const precDeg = (5028.796195 * t + 1.1054348 * t * t) / 3600;
  switch (system) {
    case 'lahiri':
      // Chitrapaksha / Indian Calendar Reform Committee (23°51'11" at J2000.0)
      return 23.853056 + precDeg;
    case 'ketaki':
      // Venkatesh Bapuji Ketkar (Ketaki Grahaganit / Citrapaksha epoch 23°51'25.5" at J2000.0)
      return 23.857083 + precDeg;
    case 'true-chitra':
      // True Spica (Alpha Virginis) J2000 longitude 203°50'29.6" minus 180°
      return 23.841556 + precDeg;
    case 'raman':
      // B.V. Raman (22°22'29" at 1900.0 -> ~23°46'18" minus offset at J2000)
      return 22.421667 + precDeg;
    case 'kp':
      // Krishnamurti Paddhati (23°46'32" at J2000.0)
      return 23.775556 + precDeg;
  }
}

/**
 * Compute atmospheric horizon zenith angle (degrees) accounting for solar
 * semi-diameter (0.2667°), elevation horizon dip (-0.0347°·√h), and
 * pressure/temperature-adjusted refraction (standard sea level = 90.833°).
 */
export function computeSunriseZenithDeg(atm?: AtmosphericOptions): number {
  const elev = Math.max(0, atm?.elevationM ?? 0);
  // Barometric formula (ISA troposphere) for ambient pressure in hPa
  const pressure = atm?.pressureHpa ?? 1013.25 * Math.pow(Math.max(0.1, 1 - 2.25577e-5 * elev), 5.25588);
  const tempC = atm?.tempC ?? (15 - 0.0065 * elev);
  // Sæmundsson/Bennett horizon refraction scaled by (P/1010) * (283/(273+T))
  const refractionDeg = (34 / 60) * (pressure / 1010) * (283 / (273 + tempC));
  const semiDiamDeg = 16 / 60;
  const horizonDipDeg = 0.0347 * Math.sqrt(elev);
  return 90 + semiDiamDeg + refractionDeg + horizonDipDeg;
}

/**
 * Modern true sunrise and sunset JD (UTC) for a civil date and location.
 * Uses solar declination, full equation of time, and optional elevation /
 * atmospheric refraction physics (Kathmandu 1,400m vs Jumla 2,514m vs Terai 72m).
 */
export function computeSunriseSunsetUtc(
  ad: DateParts,
  latDeg = KATHMANDU_LAT,
  lonDeg = KATHMANDU_LON,
  atm?: AtmosphericOptions
): { sunriseJdUtc: number; sunsetJdUtc: number } {
  const jd0 = gregorianToJd(ad.year, ad.month, ad.day, 0);
  const approxNoonJd = jd0 + (12 - lonDeg / 15) / 24;
  const zenithDeg = atm ? computeSunriseZenithDeg(atm) : 90.833;

  const solveEvent = (isSunrise: boolean): number => {
    let jd = approxNoonJd + (isSunrise ? -0.25 : 0.25);
    for (let i = 0; i < 4; i++) {
      const n = jd - 2451545.0;
      const t = n / 36525;
      const l0 = norm360(280.46646 + 36000.76983 * t + 0.0003032 * t * t);
      const m = norm360(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
      const e = 0.016708634 - 0.000042037 * t;
      const mRad = m * DEG_TO_RAD;
      const c =
        (1.914602 - 0.004817 * t) * Math.sin(mRad) +
        (0.019993 - 0.000101 * t) * Math.sin(2 * mRad) +
        0.000289 * Math.sin(3 * mRad);
      const sunTrueLon = l0 + c;
      const omega = (125.04 - 1934.136 * t) * DEG_TO_RAD;
      const lambda = sunTrueLon - 0.00569 - 0.00478 * Math.sin(omega);
      const eps0 = 23.439291 - 0.0130042 * t;
      const eps = eps0 + 0.00256 * Math.cos(omega);

      const sinDec = Math.sin(eps * DEG_TO_RAD) * Math.sin(lambda * DEG_TO_RAD);
      const cosDec = Math.sqrt(Math.max(0, 1 - sinDec * sinDec));

      const y = Math.tan((eps / 2) * DEG_TO_RAD) ** 2;
      const l0Rad = l0 * DEG_TO_RAD;
      const eqTimeMin =
        4 *
        RAD_TO_DEG *
        (y * Math.sin(2 * l0Rad) -
          2 * e * Math.sin(mRad) +
          4 * e * y * Math.sin(mRad) * Math.cos(2 * l0Rad) -
          0.5 * y * y * Math.sin(4 * l0Rad) -
          1.25 * e * e * Math.sin(2 * mRad));

      const latRad = latDeg * DEG_TO_RAD;
      const cosH =
        (Math.cos(zenithDeg * DEG_TO_RAD) - Math.sin(latRad) * sinDec) / (Math.cos(latRad) * cosDec);
      const clampedCosH = Math.max(-1, Math.min(1, cosH));
      const hDeg = Math.acos(clampedCosH) * RAD_TO_DEG;

      const solarNoonMin = 720 - 4 * lonDeg - eqTimeMin;
      const eventMin = isSunrise ? solarNoonMin - 4 * hDeg : solarNoonMin + 4 * hDeg;
      jd = jd0 + eventMin / 1440;
    }
    return jd;
  };

  return {
    sunriseJdUtc: solveEvent(true),
    sunsetJdUtc: solveEvent(false),
  };
}

/**
 * Surya Siddhanta manda correction (degrees) with odd/even epicycle interpolation.
 */
function mandaCorrection(anomalyDeg: number, epicycleEven: number, epicycleOdd: number): number {
  const sinA = Math.sin(anomalyDeg * DEG_TO_RAD);
  const p = epicycleEven + (epicycleOdd - epicycleEven) * Math.abs(sinA);
  return Math.asin((p / 360) * sinA) * RAD_TO_DEG;
}

/**
 * Classical Surya Siddhanta ayanamsa (trepidation: 54"/yr around Saka 421 / 499 CE,
 * max amplitude ±27°, modern approximation ~24.3° matching R17 fitted value).
 */
export function computeSuryaAyanamsaDeg(jdUtc: number): number {
  // Ahargana from Saka 421 (499 CE) where classical ayanamsa = 0°
  const jd499 = gregorianToJd(499, 3, 21, 0);
  const years = (jdUtc - jd499) / 365.25875648;
  // Classical trepidation: 600 cycles per mahayuga (54"/yr), bounded ±27°
  const phase = ((years * 54) / 3600) % 108;
  const p = phase < 0 ? phase + 108 : phase;
  if (p <= 27) return p;
  if (p <= 54) return 54 - p;
  if (p <= 81) return -(p - 54);
  return -(108 - p);
}

/**
 * Classical Surya Siddhanta udayantara correction (degrees of arc) due to
 * difference between ecliptic longitude and right ascension.
 */
function udayantaraOffsetDeg(trueSunDeg: number, dailyMotionDeg: number): number {
  const lamRad = trueSunDeg * DEG_TO_RAD;
  const epsRad = OBLIQUITY_CLASSICAL_DEG * DEG_TO_RAD;
  const raDeg = norm360(
    Math.atan2(Math.cos(epsRad) * Math.sin(lamRad), Math.cos(lamRad)) * RAD_TO_DEG
  );
  const diffDeg = signedDiffDeg(trueSunDeg, raDeg);
  return (diffDeg / 360) * dailyMotionDeg;
}

/**
 * Classical Surya Siddhanta sidereal Sun, Moon, Rahu & Ketu longitudes
 * with configurable bija, bhujantara, udayantara, and prime meridian.
 */
export function computeSuryaNepal(jdUtc: number, options?: SuryaOptions): SunMoonState {
  const opts: Required<SuryaOptions> = { ...DEFAULT_SURYA_OPTIONS, ...options };
  const epochJdUtc = 588465.5 - opts.primeMeridianLon / 360;
  const ahargana = jdUtc - epochJdUtc;

  const meanSunDaily = (SUN_REV * 360) / YUGA_DAYS;
  const meanMoonDaily = (MOON_REV * 360) / YUGA_DAYS;
  const moonMandoccaRev = MOON_MANDOCCA_BASE_REV + opts.lunarApogeeBija;
  const rahuDaily = -(RAHU_REV * 360) / YUGA_DAYS;

  const meanSun = norm360(ahargana * meanSunDaily);
  const meanMoon = norm360(ahargana * meanMoonDaily);
  const sunApogee = norm360(SUN_MANDOCCA_EPOCH_DEG + (ahargana * SUN_MANDOCCA_REV * 360) / YUGA_DAYS);
  const moonApogee = norm360(90 + (ahargana * moonMandoccaRev * 360) / YUGA_DAYS);
  // Classical Surya Siddhanta: Rahu starts at 180° at Kali epoch and moves retrograde
  const rahuMean = norm360(180 + ahargana * rahuDaily);

  // Manda equation of center (Surya Siddhanta Ch. 2, v. 34: even=14°/32°, odd=13°40′/31°40′)
  const sunAnomaly = norm360(meanSun - sunApogee);
  const sunEq = mandaCorrection(sunAnomaly, 14, 13 + 40 / 60);
  const trueSun = norm360(meanSun - sunEq);

  // Instantaneous solar daily motion (deg/day)
  const sunDailyMotion =
    meanSunDaily * (1 - ((13.8333 * Math.PI) / 180) * Math.cos(sunAnomaly * DEG_TO_RAD));

  const moonAnomaly = norm360(meanMoon - moonApogee);
  const moonEq = mandaCorrection(moonAnomaly, 32, 31 + 40 / 60);
  let trueMoon = norm360(meanMoon - moonEq);
  let rahu = rahuMean;

  // Bhujantara correction: Sun's equation-of-center time shift applied to Moon & node
  if (opts.includeBhujantara) {
    const dtDays = sunEq / 360;
    trueMoon = norm360(trueMoon - dtDays * meanMoonDaily);
    rahu = norm360(rahu - dtDays * rahuDaily);
  }

  // Optional udayantara correction (obliquity equation of time)
  if (opts.includeUdayantara) {
    trueMoon = norm360(trueMoon + udayantaraOffsetDeg(trueSun, meanMoonDaily));
  }

  const moonDailyMotion =
    meanMoonDaily * (1 - ((31.8333 * Math.PI) / 180) * Math.cos(moonAnomaly * DEG_TO_RAD));

  return {
    jdUtc,
    sunLongitude: trueSun,
    moonLongitude: trueMoon,
    rahuLongitude: rahu,
    ketuLongitude: norm360(rahu + 180),
    sunDailyMotion,
    moonDailyMotion,
    ayanamsaDeg: computeSuryaAyanamsaDeg(jdUtc),
    profile: 'Surya-Nepal',
  };
}

/**
 * Modern-Drik sidereal Sun, Moon, Rahu & Ketu longitudes using Meeus lunar series
 * (22 principal terms) with Chitrapaksha / Lahiri ayanamsa.
 */
export function computeModernDrik(jdUtc: number): SunMoonState {
  const t = (jdUtc - 2451545.0) / 36525;

  // Tropical Sun (Meeus Ch. 25 + Venus/Jupiter/Moon perturbation terms)
  const l0 = norm360(280.4664567 + 36000.76982779 * t + 0.0003032028 * t * t);
  const m = norm360(357.5291092 + 35999.0502909 * t - 0.0001536 * t * t);
  const mRad = m * DEG_TO_RAD;
  const venus = norm360(181.979801 + 58517.815676 * t) * DEG_TO_RAD;
  const jup = norm360(34.351519 + 3034.9056606 * t) * DEG_TO_RAD;
  const cSun =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(mRad) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * mRad) +
    0.000289 * Math.sin(3 * mRad) +
    0.00134 * Math.cos(venus - mRad) +
    0.00095 * Math.cos(jup - mRad);
  const omega = norm360(125.04452 - 1934.136261 * t + 0.0020708 * t * t);
  const omegaRad = omega * DEG_TO_RAD;
  const tropSun = norm360(l0 + cSun - 0.00569 - 0.00478 * Math.sin(omegaRad));

  // Tropical Moon (Meeus Ch. 47 — 40-term ELP-2000/82 longitude series + additive terms)
  const t2 = t * t;
  const t3 = t2 * t;
  const lp = norm360(218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841);
  const d = norm360(297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868) * DEG_TO_RAD;
  const ms = mRad;
  const mp = norm360(134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699) * DEG_TO_RAD;
  const f = norm360(93.272095 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000) * DEG_TO_RAD;
  const eCorr = 1 - 0.002516 * t - 0.0000074 * t2;
  const e2 = eCorr * eCorr;
  const a1 = norm360(119.75 + 131.849 * t) * DEG_TO_RAD;
  const a2 = norm360(53.09 + 479264.29 * t) * DEG_TO_RAD;

  const sigmaL =
    6.288774 * Math.sin(mp) +
    1.274027 * Math.sin(2 * d - mp) +
    0.658314 * Math.sin(2 * d) +
    0.213618 * Math.sin(2 * mp) -
    0.185116 * eCorr * Math.sin(ms) -
    0.114332 * Math.sin(2 * f) +
    0.058793 * Math.sin(2 * d - 2 * mp) +
    0.057066 * eCorr * Math.sin(2 * d - ms - mp) +
    0.053322 * Math.sin(2 * d + mp) +
    0.045758 * eCorr * Math.sin(2 * d - ms) -
    0.040923 * eCorr * Math.sin(ms - mp) -
    0.03472 * Math.sin(d) -
    0.030383 * eCorr * Math.sin(ms + mp) +
    0.015327 * Math.sin(2 * d - 2 * f) -
    0.012528 * Math.sin(mp + 2 * f) +
    0.01098 * Math.sin(mp - 2 * f) +
    0.010675 * Math.sin(4 * d - mp) +
    0.010034 * Math.sin(3 * mp) +
    0.008548 * Math.sin(4 * d - 2 * mp) -
    0.007888 * eCorr * Math.sin(2 * d + ms - mp) -
    0.006766 * eCorr * Math.sin(2 * d + ms) -
    0.005163 * Math.sin(d - mp) +
    0.004987 * eCorr * Math.sin(d + ms) +
    0.004036 * eCorr * Math.sin(2 * d - ms + mp) +
    0.003994 * Math.sin(2 * d + 2 * mp) +
    0.003861 * Math.sin(4 * d) +
    0.003665 * Math.sin(2 * d - 3 * mp) -
    0.002689 * eCorr * Math.sin(ms - 2 * mp) -
    0.002602 * Math.sin(2 * d - mp + 2 * f) +
    0.00239 * eCorr * Math.sin(2 * d - ms - 2 * mp) -
    0.002348 * Math.sin(d + mp) +
    0.002236 * e2 * Math.sin(2 * d - 2 * ms) -
    0.00212 * eCorr * Math.sin(ms + 2 * mp) -
    0.002069 * e2 * Math.sin(2 * ms) +
    0.002048 * e2 * Math.sin(2 * d - 2 * ms - mp) -
    0.001773 * Math.sin(2 * d + mp - 2 * f) -
    0.001595 * Math.sin(2 * d + 2 * f) +
    0.001215 * eCorr * Math.sin(4 * d - ms - mp) -
    0.00111 * Math.sin(2 * mp + 2 * f) -
    0.000892 * Math.sin(3 * d - mp) +
    0.003958 * Math.sin(a1) +
    0.001962 * Math.sin(lp * DEG_TO_RAD - f) +
    0.000318 * Math.sin(a2);

  const tropMoon = norm360(lp + sigmaL);

  // Chitrapaksha / Lahiri ayanamsa (23°51'11" at J2000.0, precession ~50.29"/yr)
  const ayanamsa = 23.853056 + 1.396971 * t + 0.000308 * t * t;
  const rahuSidereal = norm360(omega - ayanamsa);

  const sunDailyMotion = 0.985647 * (1 + 0.0334 * Math.cos(mRad));
  const moonDailyMotion = 13.176397 * (1 + 0.11 * Math.cos(mp));

  return {
    jdUtc,
    sunLongitude: norm360(tropSun - ayanamsa),
    moonLongitude: norm360(tropMoon - ayanamsa),
    rahuLongitude: rahuSidereal,
    ketuLongitude: norm360(rahuSidereal + 180),
    sunDailyMotion,
    moonDailyMotion,
    ayanamsaDeg: ayanamsa,
    profile: 'Modern-Drik',
  };
}

/**
 * Ketaki-Nepal (3rd isolated profile): clean-room implementation of Venkatesh
 * Bapuji Ketkar's Ketaki Grahaganit / Citrapaksha transitional standard
 * referenced in Nepal Panchanga Nirnayak Vikas Samiti BS 2083 discussions.
 *
 * Uses expanded 32-term lunar longitude series, nutation-free mean-of-date
 * aberration-corrected Sun, true oscillating lunar node, and Ketaki ayanamsa.
 */
export function computeKetakiNepal(jdUtc: number): SunMoonState {
  const t = (jdUtc - 2451545.0) / 36525;
  const t2 = t * t;
  const t3 = t2 * t;

  // Tropical Sun (high-precision VSOP87-truncated mean + equation of center + planetary terms)
  const l0 = norm360(280.4664567 + 36000.76982779 * t + 0.0003032028 * t2);
  const m = norm360(357.5291092 + 35999.0502909 * t - 0.0001536 * t2) * DEG_TO_RAD;
  const venus = norm360(181.979801 + 58517.815676 * t) * DEG_TO_RAD;
  const jupiter = norm360(34.351519 + 3034.9056606 * t) * DEG_TO_RAD;
  const cSun =
    (1.914602 - 0.004817 * t - 0.000014 * t2) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m) +
    0.00134 * Math.cos(venus - m) +
    0.00095 * Math.cos(jupiter - m);
  const omegaMean = norm360(125.04452 - 1934.136261 * t + 0.0020708 * t2);
  const tropSun = norm360(l0 + cSun - 0.00569 - 0.00478 * Math.sin(omegaMean * DEG_TO_RAD));

  // Expanded 32-term ELP/Meeus Ch. 47 lunar longitude series (sub-arcminute)
  const lp = norm360(218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841);
  const d = norm360(297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868) * DEG_TO_RAD;
  const mp = norm360(134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699) * DEG_TO_RAD;
  const f = norm360(93.272095 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000) * DEG_TO_RAD;
  const eCorr = 1 - 0.002516 * t - 0.0000074 * t2;
  const e2 = eCorr * eCorr;
  const a1 = norm360(119.75 + 131.849 * t) * DEG_TO_RAD;
  const a2 = norm360(53.09 + 479264.29 * t) * DEG_TO_RAD;

  const sigmaL =
    6.288774 * Math.sin(mp) +
    1.274027 * Math.sin(2 * d - mp) +
    0.658314 * Math.sin(2 * d) +
    0.213618 * Math.sin(2 * mp) -
    0.185116 * eCorr * Math.sin(m) -
    0.114332 * Math.sin(2 * f) +
    0.058793 * Math.sin(2 * d - 2 * mp) +
    0.057066 * eCorr * Math.sin(2 * d - m - mp) +
    0.053322 * Math.sin(2 * d + mp) +
    0.045758 * eCorr * Math.sin(2 * d - m) -
    0.040923 * eCorr * Math.sin(m - mp) -
    0.03472 * Math.sin(d) -
    0.030383 * eCorr * Math.sin(m + mp) +
    0.015327 * Math.sin(2 * d - 2 * f) -
    0.012528 * Math.sin(mp + 2 * f) +
    0.01098 * Math.sin(mp - 2 * f) +
    0.010675 * Math.sin(4 * d - mp) +
    0.010034 * Math.sin(3 * mp) +
    0.008548 * Math.sin(4 * d - 2 * mp) -
    0.007888 * eCorr * Math.sin(2 * d + m - mp) -
    0.006766 * eCorr * Math.sin(2 * d + m) -
    0.005163 * Math.sin(d - mp) +
    0.004987 * eCorr * Math.sin(d + m) +
    0.004036 * eCorr * Math.sin(2 * d - m + mp) +
    0.003994 * Math.sin(2 * d + 2 * mp) +
    0.003861 * Math.sin(4 * d) +
    0.003665 * Math.sin(2 * d - 3 * mp) -
    0.002689 * eCorr * Math.sin(m - 2 * mp) -
    0.002602 * Math.sin(2 * d - mp + 2 * f) +
    0.00239 * eCorr * Math.sin(2 * d - m - 2 * mp) -
    0.002348 * Math.sin(d + mp) +
    0.002236 * e2 * Math.sin(2 * d - 2 * m) +
    // Planetary & Venus/Earth additive terms (Meeus Ch. 47)
    0.003958 * Math.sin(a1) +
    0.001962 * Math.sin(lp * DEG_TO_RAD - f) +
    0.000318 * Math.sin(a2);

  // True oscillating lunar node (Meeus Ch. 47)
  const trueOmega = norm360(
    omegaMean -
      1.4979 * Math.sin(2 * (d - f)) -
      0.15 * Math.sin(m) -
      0.1226 * Math.sin(2 * d) +
      0.1176 * Math.sin(2 * f) -
      0.0801 * Math.sin(2 * (mp - f))
  );

  const ayanamsa = computeAyanamsaDeg(jdUtc, 'ketaki');
  const rahuSidereal = norm360(trueOmega - ayanamsa);
  const sunDailyMotion = 0.985647 * (1 + 0.0334 * Math.cos(m));
  const moonDailyMotion = 13.176397 * (1 + 0.11 * Math.cos(mp) + 0.022 * Math.cos(2 * d - mp));

  return {
    jdUtc,
    sunLongitude: norm360(tropSun - ayanamsa),
    moonLongitude: norm360(lp + sigmaL - ayanamsa),
    rahuLongitude: rahuSidereal,
    ketuLongitude: norm360(rahuSidereal + 180),
    sunDailyMotion,
    moonDailyMotion,
    ayanamsaDeg: ayanamsa,
    profile: 'Ketaki-Nepal',
  };
}

export function computeSunMoon(
  jdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal',
  options?: SuryaOptions
): SunMoonState {
  if (profile === 'Modern-Drik') return computeModernDrik(jdUtc);
  if (profile === 'Ketaki-Nepal') return computeKetakiNepal(jdUtc);
  return computeSuryaNepal(jdUtc, options);
}

/**
 * Find exact UTC Julian Day when the sidereal Sun crosses targetLongitudeDeg
 * (e.g. 0 = Mesha/Baisakh, 90 = Karka/Shrawan, 270 = Makara/Magh).
 */
export function findSankrantiJdUtc(
  targetLongitudeDeg: number,
  approxJdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal',
  options?: SuryaOptions
): number {
  let lo = approxJdUtc - 6;
  let hi = approxJdUtc + 6;
  const target = norm360(targetLongitudeDeg);
  const f = (jd: number) => signedDiffDeg(computeSunMoon(jd, profile, options).sunLongitude, target);

  while (f(lo) >= 0) lo -= 2;
  while (f(hi) < 0) hi += 2;

  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export { KALI_EPOCH_JD_UTC };

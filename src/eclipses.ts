/**
 * First-principles Solar & Lunar Eclipse (Grahana) detector with local
 * observer visibility, estimated contact times (C1/C4), duration, and
 * classical Sutak Kaal windows.
 *
 * Zero external data or lookup tables — pure astronomical calculation.
 *
 * @module eclipses
 */

import {
  computeModernDrik,
  computeSuryaNepal,
  formatNptTime,
  gregorianToJd,
  jdToNptDate,
  norm360,
  signedDiffDeg,
} from './astronomy';
import {
  computeModernMoonDistanceKm,
  computeModernMoonLatitudeDeg,
  computeNutationAndObliquity,
  OBSERVER_PRESETS,
} from './ephemeris';
import type { EclipseEvent, ObserverLocation } from './types';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const SYNODIC_MONTH = 29.530588861;

function refineSyzygy(approxJdUtc: number, targetElongDeg: 0 | 180): number {
  let lo = approxJdUtc - 2.5;
  let hi = approxJdUtc + 2.5;
  const f = (jd: number) => {
    const s = computeModernDrik(jd);
    return signedDiffDeg(norm360(s.moonLongitude - s.sunLongitude), targetElongDeg);
  };
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Compute altitude (deg) of an ecliptic body above the observer's horizon.
 */
function bodyAltitudeAtObserver(
  tropLonDeg: number,
  eclLatDeg: number,
  jdUtc: number,
  observer: ObserverLocation
): number {
  const { trueObliquityDeg } = computeNutationAndObliquity(jdUtc);
  const t = (jdUtc - 2451545.0) / 36525;
  const gmstDeg = norm360(
    280.46061837 + 360.98564736629 * (jdUtc - 2451545.0) + 0.000387933 * t * t
  );
  const lstRad = norm360(gmstDeg + observer.lonDeg) * DEG_TO_RAD;
  const eps = trueObliquityDeg * DEG_TO_RAD;
  const lam = tropLonDeg * DEG_TO_RAD;
  const bet = eclLatDeg * DEG_TO_RAD;

  const sinDec = Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam);
  const ra = Math.atan2(
    Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps),
    Math.cos(lam)
  );
  const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
  const ha = lstRad - ra;
  const phi = observer.latDeg * DEG_TO_RAD;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * RAD_TO_DEG;
}

function computeObscurationPct(mag: number, ratioR = 1.0): number {
  if (mag <= 0) return 0;
  if (mag >= 1) return 100;
  // Geometric circle-circle overlap approximation
  const k = Math.max(0.9, Math.min(1.1, ratioR));
  const s = Math.max(1e-6, 1 + k - 2 * mag);
  const a1 = Math.acos(Math.max(-1, Math.min(1, (1 - k * k + s * s) / (2 * s))));
  const a2 = Math.acos(Math.max(-1, Math.min(1, (k * k - 1 + s * s) / (2 * k * s))));
  const area =
    a1 +
    k * k * a2 -
    0.5 *
      Math.sqrt(
        Math.max(0, (-s + 1 + k) * (s + 1 - k) * (s - 1 + k) * (s + 1 + k))
      );
  return Number(Math.max(0, Math.min(100, (area / Math.PI) * 100)).toFixed(1));
}

function approximateSolarPath(
  maxJdUtc: number,
  halfDurationMin: number,
  gamma: number
): Array<{ latDeg: number; lonDeg: number; utcTime: string }> {
  const { trueObliquityDeg } = computeNutationAndObliquity(maxJdUtc);
  const points: Array<{ latDeg: number; lonDeg: number; utcTime: string }> = [];
  const baseLat = Math.max(-75, Math.min(75, Math.asin(Math.max(-0.98, Math.min(0.98, gamma))) * RAD_TO_DEG));
  const steps = [-1, -0.5, 0, 0.5, 1];
  for (const frac of steps) {
    const jd = maxJdUtc + (frac * halfDurationMin) / 1440;
    const t = (jd - 2451545.0) / 36525;
    const gmst = norm360(280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t);
    const md = computeModernDrik(jd);
    const sunTrop = norm360(md.sunLongitude + md.ayanamsaDeg);
    const eps = trueObliquityDeg * DEG_TO_RAD;
    const ra =
      Math.atan2(Math.sin(sunTrop * DEG_TO_RAD) * Math.cos(eps), Math.cos(sunTrop * DEG_TO_RAD)) *
      RAD_TO_DEG;
    const subSolarLon = signedDiffDeg(ra, gmst);
    const lon = signedDiffDeg(subSolarLon + frac * 35, 0);
    const lat = Math.max(-80, Math.min(80, baseLat + Math.sin(frac * 1.4) * 12));
    const shifted = jd + 0.5;
    const totSec = Math.round((shifted - Math.floor(shifted)) * 86400) % 86400;
    const utcTime = `${String(Math.floor(totSec / 3600)).padStart(2, '0')}:${String(Math.floor((totSec % 3600) / 60)).padStart(2, '0')}Z`;
    points.push({ latDeg: Number(lat.toFixed(1)), lonDeg: Number(lon.toFixed(1)), utcTime });
  }
  return points;
}

function classifySolarEclipse(absLatDeg: number, distKm: number, signedLatDeg: number): {
  phaseType: EclipseEvent['phaseType'];
  magnitude: number;
  halfDurationMin: number;
  gamma: number;
  obscurationPct: number;
  totalityHalfMin: number;
} | null {
  if (absLatDeg > 1.545) return null;
  const rMoonArcmin = 15.54 * (384400 / distKm);
  const rSunArcmin = 15.99;
  const parallaxArcmin = 57.03 * (384400 / distKm);
  const totalLimitDeg = (parallaxArcmin + rSunArcmin + rMoonArcmin) / 60;
  const mag = (totalLimitDeg - absLatDeg) / ((2 * rSunArcmin) / 60);
  const gamma = Number((signedLatDeg / (parallaxArcmin / 60)).toFixed(3));
  const halfDurationMin = Math.max(
    25,
    Math.round(Math.sqrt(Math.max(0, totalLimitDeg * totalLimitDeg - absLatDeg * absLatDeg)) * 115)
  );
  const ratioR = rMoonArcmin / rSunArcmin;

  if (absLatDeg <= 0.997) {
    const phaseType = rMoonArcmin >= rSunArcmin ? 'total' : 'annular';
    const totalityHalfMin = Math.max(1, Math.min(4, Math.round(Math.abs(rMoonArcmin - rSunArcmin) * 2.2)));
    return {
      phaseType,
      magnitude: Number(Math.max(0.01, mag).toFixed(3)),
      halfDurationMin,
      gamma,
      obscurationPct: phaseType === 'total' ? 100 : computeObscurationPct(0.95, ratioR),
      totalityHalfMin,
    };
  }
  const clampedMag = Number(Math.max(0.01, Math.min(0.99, mag)).toFixed(3));
  return {
    phaseType: 'partial',
    magnitude: clampedMag,
    halfDurationMin,
    gamma,
    obscurationPct: computeObscurationPct(clampedMag, ratioR),
    totalityHalfMin: 0,
  };
}

function classifyLunarEclipse(absLatDeg: number, distKm: number, signedLatDeg: number): {
  phaseType: EclipseEvent['phaseType'];
  magnitude: number;
  halfDurationMin: number;
  gamma: number;
  obscurationPct: number;
  totalityHalfMin: number;
} | null {
  const piMoonDeg = (57.03 * (384400 / distKm)) / 60;
  const sMoonDeg = (15.54 * (384400 / distKm)) / 60;
  const sSunDeg = 0.2665;
  const penumbraRadius = 1.02 * (piMoonDeg + sSunDeg);
  const umbraRadius = 1.02 * (piMoonDeg - sSunDeg);

  if (absLatDeg > penumbraRadius + sMoonDeg) return null;

  const gamma = Number((signedLatDeg / piMoonDeg).toFixed(3));
  const umbralMag = (umbraRadius + sMoonDeg - absLatDeg) / (2 * sMoonDeg);
  const penumbralMag = (penumbraRadius + sMoonDeg - absLatDeg) / (2 * sMoonDeg);
  const limitDeg = absLatDeg <= umbraRadius + sMoonDeg ? umbraRadius + sMoonDeg : penumbraRadius + sMoonDeg;
  const halfDurationMin = Math.max(
    30,
    Math.round(Math.sqrt(Math.max(0, limitDeg * limitDeg - absLatDeg * absLatDeg)) * 115)
  );

  if (absLatDeg <= umbraRadius - sMoonDeg) {
    const innerLimit = umbraRadius - sMoonDeg;
    const totalityHalfMin = Math.max(
      5,
      Math.round(Math.sqrt(Math.max(0, innerLimit * innerLimit - absLatDeg * absLatDeg)) * 115)
    );
    return {
      phaseType: 'total',
      magnitude: Number(Math.max(1.0, umbralMag).toFixed(3)),
      halfDurationMin,
      gamma,
      obscurationPct: 100,
      totalityHalfMin,
    };
  }
  if (absLatDeg <= umbraRadius + sMoonDeg) {
    const mag = Number(Math.max(0.01, umbralMag).toFixed(3));
    return {
      phaseType: 'partial',
      magnitude: mag,
      halfDurationMin,
      gamma,
      obscurationPct: computeObscurationPct(mag, 2.5),
      totalityHalfMin: 0,
    };
  }
  return {
    phaseType: 'penumbral',
    magnitude: Number(Math.max(0.01, penumbralMag).toFixed(3)),
    halfDurationMin,
    gamma,
    obscurationPct: 0,
    totalityHalfMin: 0,
  };
}

/**
 * Predict all Solar and Lunar eclipses occurring within a given Gregorian year,
 * including local visibility at `observer` (default Kathmandu), estimated
 * contact times (C1–C4), duration, and classical Sutak Kaal windows.
 */
export function findEclipsesInYear(
  adYear: number,
  observer: ObserverLocation = OBSERVER_PRESETS[0]
): EclipseEvent[] {
  const startJd = gregorianToJd(adYear, 1, 1, 0);
  const endJd = gregorianToJd(adYear + 1, 1, 1, 0);
  const k0 = Math.floor((startJd - 2451550.09766) / SYNODIC_MONTH) - 1;
  const events: EclipseEvent[] = [];

  for (let k = k0; k <= k0 + 15; k++) {
    // Solar eclipse check (New Moon)
    const nmApprox = 2451550.09766 + k * SYNODIC_MONTH;
    const nmJd = refineSyzygy(nmApprox, 0);
    if (nmJd >= startJd && nmJd < endJd) {
      const latDeg = computeModernMoonLatitudeDeg(nmJd);
      const distKm = computeModernMoonDistanceKm(nmJd);
      const cls = classifySolarEclipse(Math.abs(latDeg), distKm, latDeg);
      if (cls) {
        const md = computeModernDrik(nmJd);
        const sn = computeSuryaNepal(nmJd);
        const tropSun = norm360(md.sunLongitude + md.ayanamsaDeg);
        const alt = bodyAltitudeAtObserver(tropSun, 0, nmJd, observer);
        const c1Jd = nmJd - cls.halfDurationMin / 1440;
        const c4Jd = nmJd + cls.halfDurationMin / 1440;
        const c2Jd = cls.totalityHalfMin > 0 ? nmJd - cls.totalityHalfMin / 1440 : undefined;
        const c3Jd = cls.totalityHalfMin > 0 ? nmJd + cls.totalityHalfMin / 1440 : undefined;
        // Classical Sutak Kaal: 12 hours before Solar eclipse when visible locally
        const visibleLocally = alt > -2;
        const nodeDist = Math.min(
          Math.abs(signedDiffDeg(md.moonLongitude, md.rahuLongitude)),
          Math.abs(signedDiffDeg(md.moonLongitude, md.ketuLongitude))
        );
        const suryaLat = 4.5 * Math.sin(norm360(sn.moonLongitude - sn.rahuLongitude) * DEG_TO_RAD);
        events.push({
          kind: 'solar',
          phaseType: cls.phaseType,
          maxJdUtc: nmJd,
          nptDate: jdToNptDate(nmJd),
          nptTime: formatNptTime(nmJd),
          moonLatDeg: Number(latDeg.toFixed(3)),
          nodeDistDeg: Number(nodeDist.toFixed(2)),
          magnitude: cls.magnitude,
          suryaMoonLatDeg: Number(suryaLat.toFixed(3)),
          suryaAgrees: Math.abs(suryaLat) <= 1.65,
          rule: 'New Moon syzygy + Besselian gamma approximation (Meeus Ch. 47/54)',
          visibleLocally,
          bodyAltitudeDeg: Number(alt.toFixed(1)),
          contactStartNpt: formatNptTime(c1Jd),
          contactEndNpt: formatNptTime(c4Jd),
          c2Npt: c2Jd ? formatNptTime(c2Jd) : undefined,
          c3Npt: c3Jd ? formatNptTime(c3Jd) : undefined,
          obscurationPct: cls.obscurationPct,
          gamma: cls.gamma,
          durationMinutes: cls.halfDurationMin * 2,
          sutakStartNpt: visibleLocally ? formatNptTime(c1Jd - 12 / 24) : undefined,
          sutakEndNpt: visibleLocally ? formatNptTime(c4Jd) : undefined,
          pathSample: cls.phaseType !== 'partial' ? approximateSolarPath(nmJd, cls.halfDurationMin, cls.gamma) : undefined,
        });
      }
    }

    // Lunar eclipse check (Full Moon)
    const fmApprox = 2451550.09766 + (k + 0.5) * SYNODIC_MONTH;
    const fmJd = refineSyzygy(fmApprox, 180);
    if (fmJd >= startJd && fmJd < endJd) {
      const latDeg = computeModernMoonLatitudeDeg(fmJd);
      const distKm = computeModernMoonDistanceKm(fmJd);
      const cls = classifyLunarEclipse(Math.abs(latDeg), distKm, latDeg);
      if (cls) {
        const md = computeModernDrik(fmJd);
        const sn = computeSuryaNepal(fmJd);
        const tropMoon = norm360(md.moonLongitude + md.ayanamsaDeg);
        const alt = bodyAltitudeAtObserver(tropMoon, latDeg, fmJd, observer);
        const c1Jd = fmJd - cls.halfDurationMin / 1440;
        const c4Jd = fmJd + cls.halfDurationMin / 1440;
        const c2Jd = cls.totalityHalfMin > 0 ? fmJd - cls.totalityHalfMin / 1440 : undefined;
        const c3Jd = cls.totalityHalfMin > 0 ? fmJd + cls.totalityHalfMin / 1440 : undefined;
        // Classical Sutak Kaal: 9 hours before Lunar eclipse (total/partial visible locally)
        const visibleLocally = alt > -1 && cls.phaseType !== 'penumbral';
        const nodeDist = Math.min(
          Math.abs(signedDiffDeg(md.moonLongitude, md.rahuLongitude)),
          Math.abs(signedDiffDeg(md.moonLongitude, md.ketuLongitude))
        );
        const suryaLat = 4.5 * Math.sin(norm360(sn.moonLongitude - sn.rahuLongitude) * DEG_TO_RAD);
        events.push({
          kind: 'lunar',
          phaseType: cls.phaseType,
          maxJdUtc: fmJd,
          nptDate: jdToNptDate(fmJd),
          nptTime: formatNptTime(fmJd),
          moonLatDeg: Number(latDeg.toFixed(3)),
          nodeDistDeg: Number(nodeDist.toFixed(2)),
          magnitude: cls.magnitude,
          suryaMoonLatDeg: Number(suryaLat.toFixed(3)),
          suryaAgrees: Math.abs(suryaLat) <= 1.65,
          rule: 'Full Moon syzygy vs Earth umbral/penumbral shadow cones (Meeus Ch. 54)',
          visibleLocally,
          bodyAltitudeDeg: Number(alt.toFixed(1)),
          contactStartNpt: formatNptTime(c1Jd),
          contactEndNpt: formatNptTime(c4Jd),
          c2Npt: c2Jd ? formatNptTime(c2Jd) : undefined,
          c3Npt: c3Jd ? formatNptTime(c3Jd) : undefined,
          obscurationPct: cls.obscurationPct,
          gamma: cls.gamma,
          durationMinutes: cls.halfDurationMin * 2,
          sutakStartNpt: visibleLocally ? formatNptTime(c1Jd - 9 / 24) : undefined,
          sutakEndNpt: visibleLocally ? formatNptTime(c4Jd) : undefined,
        });
      }
    }
  }

  return events.sort((a, b) => a.maxJdUtc - b.maxJdUtc);
}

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
  utcJdToTtJd,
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

interface CachedSyzygyEclipse {
  kind: 'solar' | 'lunar';
  jdUtc: number;
  latDeg: number;
  distKm: number;
  cls: NonNullable<ReturnType<typeof classifySolarEclipse>> | NonNullable<ReturnType<typeof classifyLunarEclipse>>;
  md: ReturnType<typeof computeModernDrik>;
  sn: ReturnType<typeof computeSuryaNepal>;
}

const syzygyCache = new Map<number, CachedSyzygyEclipse[]>();

function getGlobalEclipsesInYear(adYear: number): CachedSyzygyEclipse[] {
  const cached = syzygyCache.get(adYear);
  if (cached) return cached;

  const startJd = gregorianToJd(adYear, 1, 1, 0);
  const endJd = gregorianToJd(adYear + 1, 1, 1, 0);
  const k0 = Math.floor((startJd - 2451550.09766) / SYNODIC_MONTH) - 1;
  const out: CachedSyzygyEclipse[] = [];

  for (let k = k0; k <= k0 + 15; k++) {
    const nmJd = refineSyzygy(2451550.09766 + k * SYNODIC_MONTH, 0);
    if (nmJd >= startJd && nmJd < endJd) {
      const nmJdTt = utcJdToTtJd(nmJd);
      const latDeg = computeModernMoonLatitudeDeg(nmJdTt);
      const distKm = computeModernMoonDistanceKm(nmJdTt);
      const cls = classifySolarEclipse(Math.abs(latDeg), distKm, latDeg);
      if (cls) {
        out.push({
          kind: 'solar',
          jdUtc: nmJd,
          latDeg,
          distKm,
          cls,
          md: computeModernDrik(nmJd),
          sn: computeSuryaNepal(nmJd),
        });
      }
    }

    const fmJd = refineSyzygy(2451550.09766 + (k + 0.5) * SYNODIC_MONTH, 180);
    if (fmJd >= startJd && fmJd < endJd) {
      const fmJdTt = utcJdToTtJd(fmJd);
      const latDeg = computeModernMoonLatitudeDeg(fmJdTt);
      const distKm = computeModernMoonDistanceKm(fmJdTt);
      const cls = classifyLunarEclipse(Math.abs(latDeg), distKm, latDeg);
      if (cls) {
        out.push({
          kind: 'lunar',
          jdUtc: fmJd,
          latDeg,
          distKm,
          cls,
          md: computeModernDrik(fmJd),
          sn: computeSuryaNepal(fmJd),
        });
      }
    }
  }

  out.sort((a, b) => a.jdUtc - b.jdUtc);
  if (syzygyCache.size >= 64) syzygyCache.clear();
  syzygyCache.set(adYear, out);
  return out;
}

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
  const globals = getGlobalEclipsesInYear(adYear);
  const events: EclipseEvent[] = [];

  for (const g of globals) {
    const { jdUtc, latDeg, cls, md, sn } = g;
    const nodeDist = Math.min(
      Math.abs(signedDiffDeg(md.moonLongitude, md.rahuLongitude)),
      Math.abs(signedDiffDeg(md.moonLongitude, md.ketuLongitude))
    );
    const suryaLat = 4.5 * Math.sin(norm360(sn.moonLongitude - sn.rahuLongitude) * DEG_TO_RAD);
    const c1Jd = jdUtc - cls.halfDurationMin / 1440;
    const c4Jd = jdUtc + cls.halfDurationMin / 1440;
    const c2Jd = cls.totalityHalfMin > 0 ? jdUtc - cls.totalityHalfMin / 1440 : undefined;
    const c3Jd = cls.totalityHalfMin > 0 ? jdUtc + cls.totalityHalfMin / 1440 : undefined;

    if (g.kind === 'solar') {
      const tropSun = norm360(md.sunLongitude + md.ayanamsaDeg);
      const alt = bodyAltitudeAtObserver(tropSun, 0, jdUtc, observer);
      const altC1 = bodyAltitudeAtObserver(tropSun, 0, c1Jd, observer);
      const altC4 = bodyAltitudeAtObserver(tropSun, 0, c4Jd, observer);
      // Classical Sutak Kaal: 12 hours before Solar eclipse when visible locally
      const visibleLocally = alt > -2 || altC1 > 0 || altC4 > 0;
      const sutakJd = visibleLocally ? c1Jd - 12 / 24 : undefined;
      events.push({
        kind: 'solar',
        phaseType: cls.phaseType,
        maxJdUtc: jdUtc,
        nptDate: jdToNptDate(jdUtc),
        nptTime: formatNptTime(jdUtc),
        moonLatDeg: Number(latDeg.toFixed(3)),
        nodeDistDeg: Number(nodeDist.toFixed(2)),
        magnitude: cls.magnitude,
        suryaMoonLatDeg: Number(suryaLat.toFixed(3)),
        suryaAgrees: Math.abs(suryaLat) <= 1.65,
        rule: 'New Moon syzygy (TT/ΔT) + Besselian gamma approximation (Meeus Ch. 47/54)',
        visibleLocally,
        bodyAltitudeDeg: Number(alt.toFixed(1)),
        contactStartNpt: formatNptTime(c1Jd),
        contactEndNpt: formatNptTime(c4Jd),
        contactStartJdUtc: c1Jd,
        contactEndJdUtc: c4Jd,
        c2JdUtc: c2Jd,
        c3JdUtc: c3Jd,
        sutakStartJdUtc: sutakJd,
        c2Npt: c2Jd ? formatNptTime(c2Jd) : undefined,
        c3Npt: c3Jd ? formatNptTime(c3Jd) : undefined,
        obscurationPct: cls.obscurationPct,
        gamma: cls.gamma,
        durationMinutes: cls.halfDurationMin * 2,
        sutakStartNpt: sutakJd ? formatNptTime(sutakJd) : undefined,
        sutakEndNpt: visibleLocally ? formatNptTime(c4Jd) : undefined,
        pathSample: cls.phaseType !== 'partial' ? approximateSolarPath(jdUtc, cls.halfDurationMin, cls.gamma) : undefined,
      });
    } else {
      const tropMoon = norm360(md.moonLongitude + md.ayanamsaDeg);
      const alt = bodyAltitudeAtObserver(tropMoon, latDeg, jdUtc, observer);
      const altC1 = bodyAltitudeAtObserver(tropMoon, latDeg, c1Jd, observer);
      const altC4 = bodyAltitudeAtObserver(tropMoon, latDeg, c4Jd, observer);
      // Classical Sutak Kaal: 9 hours before Lunar eclipse (total/partial visible locally at C1/Max/C4)
      const visibleLocally = (alt > -1 || altC1 > 0 || altC4 > 0) && cls.phaseType !== 'penumbral';
      const sutakJd = visibleLocally ? c1Jd - 9 / 24 : undefined;
      events.push({
        kind: 'lunar',
        phaseType: cls.phaseType,
        maxJdUtc: jdUtc,
        nptDate: jdToNptDate(jdUtc),
        nptTime: formatNptTime(jdUtc),
        moonLatDeg: Number(latDeg.toFixed(3)),
        nodeDistDeg: Number(nodeDist.toFixed(2)),
        magnitude: cls.magnitude,
        suryaMoonLatDeg: Number(suryaLat.toFixed(3)),
        suryaAgrees: Math.abs(suryaLat) <= 1.65,
        rule: 'Full Moon syzygy (TT/ΔT) vs Earth umbral/penumbral shadow cones (Meeus Ch. 54)',
        visibleLocally,
        bodyAltitudeDeg: Number(alt.toFixed(1)),
        contactStartNpt: formatNptTime(c1Jd),
        contactEndNpt: formatNptTime(c4Jd),
        contactStartJdUtc: c1Jd,
        contactEndJdUtc: c4Jd,
        c2JdUtc: c2Jd,
        c3JdUtc: c3Jd,
        sutakStartJdUtc: sutakJd,
        c2Npt: c2Jd ? formatNptTime(c2Jd) : undefined,
        c3Npt: c3Jd ? formatNptTime(c3Jd) : undefined,
        obscurationPct: cls.obscurationPct,
        gamma: cls.gamma,
        durationMinutes: cls.halfDurationMin * 2,
        sutakStartNpt: sutakJd ? formatNptTime(sutakJd) : undefined,
        sutakEndNpt: visibleLocally ? formatNptTime(c4Jd) : undefined,
      });
    }
  }

  return events;
}

export interface EclipseVisibilityMap {
  kind: EclipseEvent['kind'];
  phaseType: EclipseEvent['phaseType'];
  subPointLatDeg: number;
  subPointLonDeg: number;
  visibleHemispherePoly: Array<{ latDeg: number; lonDeg: number }>;
  centralPath: Array<{ latDeg: number; lonDeg: number; utcTime: string }>;
}

/**
 * Compute the global offline visibility footprint (sub-solar / sub-lunar point
 * at maximum eclipse and illuminated/visible hemisphere contour) for mapping.
 */
export function computeEclipseVisibilityMap(eclipse: EclipseEvent): EclipseVisibilityMap {
  const jd = eclipse.maxJdUtc;
  const md = computeModernDrik(jd);
  const { trueObliquityDeg } = computeNutationAndObliquity(jd);
  const eps = trueObliquityDeg * DEG_TO_RAD;
  const tropLonDeg =
    eclipse.kind === 'solar'
      ? norm360(md.sunLongitude + md.ayanamsaDeg)
      : norm360(md.moonLongitude + md.ayanamsaDeg);
  const tropLatDeg = eclipse.kind === 'solar' ? 0 : eclipse.moonLatDeg;
  const lam = tropLonDeg * DEG_TO_RAD;
  const bet = tropLatDeg * DEG_TO_RAD;

  const decRad = Math.asin(
    Math.max(-1, Math.min(1, Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam)))
  );
  const raDeg =
    Math.atan2(
      Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps),
      Math.cos(lam)
    ) * RAD_TO_DEG;

  const t = (jd - 2451545.0) / 36525;
  const gmstDeg = norm360(
    280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t
  );
  const subPointLatDeg = Number((decRad * RAD_TO_DEG).toFixed(2));
  const subPointLonDeg = Number(signedDiffDeg(raDeg, gmstDeg).toFixed(2));

  // Sample great-circle terminator (altitude = 0°) around sub-point
  const visibleHemispherePoly: Array<{ latDeg: number; lonDeg: number }> = [];
  const phi0 = subPointLatDeg * DEG_TO_RAD;
  const lam0 = subPointLonDeg * DEG_TO_RAD;
  for (let az = 0; az <= 360; az += 5) {
    const theta = az * DEG_TO_RAD;
    const latRad = Math.asin(Math.max(-1, Math.min(1, Math.cos(phi0) * Math.cos(theta))));
    const lonRad =
      lam0 + Math.atan2(Math.sin(theta), -Math.sin(phi0) * Math.cos(theta));
    visibleHemispherePoly.push({
      latDeg: Number((latRad * RAD_TO_DEG).toFixed(2)),
      lonDeg: Number(signedDiffDeg(lonRad * RAD_TO_DEG, 0).toFixed(2)),
    });
  }

  return {
    kind: eclipse.kind,
    phaseType: eclipse.phaseType,
    subPointLatDeg,
    subPointLonDeg,
    visibleHemispherePoly,
    centralPath: eclipse.pathSample ?? [],
  };
}

function jdToUtcMs(jd: number): number {
  return (jd - 2440587.5) * 86_400_000;
}

export interface UpcomingEclipseQuery {
  nowUtcMs?: number;
  observer?: ObserverLocation;
  kind?: EclipseEvent['kind'];
  phaseType?: EclipseEvent['phaseType'];
  visibleOnly?: boolean;
  maxSearchYears?: number;
}

/**
 * Find the next upcoming eclipse matching filter criteria (e.g., total lunar
 * eclipse visible from Nepal) starting at `nowUtcMs`.
 */
export function findUpcomingEclipse(query: UpcomingEclipseQuery = {}): EclipseEvent | null {
  const nowUtcMs = query.nowUtcMs ?? Date.now();
  const observer = query.observer ?? OBSERVER_PRESETS[0];
  const visibleOnly = query.visibleOnly ?? true;
  const maxYears = Math.max(1, Math.min(20, Math.round(query.maxSearchYears ?? 12)));
  const startYear = new Date(nowUtcMs).getUTCFullYear();

  for (let yr = startYear; yr <= startYear + maxYears; yr++) {
    const events = findEclipsesInYear(yr, observer);
    for (const ev of events) {
      if (query.kind && ev.kind !== query.kind) continue;
      if (query.phaseType && ev.phaseType !== query.phaseType) continue;
      if (visibleOnly && !ev.visibleLocally) continue;
      const endJd = ev.contactEndJdUtc ?? ev.maxJdUtc + ev.durationMinutes / 2880;
      if (jdToUtcMs(endJd) >= nowUtcMs - 60_000) {
        return ev;
      }
    }
  }
  return null;
}

export type EclipseCountdownStage =
  | 'upcoming'
  | 'sutak-active'
  | 'partial'
  | 'totality'
  | 'completed';

export interface EclipseCountdownState {
  stage: EclipseCountdownStage;
  targetName: string;
  targetNameNe: string;
  targetUtcMs: number;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  eclipseProgressPct: number;
  shouldNotify: boolean;
  alertKey: string;
  notifyTitle: string;
  notifyBody: string;
  notifyTitleNe: string;
  notifyBodyNe: string;
}

/**
 * Compute real-time countdown fields (`DD:HH:MM:SS`), phase stage, progress,
 * and browser-notification trigger state for an eclipse event.
 */
export function evaluateEclipseCountdown(
  event: EclipseEvent,
  nowUtcMs: number,
  leadMinutes = 60,
  firedKeys: ReadonlySet<string> = new Set()
): EclipseCountdownState {
  const halfSpanDays = Math.max(1 / 48, event.durationMinutes / 2880);
  const c1Ms = jdToUtcMs(event.contactStartJdUtc ?? event.maxJdUtc - halfSpanDays);
  const c4Ms = jdToUtcMs(event.contactEndJdUtc ?? event.maxJdUtc + halfSpanDays);
  const maxMs = jdToUtcMs(event.maxJdUtc);
  const c2Ms = event.c2JdUtc ? jdToUtcMs(event.c2JdUtc) : undefined;
  const c3Ms = event.c3JdUtc ? jdToUtcMs(event.c3JdUtc) : undefined;
  const sutakMs = event.sutakStartJdUtc
    ? jdToUtcMs(event.sutakStartJdUtc)
    : c1Ms - (event.kind === 'solar' ? 12 : 9) * 3_600_000;

  let stage: EclipseCountdownStage = 'upcoming';
  let targetName = 'First Contact (C1)';
  let targetNameNe = 'प्रथम स्पर्श (C1)';
  let targetUtcMs = c1Ms;

  if (nowUtcMs > c4Ms) {
    stage = 'completed';
    targetName = 'Eclipse Ended (C4)';
    targetNameNe = 'ग्रहण मोक्ष (C4)';
    targetUtcMs = c4Ms;
  } else if (c2Ms !== undefined && c3Ms !== undefined && nowUtcMs >= c2Ms && nowUtcMs <= c3Ms) {
    stage = 'totality';
    targetName = nowUtcMs < maxMs ? 'Maximum Eclipse' : 'Totality Ends (C3)';
    targetNameNe = nowUtcMs < maxMs ? 'मध्य ग्रहण' : 'खग्रास समाप्त (C3)';
    targetUtcMs = nowUtcMs < maxMs ? maxMs : c3Ms;
  } else if (nowUtcMs >= c1Ms && nowUtcMs <= c4Ms) {
    stage = 'partial';
    if (c2Ms !== undefined && nowUtcMs < c2Ms) {
      targetName = 'Totality Starts (C2)';
      targetNameNe = 'खग्रास आरम्भ (C2)';
      targetUtcMs = c2Ms;
    } else {
      targetName = 'Eclipse Ends (C4)';
      targetNameNe = 'ग्रहण मोक्ष (C4)';
      targetUtcMs = c4Ms;
    }
  } else if (event.visibleLocally && nowUtcMs >= sutakMs && nowUtcMs < c1Ms) {
    stage = 'sutak-active';
    targetName = 'First Contact (C1)';
    targetNameNe = 'सूतक चालु · प्रथम स्पर्श (C1)';
    targetUtcMs = c1Ms;
  }

  const remainingMs = Math.max(0, targetUtcMs - nowUtcMs);
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const eclipseProgressPct =
    nowUtcMs <= c1Ms
      ? 0
      : nowUtcMs >= c4Ms
        ? 100
        : Number((((nowUtcMs - c1Ms) / Math.max(1, c4Ms - c1Ms)) * 100).toFixed(1));

  // Trigger check: exact lead window before C1, Sutak onset, or Totality C2 onset
  const clampedLead = Math.max(1, Math.min(720, Math.round(leadMinutes)));
  const minUntilC1 = (c1Ms - nowUtcMs) / 60_000;
  const minUntilSutak = (sutakMs - nowUtcMs) / 60_000;
  const minUntilC2 = c2Ms !== undefined ? (c2Ms - nowUtcMs) / 60_000 : Infinity;

  let triggerKind: 'c2' | 'c1' | 'sutak' | null = null;
  if (minUntilC2 <= 5 && minUntilC2 >= -2) {
    triggerKind = 'c2';
  } else if (minUntilC1 <= clampedLead && minUntilC1 >= -2) {
    triggerKind = 'c1';
  } else if (event.visibleLocally && minUntilSutak <= 5 && minUntilSutak >= -2) {
    triggerKind = 'sutak';
  }

  const dStr = `${event.nptDate.year}-${String(event.nptDate.month).padStart(2, '0')}-${String(event.nptDate.day).padStart(2, '0')}`;
  const alertKey = `eclipse:${event.kind}:${event.phaseType}:${dStr}:${triggerKind ?? 'none'}:${clampedLead}`;
  const shouldNotify = triggerKind !== null && !firedKeys.has(alertKey);

  const labelType = `${event.phaseType === 'total' ? 'Total' : event.phaseType} ${event.kind === 'lunar' ? 'Lunar' : 'Solar'} Eclipse`;
  const labelTypeNe = `${event.phaseType === 'total' ? 'खग्रास' : ''} ${event.kind === 'lunar' ? 'चन्द्र ग्रहण' : 'सूर्य ग्रहण'}`.trim();

  let notifyTitle = `nMiti · ${labelType}`;
  let notifyBody = `${dStr} · Max ${event.nptTime} NPT · C1 ${event.contactStartNpt ?? '--'}`;
  let notifyTitleNe = `एनमिति · ${labelTypeNe}`;
  let notifyBodyNe = `${dStr} · मध्य ${event.nptTime} NPT · स्पर्श ${event.contactStartNpt ?? '--'}`;

  if (triggerKind === 'c2') {
    notifyTitle = `Totality Begins Soon · ${labelType}`;
    notifyBody = `C2 Totality at ${event.c2Npt ?? event.nptTime} NPT · Peak ${event.nptTime} NPT`;
    notifyTitleNe = `खग्रास आरम्भ · ${labelTypeNe}`;
    notifyBodyNe = `खग्रास समय ${event.c2Npt ?? event.nptTime} NPT · मध्य ${event.nptTime} NPT`;
  } else if (triggerKind === 'sutak') {
    notifyTitle = `Sutak Kaal Begins · ${labelType}`;
    notifyBody = `Sutak window ${event.sutakStartNpt ?? ''}–${event.sutakEndNpt ?? ''} NPT`;
    notifyTitleNe = `सूतक काल आरम्भ · ${labelTypeNe}`;
    notifyBodyNe = `सूतक अवधि ${event.sutakStartNpt ?? ''}–${event.sutakEndNpt ?? ''} NPT`;
  } else if (triggerKind === 'c1') {
    notifyTitle = `${labelType} Approaching (C1 in ≤${clampedLead}m)`;
    notifyBody = `First contact C1 at ${event.contactStartNpt ?? event.nptTime} NPT`;
    notifyTitleNe = `${labelTypeNe} नजिकिँदै (स्पर्श ≤${clampedLead} मिनेट)`;
    notifyBodyNe = `प्रथम स्पर्श ${event.contactStartNpt ?? event.nptTime} NPT`;
  }

  return {
    stage,
    targetName,
    targetNameNe,
    targetUtcMs,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    eclipseProgressPct,
    shouldNotify,
    alertKey,
    notifyTitle,
    notifyBody,
    notifyTitleNe,
    notifyBodyNe,
  };
}



/**
 * Planetary phenomena engine: Combustion (Asta / Maudhya), Heliacal Rise/Set
 * (Udayasta — governing Nepal Bibaha/Bratabandha lagan blackouts), Planetary
 * War (Graha Yuddha), and exact Gochara Rashi/Nakshatra ingress finder.
 *
 * Pure zero-dependency calculation across all 3 profiles.
 *
 * @module phenomena
 */

import { addAdDays, formatNptTime, gregorianToJd, jdToNptDate, signedDiffDeg } from './astronomy';
import { adToBs, getBsYearEntry } from './conversion';
import { computeAllGrahas, GRAHA_NAMES_NE } from './ephemeris';
import type {
  CalendarProfile,
  CombustionReport,
  GocharaIngress,
  GrahaId,
  GrahaYuddhaEvent,
  UdayastaWindow,
} from './types';

const COMBUST_ORBS: Partial<Record<GrahaId, { direct: number; retro: number }>> = {
  Moon: { direct: 12, retro: 12 },
  Mars: { direct: 17, retro: 17 },
  Mercury: { direct: 14, retro: 12 },
  Jupiter: { direct: 11, retro: 11 },
  Venus: { direct: 10, retro: 8 },
  Saturn: { direct: 15, retro: 15 },
};

const TARA_PLANETS: readonly GrahaId[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

/**
 * Current combustion (Asta / Udaya) status of all planets at `jdUtc`.
 */
export function getCombustionStatuses(
  jdUtc: number,
  profile: CalendarProfile = 'Surya-Nepal'
): CombustionReport[] {
  const { grahas } = computeAllGrahas(jdUtc, profile);
  const sun = grahas.find((g) => g.id === 'Sun')!;
  const reports: CombustionReport[] = [];

  for (const g of grahas) {
    const orbSpec = COMBUST_ORBS[g.id];
    if (!orbSpec) continue;
    const elong = Math.abs(signedDiffDeg(g.siderealLonDeg, sun.siderealLonDeg));
    const orb = g.isRetrograde ? orbSpec.retro : orbSpec.direct;
    const isCombust = elong <= orb;
    reports.push({
      id: g.id,
      nameNe: GRAHA_NAMES_NE[g.id],
      elongationFromSunDeg: Number(elong.toFixed(2)),
      orbDeg: orb,
      isCombust,
      isRetrograde: g.isRetrograde,
      statusLabel: isCombust ? 'Asta (Combust)' : 'Udaya (Visible)',
    });
  }
  return reports;
}

/**
 * Find exact heliacal setting (Asta) and rising (Udaya) transitions across a BS year.
 * Defaults to Jupiter & Venus (the two classical luminaries governing Nepal
 * marriage/upanayana blackout periods), or any subset of classical Tara planets.
 */
export function findUdayastaEvents(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal',
  planets: readonly GrahaId[] = ['Jupiter', 'Venus', 'Saturn', 'Mars', 'Mercury']
): UdayastaWindow[] {
  const entry = getBsYearEntry(bsYear, profile);
  const startJd = gregorianToJd(entry.startAD.year, entry.startAD.month, entry.startAD.day, 0);
  const endAd = addAdDays(entry.startAD, entry.totalDays);
  const endJd = gregorianToJd(endAd.year, endAd.month, endAd.day, 0);
  const events: UdayastaWindow[] = [];

  const sampleCombust = (jd: number, id: GrahaId) => {
    const { grahas } = computeAllGrahas(jd, profile);
    const sun = grahas.find((g) => g.id === 'Sun')!;
    const p = grahas.find((g) => g.id === id)!;
    const orbSpec = COMBUST_ORBS[id]!;
    const elong = Math.abs(signedDiffDeg(p.siderealLonDeg, sun.siderealLonDeg));
    const orb = p.isRetrograde ? orbSpec.retro : orbSpec.direct;
    return { isCombust: elong <= orb, elong };
  };

  for (const id of planets) {
    if (!COMBUST_ORBS[id]) continue;
    let prevJd = startJd;
    let prev = sampleCombust(prevJd, id);
    for (let jd = startJd + 1; jd <= endJd; jd += 1) {
      const curr = sampleCombust(jd, id);
      if (curr.isCombust !== prev.isCombust) {
        // Binary search to ~2 minutes
        let lo = prevJd;
        let hi = jd;
        for (let i = 0; i < 12; i++) {
          const mid = (lo + hi) / 2;
          if (sampleCombust(mid, id).isCombust === prev.isCombust) lo = mid;
          else hi = mid;
        }
        const hitJd = (lo + hi) / 2;
        const ad = jdToNptDate(hitJd);
        events.push({
          id,
          nameNe: GRAHA_NAMES_NE[id],
          event: curr.isCombust ? 'Asta (Set)' : 'Udaya (Rise)',
          jdUtc: hitJd,
          ad,
          bs: adToBs(ad, profile),
          nptTime: formatNptTime(hitJd),
          elongationDeg: Number(sampleCombust(hitJd, id).elong.toFixed(2)),
        });
      }
      prevJd = jd;
      prev = curr;
    }
  }

  return events.sort((a, b) => a.jdUtc - b.jdUtc);
}

/**
 * Detect classical Planetary Wars (Graha Yuddha): two non-luminary Tara planets
 * passing within 1° of ecliptic longitude. Winner is the planet with higher
 * (more northerly) ecliptic latitude per Surya Siddhanta Ch. 7.
 */
export function findGrahaYuddhaEvents(
  bsYear: number,
  profile: CalendarProfile = 'Surya-Nepal'
): GrahaYuddhaEvent[] {
  const entry = getBsYearEntry(bsYear, profile);
  const startJd = gregorianToJd(entry.startAD.year, entry.startAD.month, entry.startAD.day, 0);
  const endJd = startJd + entry.totalDays;
  const events: GrahaYuddhaEvent[] = [];
  const activeCooldown = new Map<string, number>();

  for (let jd = startJd; jd <= endJd; jd += 0.5) {
    const { grahas } = computeAllGrahas(jd, profile);
    const tara = grahas.filter((g) => TARA_PLANETS.includes(g.id));
    for (let i = 0; i < tara.length; i++) {
      for (let j = i + 1; j < tara.length; j++) {
        const a = tara[i];
        const b = tara[j];
        const sep = Math.abs(signedDiffDeg(a.siderealLonDeg, b.siderealLonDeg));
        if (sep < 1.0) {
          const pairKey = `${a.id}:${b.id}`;
          const last = activeCooldown.get(pairKey) ?? -1e9;
          if (jd - last < 15) continue;

          // Refine closest approach within ±1 day
          let bestJd = jd;
          let bestSep = sep;
          for (let off = -1; off <= 1; off += 0.05) {
            const g2 = computeAllGrahas(jd + off, profile).grahas;
            const pA = g2.find((x) => x.id === a.id)!;
            const pB = g2.find((x) => x.id === b.id)!;
            const s2 = Math.abs(signedDiffDeg(pA.siderealLonDeg, pB.siderealLonDeg));
            if (s2 < bestSep) {
              bestSep = s2;
              bestJd = jd + off;
            }
          }
          const gBest = computeAllGrahas(bestJd, profile).grahas;
          const bA = gBest.find((x) => x.id === a.id)!;
          const bB = gBest.find((x) => x.id === b.id)!;
          const winner = bA.eclipticLatDeg >= bB.eclipticLatDeg ? bA.id : bB.id;
          const ad = jdToNptDate(bestJd);
          events.push({
            planetA: bA.id,
            planetB: bB.id,
            jdUtc: bestJd,
            ad,
            bs: adToBs(ad, profile),
            separationDeg: Number(bestSep.toFixed(3)),
            winner,
            note: `${winner} north (β ${bA.eclipticLatDeg.toFixed(2)}° vs ${bB.eclipticLatDeg.toFixed(2)}°)`,
          });
          activeCooldown.set(pairKey, jd);
        }
      }
    }
  }

  return events.sort((a, b) => a.jdUtc - b.jdUtc);
}

/**
 * Find exact Gochara sign (Rashi) or Nakshatra ingresses for a planet across a BS year.
 */
export function findGocharaIngresses(
  bsYear: number,
  planet: GrahaId = 'Jupiter',
  profile: CalendarProfile = 'Surya-Nepal',
  kind: 'rashi' | 'nakshatra' = 'rashi'
): GocharaIngress[] {
  const entry = getBsYearEntry(bsYear, profile);
  const startJd = gregorianToJd(entry.startAD.year, entry.startAD.month, entry.startAD.day, 0);
  const endJd = startJd + entry.totalDays;
  const stepDays = planet === 'Moon' ? 0.25 : 1;
  const out: GocharaIngress[] = [];

  const sample = (jd: number) => {
    const g = computeAllGrahas(jd, profile).grahas.find((x) => x.id === planet)!;
    return kind === 'rashi'
      ? { index: g.rashi.index, name: g.rashi.name }
      : { index: g.nakshatra.index, name: g.nakshatra.name };
  };

  let prevJd = startJd;
  let prev = sample(prevJd);
  for (let jd = startJd + stepDays; jd <= endJd; jd += stepDays) {
    const curr = sample(jd);
    if (curr.index !== prev.index) {
      let lo = prevJd;
      let hi = jd;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        if (sample(mid).index === prev.index) lo = mid;
        else hi = mid;
      }
      const hitJd = (lo + hi) / 2;
      const ad = jdToNptDate(hitJd);
      out.push({
        planet,
        kind,
        fromName: prev.name,
        toName: curr.name,
        toIndex: curr.index,
        jdUtc: hitJd,
        ad,
        bs: adToBs(ad, profile),
        nptTime: formatNptTime(hitJd),
      });
    }
    prevJd = jd;
    prev = curr;
  }

  return out;
}

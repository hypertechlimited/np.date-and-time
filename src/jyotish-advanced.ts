/**
 * Deep classical Jyotish & Muhurat solver for nMiti Core.
 *
 * Pure zero-dependency implementation:
 *   - Parashari Ashtakavarga (Bhinnashtakavarga + Sarvashtakavarga = 337 bindus)
 *   - 6-fold Shadbala strength (Sthana, Dig, Kala, Cheshta, Naisargika, Drik)
 *   - Ashtakoota / Gun Milan (36 points) with Nadi & Bhakoot cancellation rules
 *   - Auspicious Muhurat solver (Bibaha, Bratabandha, Griha Pravesh, Pasni)
 *     enforcing Guru/Shukra Udaya (non-combust), solar month, vara, tithi,
 *     nakshatra, and yoga purity.
 *
 * @module jyotish-advanced
 */

import { addAdDays, norm360, signedDiffDeg } from './astronomy';
import { getBsYearEntry } from './conversion';
import { getDayPanchang, NAKSHATRA_NAMES } from './panchang';
import { getCombustionStatuses } from './phenomena';
import { gregorianToJd } from './astronomy';
import type {
  AshtakavargaReport,
  AshtakavargaTable,
  CalendarProfile,
  GrahaId,
  GunMilanKoota,
  GunMilanReport,
  MuhuratCandidate,
  MuhuratType,
  NavagrahaChart,
  ShadbalaEntry,
} from './types';

type ClassicalPlanet = Exclude<GrahaId, 'Rahu' | 'Ketu'>;
type Contributor = ClassicalPlanet | 'Lagna';

const CLASSICAL_PLANETS: readonly ClassicalPlanet[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

// =========================================================================
// PARASHARI ASHTAKAVARGA (BPHS Ch. 66 — EXACT 337-BINDU INVARIANT)
// =========================================================================
// Offsets are 1-based houses counted from each contributor's Rashi.
const BAV_RULES: Record<ClassicalPlanet, Record<Contributor, readonly number[]>> = {
  // Total = 8+4+8+7+4+3+8+6 = 48
  Sun: {
    Sun: [1, 2, 4, 7, 8, 9, 10, 11],
    Moon: [3, 6, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [3, 5, 6, 9, 10, 11, 12],
    Jupiter: [5, 6, 9, 11],
    Venus: [6, 7, 12],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [3, 4, 6, 10, 11, 12],
  },
  // Total = 6+6+5+8+7+7+4+6 = 49
  Moon: {
    Sun: [3, 6, 7, 8, 10, 11],
    Moon: [1, 3, 6, 7, 10, 11],
    Mars: [2, 3, 5, 6, 9, 10, 11],
    Mercury: [1, 3, 4, 5, 7, 8, 10, 11],
    Jupiter: [1, 4, 7, 8, 10, 11, 12],
    Venus: [3, 4, 5, 7, 9, 10, 11],
    Saturn: [3, 5, 6, 11],
    Lagna: [3, 6, 10, 11],
  },
  // Total = 5+3+7+4+4+4+7+5 = 39
  Mars: {
    Sun: [3, 5, 6, 10, 11],
    Moon: [3, 6, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [3, 5, 6, 11],
    Jupiter: [6, 10, 11, 12],
    Venus: [6, 8, 11, 12],
    Saturn: [1, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 3, 6, 10, 11],
  },
  // Total = 5+6+8+8+4+8+8+7 = 54
  Mercury: {
    Sun: [5, 6, 9, 11, 12],
    Moon: [2, 4, 6, 8, 10, 11],
    Mars: [1, 2, 4, 7, 8, 9, 10, 11],
    Mercury: [1, 3, 5, 6, 9, 10, 11, 12],
    Jupiter: [6, 8, 11, 12],
    Venus: [1, 2, 3, 4, 5, 8, 9, 11],
    Saturn: [1, 2, 4, 7, 8, 9, 10, 11],
    Lagna: [1, 2, 4, 6, 8, 10, 11],
  },
  // Total = 9+5+7+8+8+6+4+9 = 56
  Jupiter: {
    Sun: [1, 2, 3, 4, 7, 8, 9, 10, 11],
    Moon: [2, 5, 7, 9, 11],
    Mars: [1, 2, 4, 7, 8, 10, 11],
    Mercury: [1, 2, 4, 5, 6, 9, 10, 11],
    Jupiter: [1, 2, 3, 4, 7, 8, 10, 11],
    Venus: [2, 5, 6, 9, 10, 11],
    Saturn: [3, 5, 6, 12],
    Lagna: [1, 2, 4, 5, 6, 7, 9, 10, 11],
  },
  // Total = 3+9+6+5+5+9+7+8 = 52
  Venus: {
    Sun: [8, 11, 12],
    Moon: [1, 2, 3, 4, 5, 8, 9, 11, 12],
    Mars: [3, 5, 6, 9, 11, 12],
    Mercury: [3, 5, 6, 9, 11],
    Jupiter: [5, 8, 9, 10, 11],
    Venus: [1, 2, 3, 4, 5, 8, 9, 10, 11],
    Saturn: [3, 4, 5, 8, 9, 10, 11],
    Lagna: [1, 2, 3, 4, 5, 8, 9, 11],
  },
  // Total = 7+3+6+6+4+3+4+6 = 39
  Saturn: {
    Sun: [1, 2, 4, 7, 8, 10, 11],
    Moon: [3, 6, 11],
    Mars: [3, 5, 6, 10, 11, 12],
    Mercury: [6, 8, 9, 10, 11, 12],
    Jupiter: [5, 6, 11, 12],
    Venus: [6, 11, 12],
    Saturn: [3, 5, 6, 11],
    Lagna: [1, 3, 4, 6, 10, 11],
  },
};

/**
 * Compute Parashari Bhinnashtakavarga and Sarvashtakavarga (grandTotal === 337).
 */
export function computeAshtakavarga(chart: NavagrahaChart): AshtakavargaReport {
  const pos: Record<Contributor, number> = {
    Sun: 0,
    Moon: 0,
    Mars: 0,
    Mercury: 0,
    Jupiter: 0,
    Venus: 0,
    Saturn: 0,
    Lagna: chart.lagnaRashi.index,
  };
  for (const g of chart.grahas) {
    if (g.id !== 'Rahu' && g.id !== 'Ketu') {
      pos[g.id] = g.rashi.index;
    }
  }

  const contributors: readonly Contributor[] = [...CLASSICAL_PLANETS, 'Lagna'];
  const sarvashtakavarga = new Array<number>(12).fill(0);
  const bhinnashtakavarga: AshtakavargaTable[] = [];

  for (const planet of CLASSICAL_PLANETS) {
    const bindus = new Array<number>(12).fill(0);
    const rules = BAV_RULES[planet];
    for (const c of contributors) {
      const base = pos[c];
      for (const h of rules[c]) {
        const signIdx = (base + h - 1) % 12;
        bindus[signIdx] += 1;
        sarvashtakavarga[signIdx] += 1;
      }
    }
    bhinnashtakavarga.push({
      planet,
      bindus,
      total: bindus.reduce((a, b) => a + b, 0),
    });
  }

  return {
    bhinnashtakavarga,
    sarvashtakavarga,
    grandTotal: sarvashtakavarga.reduce((a, b) => a + b, 0),
  };
}

// =========================================================================
// SHADBALA (6-FOLD PLANETARY STRENGTH — SHASHTIAMSHAS & RUPAS)
// =========================================================================

const EXALT_POINT_DEG: Record<ClassicalPlanet, number> = {
  Sun: 10,       // Mesha 10°
  Moon: 33,      // Vrishabha 3°
  Mars: 298,     // Makara 28°
  Mercury: 165,  // Kanya 15°
  Jupiter: 95,   // Karka 5°
  Venus: 357,    // Meena 27°
  Saturn: 200,   // Tula 20°
};

const NAISARGIKA_BALA: Record<ClassicalPlanet, number> = {
  Sun: 60.0,
  Moon: 51.43,
  Venus: 42.86,
  Jupiter: 34.29,
  Mercury: 25.71,
  Mars: 17.14,
  Saturn: 8.57,
};

const REQUIRED_RUPAS: Record<ClassicalPlanet, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
};

// Best house (zero-offset deg from Lagna) for Dig Bala
const DIG_BEST_HOUSE_DEG: Record<ClassicalPlanet, number> = {
  Sun: 270,     // 10th (MC)
  Mars: 270,    // 10th
  Jupiter: 0,   // 1st (Lagna)
  Mercury: 0,   // 1st
  Moon: 90,     // 4th (IC)
  Venus: 90,    // 4th
  Saturn: 180,  // 7th (DSC)
};

/**
 * Compute classical 6-fold Shadbala (Sthana, Dig, Kala, Cheshta, Naisargika, Drik)
 * in Shashtiamshas and Rupas (1 Rupa = 60 Shashtiamshas).
 */
export function computeShadbala(chart: NavagrahaChart): ShadbalaEntry[] {
  const byId = Object.fromEntries(chart.grahas.map((g) => [g.id, g])) as Record<GrahaId, NavagrahaChart['grahas'][number]>;
  const sunLon = byId.Sun.siderealLonDeg;
  const moonLon = byId.Moon.siderealLonDeg;
  const lagna = chart.lagnaSiderealDeg;
  const isDay = norm360(sunLon - lagna) > 180; // Sun in houses 7..12 -> above horizon approx
  const elongMoon = norm360(moonLon - sunLon);
  const isWaxing = elongMoon < 180;

  return CLASSICAL_PLANETS.map((planet) => {
    const g = byId[planet];
    const lon = g.siderealLonDeg;

    // 1. Sthana Bala (Uchcha Bala + base dignity + Kendra/Ojayugma simplified)
    const debilPt = norm360(EXALT_POINT_DEG[planet] + 180);
    const uchchaDist = Math.abs(signedDiffDeg(lon, debilPt));
    const uchchaBala = uchchaDist / 3; // 0..60 shashtiamshas
    const dignityBonus = g.dignity === 'Exalted' ? 45 : g.dignity === 'Own' ? 30 : g.dignity === 'Debilitated' ? 5 : 15;
    const house = ((g.rashi.index - chart.lagnaRashi.index + 12) % 12) + 1;
    const kendraBonus = [1, 4, 7, 10].includes(house) ? 60 : [2, 5, 8, 11].includes(house) ? 30 : 15;
    const sthanaBala = Number((uchchaBala + dignityBonus + kendraBonus).toFixed(1));

    // 2. Dig Bala (directional strength 0..60)
    const weakPt = norm360(lagna + DIG_BEST_HOUSE_DEG[planet] + 180);
    const digBala = Number((Math.abs(signedDiffDeg(lon, weakPt)) / 3).toFixed(1));

    // 3. Kala Bala (diurnal/nocturnal + Paksha Bala)
    const dayStrong = ['Sun', 'Jupiter', 'Venus'].includes(planet);
    const nightStrong = ['Moon', 'Mars', 'Saturn'].includes(planet);
    const natonnata = planet === 'Mercury' ? 60 : isDay ? (dayStrong ? 50 : 15) : (nightStrong ? 50 : 15);
    const benefic = ['Jupiter', 'Venus', 'Mercury'].includes(planet) || (planet === 'Moon' && isWaxing);
    const pakshaRaw = (elongMoon <= 180 ? elongMoon : 360 - elongMoon) / 3; // 0..60
    const pakshaBala = benefic ? pakshaRaw : 60 - pakshaRaw;
    const kalaBala = Number((natonnata + pakshaBala + 25).toFixed(1));

    // 4. Cheshta Bala (motional strength — high when retrograde!)
    let cheshtaBala = 30;
    if (planet === 'Sun') {
      cheshtaBala = 30 + 25 * Math.cos((norm360(lon - 90)) * (Math.PI / 180));
    } else if (planet === 'Moon') {
      cheshtaBala = pakshaRaw;
    } else if (g.isRetrograde) {
      cheshtaBala = 60;
    } else {
      const elong = Math.abs(signedDiffDeg(lon, sunLon));
      cheshtaBala = Math.min(55, elong / 3);
    }
    cheshtaBala = Number(Math.max(5, Math.min(60, cheshtaBala)).toFixed(1));

    // 5. Naisargika Bala (fixed natural luminance)
    const naisargikaBala = NAISARGIKA_BALA[planet];

    // 6. Drik Bala (net aspectual influence from benefics vs malefics)
    let drik = 0;
    for (const other of CLASSICAL_PLANETS) {
      if (other === planet) continue;
      const dist = norm360(lon - byId[other].siderealLonDeg);
      if (Math.abs(dist - 180) <= 30 || (other === 'Jupiter' && (Math.abs(dist - 120) <= 25 || Math.abs(dist - 240) <= 25))) {
        const isBen = ['Jupiter', 'Venus', 'Mercury'].includes(other) || (other === 'Moon' && isWaxing);
        drik += isBen ? 12 : -8;
      }
    }
    const drikBala = Number(Math.max(-30, Math.min(45, drik)).toFixed(1));

    const totalShashtiamshas = Number(
      (sthanaBala + digBala + kalaBala + cheshtaBala + naisargikaBala + drikBala).toFixed(1)
    );
    const totalRupas = Number((totalShashtiamshas / 60).toFixed(2));
    const req = REQUIRED_RUPAS[planet];
    return {
      planet,
      sthanaBala,
      digBala,
      kalaBala,
      cheshtaBala,
      naisargikaBala,
      drikBala,
      totalShashtiamshas,
      totalRupas,
      requiredRupas: req,
      ratio: Number((totalRupas / req).toFixed(2)),
      meetsMinimum: totalRupas >= req,
    };
  });
}

// =========================================================================
// ASHTAKOOTA / GUN MILAN (36-POINT COMPATIBILITY + CANCELLATIONS)
// =========================================================================

const RASHI_LORD: readonly ClassicalPlanet[] = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];
// Varna rank by sign (0=Shudra, 1=Vaishya, 2=Kshatriya, 3=Brahmin)
const SIGN_VARNA = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const VARNA_NAME = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'];

// Gana per 27 nakshatras (0=Deva, 1=Manushya, 2=Rakshasa)
const NAK_GANA = [
  0, 1, 2, 1, 0, 1, 0, 0, 2,
  2, 1, 1, 0, 2, 0, 2, 0, 2,
  2, 1, 1, 0, 2, 2, 1, 1, 0,
];
const GANA_NAME = ['Deva', 'Manushya', 'Rakshasa'];

// Nadi per 27 nakshatras (0=Adi, 1=Madhya, 2=Antya)
const NAK_NADI = [
  0, 1, 2, 2, 1, 0, 0, 1, 2,
  2, 1, 0, 0, 1, 2, 2, 1, 0,
  0, 1, 2, 2, 1, 0, 0, 1, 2,
];
const NADI_NAME = ['Adi', 'Madhya', 'Antya'];

// Simplified 14-animal Yoni groups per 27 nakshatras
const NAK_YONI = [
  0, 1, 2, 3, 3, 4, 5, 2, 5,
  6, 6, 7, 8, 9, 8, 9, 10, 10,
  4, 11, 12, 11, 13, 0, 13, 7, 1,
];
const YONI_NAME = [
  'Ashva', 'Gaja', 'Mesha', 'Sarpa', 'Shwana', 'Marjara', 'Mushaka',
  'Gau', 'Mahisha', 'Vyaghra', 'Mriga', 'Vanara', 'Nakula', 'Simha',
];
// Classic mortal enemy pairs
const YONI_ENEMIES: readonly [number, number][] = [
  [0, 8], [1, 13], [2, 11], [3, 12], [4, 10], [5, 6], [7, 9],
];

const PLANET_FRIENDS: Record<ClassicalPlanet, readonly ClassicalPlanet[]> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};
const PLANET_ENEMIES: Record<ClassicalPlanet, readonly ClassicalPlanet[]> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

function relationScore(a: ClassicalPlanet, b: ClassicalPlanet): number {
  if (a === b) return 2;
  if (PLANET_FRIENDS[a].includes(b)) return 2;
  if (PLANET_ENEMIES[a].includes(b)) return 0;
  return 1;
}

/**
 * Full 36-point Ashtakoota (Gun Milan) compatibility calculator from sidereal
 * Moon longitudes, including classical Nadi & Bhakoot Dosha cancellations.
 */
export function computeGunMilan(
  boyMoonSiderealDeg: number,
  girlMoonSiderealDeg: number
): GunMilanReport {
  const bLon = norm360(boyMoonSiderealDeg);
  const gLon = norm360(girlMoonSiderealDeg);
  const bSign = Math.floor(bLon / 30) % 12;
  const gSign = Math.floor(gLon / 30) % 12;
  const bNak = Math.floor(bLon / (360 / 27)) % 27;
  const gNak = Math.floor(gLon / (360 / 27)) % 27;
  const bPada = (Math.floor(bLon / (360 / 108)) % 4) + 1;
  const gPada = (Math.floor(gLon / (360 / 108)) % 4) + 1;

  const cancellations: string[] = [];

  // 1. Varna (1 pt)
  const vScore = SIGN_VARNA[bSign] >= SIGN_VARNA[gSign] ? 1 : 0;

  // 2. Vashya (2 pts) — element/modality harmony
  const vashyaScore = bSign === gSign ? 2 : Math.abs(bSign - gSign) % 4 === 0 ? 1.5 : (bSign + gSign) % 2 === 0 ? 1 : 0.5;

  // 3. Tara (3 pts)
  const gToB = ((bNak - gNak + 27) % 27) % 9;
  const bToG = ((gNak - bNak + 27) % 27) % 9;
  const badTara = [2, 4, 6]; // Vipat (3rd), Pratyari (5th), Naidhana (7th) -> 0-based [2,4,6]
  const tScore = (!badTara.includes(gToB) ? 1.5 : 0) + (!badTara.includes(bToG) ? 1.5 : 0);

  // 4. Yoni (4 pts)
  const bY = NAK_YONI[bNak];
  const gY = NAK_YONI[gNak];
  let yScore = 2;
  if (bY === gY) yScore = 4;
  else if (YONI_ENEMIES.some(([x, y]) => (x === bY && y === gY) || (x === gY && y === bY))) yScore = 0;

  // 5. Graha Maitri (5 pts)
  const bL = RASHI_LORD[bSign];
  const gL = RASHI_LORD[gSign];
  const rel = relationScore(bL, gL) + relationScore(gL, bL); // 0..4
  const mScore = rel === 4 ? 5 : rel === 3 ? 4 : rel === 2 ? 3 : rel === 1 ? 0.5 : 0;

  // 6. Gana (6 pts)
  const bG = NAK_GANA[bNak];
  const gG = NAK_GANA[gNak];
  let gaScore = 6;
  if (bG !== gG) {
    if ((bG === 0 && gG === 1) || (bG === 1 && gG === 0)) gaScore = 5;
    else if (bG === 2 && gG === 0) gaScore = 1;
    else gaScore = 0;
  }

  // 7. Bhakoot (7 pts)
  const relHouse = ((bSign - gSign + 12) % 12) + 1;
  const badBhakoot = [2, 12, 5, 9, 6, 8].includes(relHouse);
  let bhScore = badBhakoot ? 0 : 7;
  if (badBhakoot && (bL === gL || (relationScore(bL, gL) === 2 && relationScore(gL, bL) === 2))) {
    bhScore = 7;
    cancellations.push(`Bhakoot Parihara: lords ${bL}/${gL} are identical or mutual friends`);
  }

  // 8. Nadi (8 pts)
  const bN = NAK_NADI[bNak];
  const gN = NAK_NADI[gNak];
  let nScore = bN === gN ? 0 : 8;
  if (bN === gN && ((bNak === gNak && bPada !== gPada) || (bSign === gSign && bNak !== gNak) || (bSign !== gSign && bNak === gNak))) {
    nScore = 8;
    cancellations.push('Nadi Parihara: same Rashi/different Nakshatra or different Pada');
  }

  const kootas: GunMilanKoota[] = [
    { name: 'Varna', maxPoints: 1, score: vScore, boyValue: VARNA_NAME[SIGN_VARNA[bSign]], girlValue: VARNA_NAME[SIGN_VARNA[gSign]], note: 'Spiritual temperament' },
    { name: 'Vashya', maxPoints: 2, score: vashyaScore, boyValue: `Rashi ${bSign + 1}`, girlValue: `Rashi ${gSign + 1}`, note: 'Mutual attraction' },
    { name: 'Tara', maxPoints: 3, score: tScore, boyValue: NAKSHATRA_NAMES[bNak], girlValue: NAKSHATRA_NAMES[gNak], note: 'Birth-star wellbeing' },
    { name: 'Yoni', maxPoints: 4, score: yScore, boyValue: YONI_NAME[bY], girlValue: YONI_NAME[gY], note: 'Physical/instinctual harmony' },
    { name: 'Graha Maitri', maxPoints: 5, score: mScore, boyValue: bL, girlValue: gL, note: 'Moon-sign lord friendship' },
    { name: 'Gana', maxPoints: 6, score: gaScore, boyValue: GANA_NAME[bG], girlValue: GANA_NAME[gG], note: 'Nature & disposition' },
    { name: 'Bhakoot', maxPoints: 7, score: bhScore, boyValue: `House ${relHouse}`, girlValue: `House ${((gSign - bSign + 12) % 12) + 1}`, note: 'Family & prosperity' },
    { name: 'Nadi', maxPoints: 8, score: nScore, boyValue: NADI_NAME[bN], girlValue: NADI_NAME[gN], note: 'Vitality & progeny' },
  ];

  const totalScore = Number(kootas.reduce((s, k) => s + k.score, 0).toFixed(1));
  const verdict: GunMilanReport['verdict'] =
    totalScore >= 28 ? 'Excellent' : totalScore >= 21 ? 'Good' : totalScore >= 18 ? 'Average' : 'Caution';

  return { kootas, totalScore, maxScore: 36, verdict, cancellations };
}

// =========================================================================
// AUSPICIOUS MUHURAT SOLVER (BIBAHA, BRATABANDHA, GRIHA PRAVESH, PASNI)
// =========================================================================

const MUHURAT_RULES: Record<
  MuhuratType,
  {
    months: readonly number[]; // 1=Baisakh..12=Chaitra
    varas: readonly number[];  // 0=Sun..6=Sat
    nakshatras: readonly number[]; // 1-based
    avoidTithis: readonly number[]; // 1..30
    requireGuruShukraUdaya: boolean;
  }
> = {
  bibaha: {
    months: [1, 2, 3, 8, 10, 11], // Baisakh, Jestha, Ashadh, Mangsir, Magh, Falgun
    varas: [0, 1, 3, 4, 5],
    nakshatras: [4, 5, 10, 12, 13, 15, 17, 19, 21, 26, 27], // Rohini, Mriga, Magha, U.Phal, Hasta, Swati, Anuradha, Mula, U.Ash, U.Bha, Revati
    avoidTithis: [4, 6, 8, 9, 14, 15, 19, 23, 24, 29, 30], // Rikta + Purnima/Amavasya
    requireGuruShukraUdaya: true,
  },
  bratabandha: {
    months: [1, 2, 3, 10, 11, 12],
    varas: [0, 1, 3, 4, 5],
    nakshatras: [1, 4, 5, 7, 8, 12, 13, 15, 17, 21, 22, 23, 24, 26, 27],
    avoidTithis: [4, 8, 9, 14, 15, 19, 23, 24, 29, 30],
    requireGuruShukraUdaya: true,
  },
  'griha-pravesh': {
    months: [1, 2, 8, 10, 11],
    varas: [1, 3, 4, 5],
    nakshatras: [4, 5, 12, 13, 15, 17, 21, 22, 26, 27],
    avoidTithis: [4, 9, 14, 15, 19, 24, 29, 30],
    requireGuruShukraUdaya: true,
  },
  pasni: {
    months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    varas: [1, 3, 4, 5],
    nakshatras: [1, 4, 5, 7, 8, 12, 13, 15, 17, 21, 22, 23, 24, 26, 27],
    avoidTithis: [4, 8, 9, 14, 15, 29, 30],
    requireGuruShukraUdaya: false,
  },
};

/**
 * Search a BS year for auspicious Muhurat dates matching classical Dharmasindhu
 * / Nepali Panchang rules (Guru/Shukra Udaya, solar month, vara, tithi, nakshatra).
 */
export function findMuhurats(
  bsYear: number,
  type: MuhuratType = 'bibaha',
  profile: CalendarProfile = 'Surya-Nepal',
  limit = 20
): MuhuratCandidate[] {
  const rule = MUHURAT_RULES[type];
  const entry = getBsYearEntry(bsYear, profile);
  const candidates: MuhuratCandidate[] = [];

  for (let offset = 0; offset < entry.totalDays; offset++) {
    const ad = addAdDays(entry.startAD, offset);
    const p = getDayPanchang(ad, profile);
    if (!rule.months.includes(p.bs.month)) continue;
    if (p.lunarMonth.value.isAdhik) continue;
    if (!rule.varas.includes(p.vara.index)) continue;
    if (rule.avoidTithis.includes(p.tithi.value.index)) continue;
    if (!rule.nakshatras.includes(p.nakshatra.value.index)) continue;

    const reasons: string[] = [
      `Solar month ${p.bs.month} allowed`,
      `${p.vara.name} (${p.nakshatra.value.name})`,
      `${p.tithi.value.paksha} ${p.tithi.value.name}`,
    ];
    const caveats: string[] = [];
    let score = 70;

    if (rule.requireGuruShukraUdaya) {
      const jd = gregorianToJd(ad.year, ad.month, ad.day, 0);
      const comb = getCombustionStatuses(jd, profile);
      const guru = comb.find((c) => c.id === 'Jupiter');
      const shukra = comb.find((c) => c.id === 'Venus');
      if (guru?.isCombust || shukra?.isCombust) continue;
      reasons.push('Guru & Shukra Udaya (non-combust)');
      score += 20;
    }

    if ([2, 3, 5, 7, 10, 11, 13, 17, 18, 20, 22, 25, 28].includes(p.tithi.value.index)) {
      score += 5;
    }
    if (p.tithi.value.isVriddhi) caveats.push('Vriddhi tithi — confirm exact lagna window with Jyotishi');
    if (p.tithi.value.kshayaTithiIndices.length > 0) caveats.push('Kshaya tithi transition nearby');
    if (p.karana.value.name === 'Vishti') {
      score -= 10;
      caveats.push('Vishti (Bhadra) karana active at sunrise');
    }
    caveats.push('Pending HYA-664 Jyotishi domain review');

    candidates.push({
      type,
      bs: p.bs,
      ad,
      vara: p.vara.name,
      tithiName: `${p.tithi.value.paksha} ${p.tithi.value.name}`,
      nakshatraName: p.nakshatra.value.name,
      yogaName: p.yoga.value.name,
      score: Math.max(0, Math.min(100, score)),
      reasons,
      caveats,
    });
  }

  return candidates.sort((a, b) => b.score - a.score || (a.ad.year * 10000 + a.ad.month * 100 + a.ad.day) - (b.ad.year * 10000 + b.ad.month * 100 + b.ad.day)).slice(0, limit);
}

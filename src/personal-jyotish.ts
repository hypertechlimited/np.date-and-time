/**
 * Personal Daily Jyotish, Classical Dosha Breakdown & Saved-Profile Matching
 * for nMiti Core.
 *
 * Zero third-party dependencies. Strictly separates deterministic planetary
 * coordinates/tables from traditional Jyotish interpretation.
 *
 * @module personal-jyotish
 */

import { norm360 } from './astronomy';
import { computeGunMilan } from './jyotish-advanced';
import { getDayPanchang, NAKSHATRA_NAMES } from './panchang';
import type { CinaDossier } from './cina';
import type {
  CalendarProfile,
  DateParts,
  GunMilanReport,
  NavagrahaChart,
} from './types';

export interface TaraBalaResult {
  taraNumber: number; // 1..9
  name: string;
  nameNe: string;
  isAuspicious: boolean;
  note: string;
}

export interface ChandraBalaResult {
  houseFromNatalMoon: number; // 1..12
  isFavorable: boolean;
  isChandrashtama: boolean;
  note: string;
}

export interface PersonalDayBriefing {
  personName: string;
  ad: DateParts;
  natalRashi: string;
  natalNakshatra: string;
  transitRashi: string;
  transitNakshatra: string;
  taraBala: TaraBalaResult;
  chandraBala: ChandraBalaResult;
  overallStatus: 'auspicious' | 'mixed' | 'caution';
  headline: string;
  headlineNe: string;
  advisory: string;
  abhijitWindow: string;
  rahuKaalWindow: string;
}

export interface DoshaReport {
  manglik: {
    fromLagna: boolean;
    fromMoon: boolean;
    houseFromLagna: number;
    houseFromMoon: number;
    cancelled: boolean;
    status: 'None' | 'Cancelled' | 'Partial' | 'Present';
    reason: string;
  };
  kaalsarpa: {
    present: boolean;
    type: string;
    reason: string;
  };
  gandamoola: {
    present: boolean;
    nakshatra: string;
  };
  kemadruma: {
    present: boolean;
    reason: string;
  };
}

export interface ProfileCompatibilityReport {
  personA: string;
  personB: string;
  gunMilan: GunMilanReport;
  manglikStatusA: DoshaReport['manglik']['status'];
  manglikStatusB: DoshaReport['manglik']['status'];
  manglikHarmony: string;
  overallSummary: string;
}

const TARA_META: readonly {
  name: string;
  nameNe: string;
  auspicious: boolean;
  note: string;
}[] = [
  { name: 'Janma (Birth Star)', nameNe: 'जन्म तारा', auspicious: false, note: 'Mixed sensitivity; routine work over high-risk starts' },
  { name: 'Sampat (Wealth)', nameNe: 'सम्पत् तारा', auspicious: true, note: 'Favorable for prosperity, financial decisions, and launches' },
  { name: 'Vipat (Obstacle)', nameNe: 'विपत् तारा', auspicious: false, note: 'Exercise extra care with travel or sudden commitments' },
  { name: 'Kshema (Well-being)', nameNe: 'क्षेम तारा', auspicious: true, note: 'Strong support for peace, home rituals, and steady progress' },
  { name: 'Pratyak (Friction)', nameNe: 'प्रत्यक् तारा', auspicious: false, note: 'Avoid disputes; postpone major negotiations if possible' },
  { name: 'Sadhana (Achievement)', nameNe: 'साधना तारा', auspicious: true, note: 'Highly supportive for focused work, study, and initiation' },
  { name: 'Naidhana (Caution)', nameNe: 'नैधन तारा', auspicious: false, note: 'Best reserved for rest, reflection, and spiritual observance' },
  { name: 'Mitra (Friendly)', nameNe: 'मित्र तारा', auspicious: true, note: 'Supportive for partnerships, community, and agreements' },
  { name: 'Ati-Mitra (Great Ally)', nameNe: 'अति-मित्र तारा', auspicious: true, note: 'Peak Tara support for auspicious ceremonies and travel' },
];

const KAALSARPA_NAMES = [
  'Ananta', 'Kulika', 'Vasuki', 'Shankhapala', 'Padma', 'Mahapadma',
  'Takshaka', 'Karkotaka', 'Shankhachooda', 'Ghataka', 'Vishadhara', 'Sheshnag',
] as const;

const GANDAMOOLA_NAKS = new Set(['Ashwini', 'Ashlesha', 'Magha', 'Jyeshtha', 'Mula', 'Revati']);

/**
 * Compute classical 9-fold Tara Bala from natal and transit Nakshatra indices (0..26).
 */
export function computeTaraBala(natalNakIndex: number, transitNakIndex: number): TaraBalaResult {
  const diff = ((transitNakIndex - natalNakIndex) % 27 + 27) % 27;
  const taraNumber = (diff % 9) + 1;
  const meta = TARA_META[taraNumber - 1];
  return {
    taraNumber,
    name: meta.name,
    nameNe: meta.nameNe,
    isAuspicious: meta.auspicious,
    note: meta.note,
  };
}

/**
 * Compute 12-fold Chandra Bala (transit Moon house counted from Natal Moon Rashi).
 */
export function computeChandraBala(natalMoonRashiIdx: number, transitMoonRashiIdx: number): ChandraBalaResult {
  const house = ((transitMoonRashiIdx - natalMoonRashiIdx + 12) % 12) + 1;
  const isFavorable = [1, 3, 6, 7, 10, 11].includes(house);
  const isChandrashtama = house === 8;
  const note = isChandrashtama
    ? 'Chandrashtama (8th house Moon): avoid high-stakes starts today'
    : isFavorable
      ? `Favorable Moon in ${house}th house from Natal Moon`
      : [4, 12].includes(house)
        ? `Reflective Moon in ${house}th house; pace major decisions`
        : `Neutral Moon in ${house}th house from Natal Moon`;
  return {
    houseFromNatalMoon: house,
    isFavorable,
    isChandrashtama,
    note,
  };
}

/**
 * Compute daily personalized Tara Bala, Chandra Bala, and Muhurat briefing
 * for a saved Cina against any target AD date.
 */
export function computePersonalDayBriefing(
  cina: Pick<CinaDossier, 'personName' | 'chartD1' | 'avakahada' | 'city'>,
  ad: DateParts,
  profile: CalendarProfile = 'Surya-Nepal'
): PersonalDayBriefing {
  const natalMoon = cina.chartD1.grahas.find((g) => g.id === 'Moon')!;
  const p = getDayPanchang(ad, profile, cina.city);
  const nakNames = NAKSHATRA_NAMES as readonly string[];
  const transitNakIdx = nakNames.indexOf(p.nakshatra.value.name);
  const natalNakIdx = nakNames.indexOf(cina.avakahada.nakshatra);

  const taraBala = computeTaraBala(Math.max(0, natalNakIdx), Math.max(0, transitNakIdx));
  const chandraBala = computeChandraBala(natalMoon.rashi.index, p.moonRashi.index);

  let overallStatus: PersonalDayBriefing['overallStatus'] = 'mixed';
  if (chandraBala.isChandrashtama || (!taraBala.isAuspicious && [4, 8, 12].includes(chandraBala.houseFromNatalMoon))) {
    overallStatus = 'caution';
  } else if (taraBala.isAuspicious && chandraBala.isFavorable) {
    overallStatus = 'auspicious';
  }

  const headline =
    overallStatus === 'auspicious'
      ? `Strong personal day · ${taraBala.name} + H${chandraBala.houseFromNatalMoon} Chandra`
      : overallStatus === 'caution'
        ? `Caution advised · ${taraBala.name} / H${chandraBala.houseFromNatalMoon} Chandra`
        : `Steady day · ${taraBala.name} · H${chandraBala.houseFromNatalMoon} Chandra`;

  const headlineNe =
    overallStatus === 'auspicious'
      ? `शुभ व्यक्तिगत दिन · ${taraBala.nameNe}`
      : overallStatus === 'caution'
        ? `सावधानी दिन · ${taraBala.nameNe}`
        : `सामान्य दिन · ${taraBala.nameNe}`;

  return {
    personName: cina.personName,
    ad,
    natalRashi: natalMoon.rashi.name,
    natalNakshatra: cina.avakahada.nakshatra,
    transitRashi: p.moonRashi.name,
    transitNakshatra: p.nakshatra.value.name,
    taraBala,
    chandraBala,
    overallStatus,
    headline,
    headlineNe,
    advisory: `${taraBala.note}. ${chandraBala.note}. Prefer Abhijit (${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt}) and avoid Rahu Kaal (${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}).`,
    abhijitWindow: `${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt}`,
    rahuKaalWindow: `${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}`,
  };
}

/**
 * Evaluate classical Parashari Doshas (Manglik/Kuja, Kaalsarpa, Gandamoola, Kemadruma).
 */
export function computeDoshaReport(chart: NavagrahaChart): DoshaReport {
  const byId = new Map(chart.grahas.map((g) => [g.id, g]));
  const mars = byId.get('Mars')!;
  const moon = byId.get('Moon')!;
  const jupiter = byId.get('Jupiter')!;
  const venus = byId.get('Venus')!;
  const rahu = byId.get('Rahu')!;
  const ketu = byId.get('Ketu')!;

  const houseOf = (rashiIdx: number) => ((rashiIdx - chart.lagnaRashi.index + 12) % 12) + 1;
  const houseFromLagna = houseOf(mars.rashi.index);
  const houseFromMoon = ((mars.rashi.index - moon.rashi.index + 12) % 12) + 1;
  const manglikHouses = new Set([1, 2, 4, 7, 8, 12]);
  const fromLagna = manglikHouses.has(houseFromLagna);
  const fromMoon = manglikHouses.has(houseFromMoon);

  const marsOwnOrExalt = mars.rashi.index === 0 || mars.rashi.index === 7 || mars.rashi.index === 9;
  const jupAspectDiff = ((mars.rashi.index - jupiter.rashi.index + 12) % 12) + 1;
  const jupConjOrAspect = jupAspectDiff === 1 || jupAspectDiff === 5 || jupAspectDiff === 7 || jupAspectDiff === 9;
  const kendraBenefics =
    [1, 4, 7, 10].includes(houseOf(jupiter.rashi.index)) ||
    [1, 4, 7, 10].includes(houseOf(venus.rashi.index));
  const cancelled = (fromLagna || fromMoon) && (marsOwnOrExalt || jupConjOrAspect || kendraBenefics);

  let status: DoshaReport['manglik']['status'] = 'None';
  if (fromLagna || fromMoon) {
    if (cancelled) status = 'Cancelled';
    else if (fromLagna && fromMoon) status = 'Present';
    else status = 'Partial';
  }

  const manglikReason =
    status === 'None'
      ? `Mars in H${houseFromLagna} (Lagna) and H${houseFromMoon} (Moon) — outside Manglik houses`
      : status === 'Cancelled'
        ? `Mars in H${houseFromLagna}/H${houseFromMoon} mitigated by ${marsOwnOrExalt ? 'own/exalted sign' : jupConjOrAspect ? 'Jupiter aspect/conjunction' : 'Kendra benefics'}`
        : `Mars in H${houseFromLagna} from Lagna and H${houseFromMoon} from Moon`;

  // Kaalsarpa check: all 7 classical bodies inside one Rahu-Ketu half-ecliptic
  const rahuLon = norm360(rahu.siderealLonDeg);
  const ketuLon = norm360(ketu.siderealLonDeg);
  const spanRK = ((ketuLon - rahuLon) % 360 + 360) % 360;
  const sevenBodies = chart.grahas.filter((g) => g.id !== 'Rahu' && g.id !== 'Ketu');
  const allInsideRK = sevenBodies.every((g) => (((norm360(g.siderealLonDeg) - rahuLon + 360) % 360) < spanRK));
  const allInsideKR = sevenBodies.every((g) => (((norm360(g.siderealLonDeg) - ketuLon + 360) % 360) < (360 - spanRK)));
  const kaalsarpaPresent = allInsideRK || allInsideKR;
  const rahuHouse = houseOf(rahu.rashi.index);
  const kaalsarpaType = kaalsarpaPresent
    ? `${KAALSARPA_NAMES[(rahuHouse - 1) % 12]} Kaalsarpa (Rahu H${rahuHouse})`
    : 'None';

  // Gandamoola & Kemadruma
  const gandamoolaPresent = GANDAMOOLA_NAKS.has(moon.nakshatra.name);
  const secondFromMoon = (moon.rashi.index + 1) % 12;
  const twelfthFromMoon = (moon.rashi.index + 11) % 12;
  const nonLuminaries = chart.grahas.filter((g) => !['Sun', 'Moon', 'Rahu', 'Ketu'].includes(g.id));
  const flankedByPlanets = nonLuminaries.some(
    (g) => g.rashi.index === secondFromMoon || g.rashi.index === twelfthFromMoon
  );
  const moonConjunct = nonLuminaries.some((g) => g.rashi.index === moon.rashi.index);
  const kemadrumaPresent = !flankedByPlanets && !moonConjunct;

  return {
    manglik: {
      fromLagna,
      fromMoon,
      houseFromLagna,
      houseFromMoon,
      cancelled,
      status,
      reason: manglikReason,
    },
    kaalsarpa: {
      present: kaalsarpaPresent,
      type: kaalsarpaType,
      reason: kaalsarpaPresent
        ? 'All 7 classical planets sit inside one Rahu–Ketu arc'
        : 'Planets span across both sides of the Rahu–Ketu axis',
    },
    gandamoola: {
      present: gandamoolaPresent,
      nakshatra: moon.nakshatra.name,
    },
    kemadruma: {
      present: kemadrumaPresent,
      reason: kemadrumaPresent
        ? 'No classical planet flanking 2nd/12th or conjunct Moon'
        : 'Moon supported by planetary conjunction or 2nd/12th adjacency',
    },
  };
}

/**
 * Direct compatibility matching between two complete Cina dossiers (Ashtakoota + Manglik balance).
 */
export function compareCinaProfiles(
  dossierA: CinaDossier,
  dossierB: CinaDossier
): ProfileCompatibilityReport {
  const moonA = dossierA.chartD1.grahas.find((g) => g.id === 'Moon')!;
  const moonB = dossierB.chartD1.grahas.find((g) => g.id === 'Moon')!;
  const gunMilan = computeGunMilan(moonA.siderealLonDeg, moonB.siderealLonDeg);
  const doshaA = dossierA.doshas ?? computeDoshaReport(dossierA.chartD1);
  const doshaB = dossierB.doshas ?? computeDoshaReport(dossierB.chartD1);

  const aActive = doshaA.manglik.status === 'Present' || doshaA.manglik.status === 'Partial';
  const bActive = doshaB.manglik.status === 'Present' || doshaB.manglik.status === 'Partial';
  const manglikHarmony =
    aActive && bActive
      ? 'Balanced (both charts share Manglik placement)'
      : !aActive && !bActive
        ? 'Clear (neither chart has active Manglik Dosha)'
        : 'Asymmetric Manglik placement (traditional priest review advised)';

  return {
    personA: dossierA.personName,
    personB: dossierB.personName,
    gunMilan,
    manglikStatusA: doshaA.manglik.status,
    manglikStatusB: doshaB.manglik.status,
    manglikHarmony,
    overallSummary: `${gunMilan.totalScore}/${gunMilan.maxScore} Gunas (${gunMilan.verdict}) · ${manglikHarmony}`,
  };
}

/**
 * Personal Daily Jyotish, Classical Dosha Breakdown & Saved-Profile Matching
 * for nMiti Core.
 *
 * Zero third-party dependencies. Strictly separates deterministic planetary
 * coordinates/tables from traditional Jyotish interpretation.
 *
 * @module personal-jyotish
 */

import { computeSunriseSunsetUtc, norm360 } from './astronomy';
import { computeAllGrahas, OBSERVER_PRESETS } from './ephemeris';
import { computeGunMilan } from './jyotish-advanced';
import { getDayPanchang, NAKSHATRA_NAMES, RASHI_NAMES } from './panchang';
import type { CinaDossier } from './cina';
import type {
  CalendarProfile,
  DateParts,
  GrahaId,
  GunMilanReport,
  NavagrahaChart,
  ObserverLocation,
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

export interface HoroscopeDomainScore {
  id: 'career' | 'relationships' | 'finance' | 'wellness';
  label: string;
  labelNe: string;
  score: number; // 1..5
  note: string;
  noteNe: string;
}

export interface TransitInfluence {
  planet: GrahaId;
  transitRashi: string;
  transitRashiNe: string;
  houseFromMoon: number;
  tone: 'favorable' | 'neutral' | 'challenging';
  summary: string;
  summaryNe: string;
}

export interface DailyHoroscopeForecast {
  profileLabel: string;
  ad: DateParts;
  natalRashiIndex: number;
  natalRashi: string;
  natalRashiNe: string;
  natalNakshatra: string | null;
  transitMoonRashi: string;
  transitMoonRashiNe: string;
  transitMoonNakshatra: string;
  transitMoonNakshatraNe: string;
  chandraBala: ChandraBalaResult;
  taraBala: TaraBalaResult | null;
  overallScore: number; // 0..100
  overallTone: 'auspicious' | 'balanced' | 'caution';
  headline: string;
  headlineNe: string;
  summary: string;
  summaryNe: string;
  luckyColor: string;
  luckyColorNe: string;
  luckyDirection: string;
  luckyDirectionNe: string;
  luckyNumber: number;
  abhijitWindow: string;
  rahuKaalWindow: string;
  domains: HoroscopeDomainScore[];
  keyTransits: TransitInfluence[];
  sadeSatiNote: string | null;
  sadeSatiNoteNe: string | null;
}

export interface PeriodHoroscopeDayPoint {
  ad: DateParts;
  adKey: string;
  shortLabel: string;
  shortLabelNe: string;
  bsDayLabel: string;
  score: number; // 25..96
  tone: 'auspicious' | 'balanced' | 'caution';
  moonRashi: string;
  moonRashiNe: string;
  houseFromMoon: number;
  tithiName: string;
  tithiNameNe: string;
  favorableCount: number;
  challengingCount: number;
  isPeak: boolean;
  isCaution: boolean;
}

export interface PeriodHoroscopeForecast {
  period: 'weekly' | 'monthly';
  daysCount: number;
  profileLabel: string;
  startAd: DateParts;
  endAd: DateParts;
  natalRashiIndex: number;
  natalRashi: string;
  natalRashiNe: string;
  averageScore: number;
  overallTone: 'auspicious' | 'balanced' | 'caution';
  headline: string;
  headlineNe: string;
  summary: string;
  summaryNe: string;
  domains: HoroscopeDomainScore[];
  series: PeriodHoroscopeDayPoint[];
  peakDays: PeriodHoroscopeDayPoint[];
  cautionDays: PeriodHoroscopeDayPoint[];
  majorEvents: string[];
  majorEventsNe: string[];
  sadeSatiNote: string | null;
  sadeSatiNoteNe: string | null;
}

// Classical Parashari Gochara favorable houses from Natal Moon (Phaladeepika Ch. 26)
const GOCHARA_FAVORABLE: Readonly<Record<Exclude<GrahaId, 'Rahu' | 'Ketu'>, readonly number[]>> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11],
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
};

const VARA_LUCKY_META: readonly {
  color: string;
  colorNe: string;
  dir: string;
  dirNe: string;
  num: number;
}[] = [
  { color: 'Saffron Gold', colorNe: 'केसरी सुनौलो', dir: 'East', dirNe: 'पूर्व', num: 1 },
  { color: 'Pearl White', colorNe: 'मोती सेतो', dir: 'North-West', dirNe: 'वायव्य', num: 2 },
  { color: 'Vermilion Red', colorNe: 'सिन्दूर रातो', dir: 'South', dirNe: 'दक्षिण', num: 9 },
  { color: 'Emerald Green', colorNe: 'हरियो पन्ना', dir: 'North', dirNe: 'उत्तर', num: 5 },
  { color: 'Turmeric Yellow', colorNe: 'बेसार पहेंलो', dir: 'North-East', dirNe: 'ईशान', num: 3 },
  { color: 'Ivory Rose', colorNe: 'गुलाबी सेतो', dir: 'South-East', dirNe: 'आग्नेय', num: 6 },
  { color: 'Deep Indigo', colorNe: 'गाढा नीलो', dir: 'West', dirNe: 'पश्चिम', num: 8 },
];

const SHORT_MON_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const SHORT_DOW_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const SHORT_DOW_NE = ['आइत', 'सोम', 'मङ्गल', 'बुध', 'बिही', 'शुक्र', 'शनि'] as const;

const clampScore5 = (n: number): number => Math.max(1, Math.min(5, Math.round(n)));
const fmtAdKey = (d: DateParts): string =>
  `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;

/**
 * Compute a personalized daily Vedic horoscope (Dainik Rashifal & Gochara)
 * from a user's active birth chart Moon sign (and optional natal Nakshatra)
 * combined with live planetary transits at local sunrise.
 */
export function computeDailyHoroscopeForecast(input: {
  profileLabel: string;
  natalMoonRashiIndex: number;
  natalNakIndex?: number | null;
  ad: DateParts;
  profile?: CalendarProfile;
  observer?: ObserverLocation;
}): DailyHoroscopeForecast {
  const profile = input.profile ?? 'Surya-Nepal';
  const observer = input.observer ?? OBSERVER_PRESETS[0];
  const rashiIdx = ((Math.floor(input.natalMoonRashiIndex) % 12) + 12) % 12;
  const natalRashiMeta = RASHI_NAMES[rashiIdx];

  const p = getDayPanchang(input.ad, profile, observer);
  const sunTimes = computeSunriseSunsetUtc(input.ad, observer.latDeg, observer.lonDeg, {
    elevationM: observer.elevationM ?? 0,
  });
  const { grahas } = computeAllGrahas(sunTimes.sunriseJdUtc, profile);
  const byId = new Map(grahas.map((g) => [g.id, g]));

  const transitMoonIdx = p.moonRashi.index;
  const transitMoonMeta = RASHI_NAMES[transitMoonIdx];
  const chandraBala = computeChandraBala(rashiIdx, transitMoonIdx);

  const nakNames = NAKSHATRA_NAMES as readonly string[];
  const transitNakIdx = Math.max(0, nakNames.indexOf(p.nakshatra.value.name));
  const hasNatalNak =
    typeof input.natalNakIndex === 'number' &&
    Number.isFinite(input.natalNakIndex) &&
    input.natalNakIndex >= 0;
  const normalizedNatalNakIdx = hasNatalNak
    ? ((Math.floor(input.natalNakIndex!) % 27) + 27) % 27
    : null;
  const taraBala =
    normalizedNatalNakIdx !== null ? computeTaraBala(normalizedNatalNakIdx, transitNakIdx) : null;

  const classicalOrder: readonly Exclude<GrahaId, 'Rahu' | 'Ketu'>[] = [
    'Moon',
    'Sun',
    'Jupiter',
    'Saturn',
    'Mars',
    'Mercury',
    'Venus',
  ];

  const keyTransits: TransitInfluence[] = classicalOrder.map((planet) => {
    const g = byId.get(planet)!;
    const house = ((g.rashi.index - rashiIdx + 12) % 12) + 1;
    const fav = GOCHARA_FAVORABLE[planet].includes(house);
    const harsh =
      (planet === 'Moon' && house === 8) ||
      (planet === 'Saturn' && [1, 2, 4, 8, 12].includes(house)) ||
      (planet === 'Mars' && [1, 4, 8, 12].includes(house)) ||
      (planet === 'Sun' && [4, 8, 12].includes(house));
    const tone: TransitInfluence['tone'] = fav ? 'favorable' : harsh ? 'challenging' : 'neutral';
    const rMeta = RASHI_NAMES[g.rashi.index];
    const summary =
      tone === 'favorable'
        ? `H${house} from ${natalRashiMeta.name} (${rMeta.name}) — supportive Gochara`
        : tone === 'challenging'
          ? `H${house} from ${natalRashiMeta.name} (${rMeta.name}) — mindful pacing advised`
          : `H${house} from ${natalRashiMeta.name} (${rMeta.name}) — steady transit`;
    const summaryNe =
      tone === 'favorable'
        ? `${natalRashiMeta.nameNe} बाट ${house}औं भाव (${rMeta.nameNe}) — अनुकूल गोचर`
        : tone === 'challenging'
          ? `${natalRashiMeta.nameNe} बाट ${house}औं भाव (${rMeta.nameNe}) — संयमित गति`
          : `${natalRashiMeta.nameNe} बाट ${house}औं भाव (${rMeta.nameNe}) — स्थिर गोचर`;
    return {
      planet,
      transitRashi: rMeta.name,
      transitRashiNe: rMeta.nameNe,
      houseFromMoon: house,
      tone,
      summary,
      summaryNe,
    };
  });

  const tMap = new Map(keyTransits.map((t) => [t.planet, t]));
  const bonus = (pId: GrahaId) => {
    const t = tMap.get(pId);
    if (!t) return 0;
    return t.tone === 'favorable' ? 1 : t.tone === 'challenging' ? -0.9 : 0;
  };

  const taraAdj = taraBala ? (taraBala.isAuspicious ? 0.6 : -0.6) : 0;
  const chandraAdj = chandraBala.isChandrashtama ? -1.4 : chandraBala.isFavorable ? 0.8 : 0;

  const careerScore = clampScore5(3.0 + bonus('Sun') + bonus('Saturn') * 0.7 + bonus('Jupiter') * 0.5 + chandraAdj * 0.4);
  const relScore = clampScore5(3.0 + bonus('Venus') + bonus('Moon') * 0.8 + bonus('Jupiter') * 0.4 + chandraAdj * 0.3);
  const financeScore = clampScore5(3.0 + bonus('Jupiter') + bonus('Mercury') * 0.8 + bonus('Venus') * 0.4 + taraAdj * 0.6);
  const wellnessScore = clampScore5(3.1 + bonus('Moon') + bonus('Mars') * 0.6 + bonus('Sun') * 0.4 + taraAdj * 0.5);

  const favCount = keyTransits.filter((t) => t.tone === 'favorable').length;
  const challengeCount = keyTransits.filter((t) => t.tone === 'challenging').length;
  const rawOverall =
    58 +
    (favCount - challengeCount) * 7 +
    (chandraBala.isFavorable ? 9 : chandraBala.isChandrashtama ? -14 : 0) +
    (taraBala ? (taraBala.isAuspicious ? 7 : -6) : 0);
  const overallScore = Math.max(25, Math.min(96, Math.round(rawOverall)));

  const overallTone: DailyHoroscopeForecast['overallTone'] =
    chandraBala.isChandrashtama || overallScore < 48
      ? 'caution'
      : overallScore >= 68
        ? 'auspicious'
        : 'balanced';

  const saturnHouse = tMap.get('Saturn')?.houseFromMoon ?? 0;
  const sadeSatiNote = [12, 1, 2].includes(saturnHouse)
    ? `Sade Sati active (Saturn in H${saturnHouse} from ${natalRashiMeta.name})`
    : saturnHouse === 4 || saturnHouse === 8
      ? `Shani Dhaiya (Kantaka/Ashtama Saturn in H${saturnHouse} from ${natalRashiMeta.name})`
      : null;
  const sadeSatiNoteNe = [12, 1, 2].includes(saturnHouse)
    ? `साढेसाती सक्रिय (${natalRashiMeta.nameNe} बाट शनि ${saturnHouse}औं भावमा)`
    : saturnHouse === 4 || saturnHouse === 8
      ? `शनि अढैया (${natalRashiMeta.nameNe} बाट शनि ${saturnHouse}औं भावमा)`
      : null;

  const luckyMeta = VARA_LUCKY_META[(p.vara.index ?? 0) % 7];
  const luckyNumber = ((rashiIdx + p.vara.index + luckyMeta.num) % 9) + 1;

  const headline =
    overallTone === 'auspicious'
      ? `Momentum favors ${natalRashiMeta.name} (${taraBala ? taraBala.name : `Moon in H${chandraBala.houseFromNatalMoon}`})`
      : overallTone === 'caution'
        ? `Reflect & pace decisions for ${natalRashiMeta.name} (${chandraBala.isChandrashtama ? 'Chandrashtama' : `H${chandraBala.houseFromNatalMoon} Moon`})`
        : `Steady balance for ${natalRashiMeta.name} · Moon in H${chandraBala.houseFromNatalMoon} (${transitMoonMeta.name})`;

  const headlineNe =
    overallTone === 'auspicious'
      ? `${natalRashiMeta.nameNe} राशिका लागि शुभ दिन (${transitMoonMeta.nameNe} चन्द्रमा)`
      : overallTone === 'caution'
        ? `${natalRashiMeta.nameNe} राशिका लागि सावधानीपूर्वक अघि बढ्ने दिन`
        : `${natalRashiMeta.nameNe} राशिका लागि सन्तुलित र सामान्य दिन`;

  const abhijitWindow = `${p.muhurta.abhijitMuhurta.startNpt}–${p.muhurta.abhijitMuhurta.endNpt}`;
  const rahuKaalWindow = `${p.muhurta.rahuKaal.startNpt}–${p.muhurta.rahuKaal.endNpt}`;

  const summary =
    `Transit Moon moves through ${transitMoonMeta.name} (H${chandraBala.houseFromNatalMoon} from your natal ${natalRashiMeta.name}) in ${p.nakshatra.value.name}. ` +
    `${favCount} of 7 classical grahas occupy favorable Gochara houses today` +
    `${taraBala ? `, with ${taraBala.name} active.` : '.'} ` +
    `Use Abhijit (${abhijitWindow}) for key starts and step around Rahu Kaal (${rahuKaalWindow}).`;

  const summaryNe =
    `आज गोचर चन्द्रमा तपाईंको जन्म राशि ${natalRashiMeta.nameNe} बाट ${chandraBala.houseFromNatalMoon}औं भाव (${transitMoonMeta.nameNe}) र ${p.nakshatra.value.nameNe} नक्षत्रमा छन्। ` +
    `७ प्रमुख ग्रहमध्ये ${favCount} ग्रह अनुकूल स्थानमा छन्। शुभ कार्यका लागि अभिजित (${abhijitWindow}) उत्तम छ र राहुकाल (${rahuKaalWindow}) छल्नुहोस्।`;

  const domains: HoroscopeDomainScore[] = [
    {
      id: 'career',
      label: 'Career & Focus',
      labelNe: 'कार्य र प्रगति',
      score: careerScore,
      note:
        careerScore >= 4
          ? 'Clear initiative and leadership support; ideal for decisive milestones.'
          : careerScore <= 2
            ? 'Prioritize backlog cleanup and double-check details before committing.'
            : 'Steady execution yields consistent results; stick to planned priorities.',
      noteNe:
        careerScore >= 4
          ? 'निर्णायक काम र नेतृत्वका लागि अनुकूल समय।'
          : careerScore <= 2
            ? 'ठूला निर्णयमा हतार नगरी विवरण जाँच्नुहोला।'
            : 'नियमित योजनाअनुसार अघि बढ्दा राम्रो नतिजा मिल्छ।',
    },
    {
      id: 'relationships',
      label: 'Relationships',
      labelNe: 'सम्बन्ध र परिवार',
      score: relScore,
      note:
        relScore >= 4
          ? 'Warmth and mutual understanding flow easily in family and partnerships.'
          : relScore <= 2
            ? 'Give loved ones extra patience; listen calmly before responding.'
            : 'Honest, measured conversations strengthen ongoing trust today.',
      noteNe:
        relScore >= 4
          ? 'परिवार र साथीहरूसँग आत्मीयता र समझदारी बढ्नेछ।'
          : relScore <= 2
            ? 'संवादमा धैर्य र नम्रता राख्नु लाभदायक हुन्छ।'
            : 'स्पष्ट र शान्त कुराकानीले सम्बन्ध बलियो बनाउँछ।',
    },
    {
      id: 'finance',
      label: 'Finance & Wealth',
      labelNe: 'अर्थ र लगानी',
      score: financeScore,
      note:
        financeScore >= 4
          ? 'Favorable for planning gains, savings reviews, and constructive deals.'
          : financeScore <= 2
            ? 'Avoid impulsive purchases or speculative risk; guard cash flow.'
            : 'Keep spending balanced and focus on long-term stability.',
      noteNe:
        financeScore >= 4
          ? 'आर्थिक योजना, बचत र सकारात्मक कारोबारका लागि अनुकूल।'
          : financeScore <= 2
            ? 'अनावश्यक खर्च र जोखिमपूर्ण लगानी आज टार्नुहोस्।'
            : 'बजेट सन्तुलित राख्दै दीर्घकालीन स्थिरतामा ध्यान दिनुहोस्।',
    },
    {
      id: 'wellness',
      label: 'Mind & Vitality',
      labelNe: 'स्वास्थ्य र मन',
      score: wellnessScore,
      note:
        wellnessScore >= 4
          ? 'High clarity and resilience; great day for movement or breathwork.'
          : wellnessScore <= 2
            ? 'Protect your energy with earlier rest, hydration, and light meals.'
            : 'Maintain steady sleep and grounding routines to stay centered.',
      noteNe:
        wellnessScore >= 4
          ? 'मन प्रफुल्ल र ऊर्जावान रहनेछ; व्यायाम र साधनाका लागि राम्रो।'
          : wellnessScore <= 2
            ? 'पर्याप्त आराम, पानी र हल्का भोजनमा ध्यान दिनुहोस्।'
            : 'नियमित दिनचर्या र सन्तुलित आरामले मन शान्त रहन्छ।',
    },
  ];

  return {
    profileLabel: input.profileLabel,
    ad: input.ad,
    natalRashiIndex: rashiIdx,
    natalRashi: natalRashiMeta.name,
    natalRashiNe: natalRashiMeta.nameNe,
    natalNakshatra: normalizedNatalNakIdx !== null ? NAKSHATRA_NAMES[normalizedNatalNakIdx] : null,
    transitMoonRashi: transitMoonMeta.name,
    transitMoonRashiNe: transitMoonMeta.nameNe,
    transitMoonNakshatra: p.nakshatra.value.name,
    transitMoonNakshatraNe: p.nakshatra.value.nameNe,
    chandraBala,
    taraBala,
    overallScore,
    overallTone,
    headline,
    headlineNe,
    summary,
    summaryNe,
    luckyColor: luckyMeta.color,
    luckyColorNe: luckyMeta.colorNe,
    luckyDirection: luckyMeta.dir,
    luckyDirectionNe: luckyMeta.dirNe,
    luckyNumber,
    abhijitWindow,
    rahuKaalWindow,
    domains,
    keyTransits,
    sadeSatiNote,
    sadeSatiNoteNe,
  };
}

function addDaysUtc(ad: DateParts, offsetDays: number): DateParts {
  const dt = new Date(Date.UTC(ad.year, ad.month - 1, ad.day + offsetDays));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

/**
 * Compute a personalized weekly (7-day) or monthly (30-day) horoscope forecast
 * with daily Gochara transit strength series, peak/caution highlights, and
 * key planetary sign ingresses (Sankranti / Gochara shifts).
 */
export function computePeriodHoroscopeForecast(input: {
  period: 'weekly' | 'monthly';
  profileLabel: string;
  natalMoonRashiIndex: number;
  natalNakIndex?: number | null;
  startAd: DateParts;
  profile?: CalendarProfile;
  observer?: ObserverLocation;
}): PeriodHoroscopeForecast {
  const period = input.period;
  const daysCount = period === 'weekly' ? 7 : 30;
  const profile = input.profile ?? 'Surya-Nepal';
  const observer = input.observer ?? OBSERVER_PRESETS[0];
  const rashiIdx = ((Math.floor(input.natalMoonRashiIndex) % 12) + 12) % 12;
  const natalRashiMeta = RASHI_NAMES[rashiIdx];

  const series: PeriodHoroscopeDayPoint[] = [];
  let sumOverall = 0;
  let sumCareer = 0;
  let sumRel = 0;
  let sumFin = 0;
  let sumWell = 0;

  let prevSigns: Record<string, number> | null = null;
  const majorEvents: string[] = [];
  const majorEventsNe: string[] = [];
  const slowPlanets: readonly Exclude<GrahaId, 'Rahu' | 'Ketu' | 'Moon'>[] = [
    'Sun',
    'Mars',
    'Mercury',
    'Venus',
    'Jupiter',
    'Saturn',
  ];
  const planetNeMap: Readonly<Record<string, string>> = {
    Sun: 'सूर्य',
    Mars: 'मङ्गल',
    Mercury: 'बुध',
    Venus: 'शुक्र',
    Jupiter: 'बृहस्पति',
    Saturn: 'शनि',
  };

  let sadeSatiNote: string | null = null;
  let sadeSatiNoteNe: string | null = null;

  for (let i = 0; i < daysCount; i++) {
    const ad = addDaysUtc(input.startAd, i);
    const dayFc = computeDailyHoroscopeForecast({
      profileLabel: input.profileLabel,
      natalMoonRashiIndex: rashiIdx,
      natalNakIndex: input.natalNakIndex,
      ad,
      profile,
      observer,
    });
    const p = getDayPanchang(ad, profile, observer);
    const dow = p.vara.index % 7;
    const favCount = dayFc.keyTransits.filter((t) => t.tone === 'favorable').length;
    const chalCount = dayFc.keyTransits.filter((t) => t.tone === 'challenging').length;

    if (i === 0) {
      sadeSatiNote = dayFc.sadeSatiNote;
      sadeSatiNoteNe = dayFc.sadeSatiNoteNe;
    }

    const currSigns: Record<string, number> = {};
    for (const t of dayFc.keyTransits) {
      const idx = RASHI_NAMES.findIndex((r) => r.name === t.transitRashi);
      currSigns[t.planet] = idx;
    }
    if (prevSigns) {
      for (const pl of slowPlanets) {
        if (prevSigns[pl] !== undefined && currSigns[pl] !== undefined && prevSigns[pl] !== currSigns[pl]) {
          const toMeta = RASHI_NAMES[currSigns[pl]];
          const house = ((currSigns[pl] - rashiIdx + 12) % 12) + 1;
          majorEvents.push(
            `${SHORT_MON_EN[ad.month - 1]} ${ad.day}: ${pl} enters ${toMeta.name} (H${house})`
          );
          majorEventsNe.push(
            `${ad.month}/${ad.day}: ${planetNeMap[pl] ?? pl} ${toMeta.nameNe} राशिमा प्रवेश (${house}औं भाव)`
          );
        }
      }
    }
    prevSigns = currSigns;

    sumOverall += dayFc.overallScore;
    sumCareer += dayFc.domains[0]?.score ?? 3;
    sumRel += dayFc.domains[1]?.score ?? 3;
    sumFin += dayFc.domains[2]?.score ?? 3;
    sumWell += dayFc.domains[3]?.score ?? 3;

    series.push({
      ad,
      adKey: fmtAdKey(ad),
      shortLabel: period === 'weekly' ? `${SHORT_DOW_EN[dow]} ${ad.day}` : `${SHORT_MON_EN[ad.month - 1]} ${ad.day}`,
      shortLabelNe: period === 'weekly' ? `${SHORT_DOW_NE[dow]} ${ad.day}` : `${p.bs.month}/${p.bs.day}`,
      bsDayLabel: `${p.bs.month}/${p.bs.day} BS`,
      score: dayFc.overallScore,
      tone: dayFc.overallTone,
      moonRashi: dayFc.transitMoonRashi,
      moonRashiNe: dayFc.transitMoonRashiNe,
      houseFromMoon: dayFc.chandraBala.houseFromNatalMoon,
      tithiName: `${p.tithi.value.paksha} ${p.tithi.value.name}`,
      tithiNameNe: `${p.tithi.value.pakshaNe} ${p.tithi.value.nameNe}`,
      favorableCount: favCount,
      challengingCount: chalCount,
      isPeak: false,
      isCaution: false,
    });
  }

  // Flag top peak days & lowest caution days
  const sortedByScore = [...series].sort((a, b) => b.score - a.score);
  const peakCount = period === 'weekly' ? 2 : 3;
  const peakKeys = new Set(sortedByScore.slice(0, peakCount).map((d) => d.adKey));
  const cautionCandidates = [...series]
    .filter((d) => !peakKeys.has(d.adKey) && (d.tone === 'caution' || d.score <= 55))
    .sort((a, b) => a.score - b.score);
  const cautionKeys = new Set(cautionCandidates.slice(0, peakCount).map((d) => d.adKey));

  for (const pt of series) {
    if (peakKeys.has(pt.adKey)) pt.isPeak = true;
    if (cautionKeys.has(pt.adKey)) pt.isCaution = true;
  }

  const peakDays = series.filter((d) => d.isPeak).sort((a, b) => b.score - a.score);
  const cautionDays = series.filter((d) => d.isCaution).sort((a, b) => a.score - b.score);
  const averageScore = Math.round(sumOverall / daysCount);
  const overallTone: PeriodHoroscopeForecast['overallTone'] =
    averageScore >= 68 ? 'auspicious' : averageScore < 48 ? 'caution' : 'balanced';

  const careerScore = clampScore5(sumCareer / daysCount);
  const relScore = clampScore5(sumRel / daysCount);
  const financeScore = clampScore5(sumFin / daysCount);
  const wellnessScore = clampScore5(sumWell / daysCount);

  const spanLabel = period === 'weekly' ? '7-day' : '30-day';
  const spanLabelNe = period === 'weekly' ? 'साप्ताहिक (७ दिन)' : 'मासिक (३० दिन)';
  const topPeak = peakDays[0];

  const headline =
    overallTone === 'auspicious'
      ? `Strong ${spanLabel} Gochara window for ${natalRashiMeta.name} (avg ${averageScore}/100)`
      : overallTone === 'caution'
        ? `Measured ${spanLabel} cycle for ${natalRashiMeta.name} — pace major starts`
        : `Balanced ${spanLabel} transit outlook for ${natalRashiMeta.name} (avg ${averageScore}/100)`;

  const headlineNe =
    overallTone === 'auspicious'
      ? `${natalRashiMeta.nameNe} राशिका लागि शुभ ${spanLabelNe} गोचर अवधि`
      : overallTone === 'caution'
        ? `${natalRashiMeta.nameNe} राशिका लागि संयमित ${spanLabelNe} गोचर अवधि`
        : `${natalRashiMeta.nameNe} राशिका लागि सन्तुलित ${spanLabelNe} गोचर अवधि`;

  const summary =
    `Across the next ${daysCount} days, ${natalRashiMeta.name} averages ${averageScore}/100.` +
    (topPeak ? ` Strongest window lands on ${topPeak.shortLabel} (${topPeak.score}/100, Moon in ${topPeak.moonRashi}).` : '') +
    (cautionDays.length > 0 ? ` Plan extra care around ${cautionDays[0].shortLabel} (${cautionDays[0].score}/100).` : '') +
    (majorEvents.length > 0
      ? ` ${majorEvents.length} planetary sign shift${majorEvents.length > 1 ? 's occur' : ' occurs'} in this span.`
      : '');

  const summaryNe =
    `आगामी ${daysCount} दिनमा ${natalRashiMeta.nameNe} राशिको औसत गोचर बल ${averageScore}/१०० छ।` +
    (topPeak ? ` सबैभन्दा शुभ दिन ${topPeak.bsDayLabel.replace(' BS', ' वि.सं.')} (${topPeak.moonRashiNe} चन्द्रमा, ${topPeak.score}/१००) रहनेछ।` : '') +
    (cautionDays.length > 0 ? ` ${cautionDays[0].bsDayLabel.replace(' BS', ' वि.सं.')} मा धैर्य र सावधानी अपनाउनुहोस्।` : '') +
    (majorEventsNe.length > 0 ? ` यस अवधिमा ${majorEventsNe.length} प्रमुख ग्रहको राशि परिवर्तन हुन्छ।` : '');

  const domains: HoroscopeDomainScore[] = [
    {
      id: 'career',
      label: 'Career & Focus',
      labelNe: 'कार्य र प्रगति',
      score: careerScore,
      note:
        careerScore >= 4
          ? `Sustained professional momentum across this ${spanLabel} stretch.`
          : careerScore <= 2
            ? 'Favor review, preparation, and steady maintenance over big leaps.'
            : 'Balanced output; align major pitches with the highlighted peak days.',
      noteNe:
        careerScore >= 4
          ? 'यस अवधिमा काम र नेतृत्वमा निरन्तर प्रगति देखिन्छ।'
          : careerScore <= 2
            ? 'ठूला जोखिमभन्दा पूर्वतयारी र नियमित काममा जोड दिनुहोस्।'
            : 'शुभ दिनहरूमा महत्वपूर्ण कार्य सुरु गर्दा फलदायी हुन्छ।',
    },
    {
      id: 'relationships',
      label: 'Relationships',
      labelNe: 'सम्बन्ध र परिवार',
      score: relScore,
      note:
        relScore >= 4
          ? 'Supportive harmony for gatherings, family plans, and partnerships.'
          : relScore <= 2
            ? 'Practice patient listening during Chandrashtama Moon dips.'
            : 'Consistent communication keeps close bonds calm and trusting.',
      noteNe:
        relScore >= 4
          ? 'परिवार र सहकार्यमा आत्मीयता र सद्भाव बढ्नेछ।'
          : relScore <= 2
            ? 'चन्द्राष्टम दिनहरूमा संवादमा धैर्य र संयम राख्नुहोस्।'
            : 'नियमित र स्पष्ट संवादले आपसी विश्वास बलियो बनाउँछ।',
    },
    {
      id: 'finance',
      label: 'Finance & Wealth',
      labelNe: 'अर्थ र लगानी',
      score: financeScore,
      note:
        financeScore >= 4
          ? 'Constructive window for financial planning, savings, and agreements.'
          : financeScore <= 2
            ? 'Keep budgets tight and delay speculative commitments.'
            : 'Steady cash flow; review decisions before signing on caution days.',
      noteNe:
        financeScore >= 4
          ? 'आर्थिक योजना, बचत र सकारात्मक सम्झौताका लागि अनुकूल समय।'
          : financeScore <= 2
            ? 'अनावश्यक खर्च र जोखिमपूर्ण लगानी टार्नुहोस्।'
            : 'खर्च सन्तुलित राख्दै शुभ दिनमा वित्तीय निर्णय लिनुहोस्।',
    },
    {
      id: 'wellness',
      label: 'Mind & Vitality',
      labelNe: 'स्वास्थ्य र मन',
      score: wellnessScore,
      note:
        wellnessScore >= 4
          ? 'Strong energy baseline; build sustainable exercise or meditation habits.'
          : wellnessScore <= 2
            ? 'Schedule intentional rest and lighter routines on low-score dips.'
            : 'Steady sleep and hydration keep your focus resilient all span.',
      noteNe:
        wellnessScore >= 4
          ? 'मन प्रफुल्ल र ऊर्जावान रहनेछ; नियमित व्यायाम र साधना अनुकूल।'
          : wellnessScore <= 2
            ? 'कम अङ्क भएका दिनमा पर्याप्त आराम र हल्का दिनचर्या अपनाउनुहोस्।'
            : 'सन्तुलित निद्रा र नियमित दिनचर्याले स्वास्थ्य स्थिर रहन्छ।',
    },
  ];

  return {
    period,
    daysCount,
    profileLabel: input.profileLabel,
    startAd: input.startAd,
    endAd: series[series.length - 1]?.ad ?? input.startAd,
    natalRashiIndex: rashiIdx,
    natalRashi: natalRashiMeta.name,
    natalRashiNe: natalRashiMeta.nameNe,
    averageScore,
    overallTone,
    headline,
    headlineNe,
    summary,
    summaryNe,
    domains,
    series,
    peakDays,
    cautionDays,
    majorEvents: majorEvents.slice(0, 6),
    majorEventsNe: majorEventsNe.slice(0, 6),
    sadeSatiNote,
    sadeSatiNoteNe,
  };
}

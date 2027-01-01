/**
 * Nepali Cina (चिना / Janma Patrika) & Complete Kundali Dossier Engine.
 *
 * Generates an authentic, printable birth dossier from either:
 *   1. Traditional BS date + Ghadi-Pala-Vipala since local sunrise, OR
 *   2. Gregorian AD date + local clock time (HH:MM) at any global city.
 *
 * Computes D1 (Lagna), D9 (Navamsha), and Chandra (Moon) charts, full
 * 108-pada Avakahada Chakra (including Nawaran naming syllable), birth
 * Panchang, Shadbala, Ashtakavarga, Vimshottari Mahadasha/Antardasha,
 * Sade Sati, and live Gochara transits—with a strict separation between
 * astronomical facts and traditional interpretive frameworks.
 *
 * @module cina
 */

import {
  computeSunriseSunsetUtc,
  daysToGhadiPala,
  formatNptTime,
  ghadiPalaToDays,
  gregorianToJd,
  norm360,
  weekdayIndex,
} from './astronomy';
import { adToBs, bsToAd } from './conversion';
import {
  getGlobalCityById,
  resolveCityUtcOffsetHours,
  type GlobalCity,
} from './data/global-cities';
import { computeAllGrahas, formatObserverTime } from './ephemeris';
import {
  computeGrahaAspects,
  computeNavagrahaChart,
  computeSadeSatiStatus,
  computeShodashvarga,
  computeVimshottariDasha,
} from './jyotish';
import { computeAshtakavarga, computeShadbala } from './jyotish-advanced';
import { getDayPanchang, NAKSHATRA_NAMES, NAKSHATRA_NAMES_NE, RASHI_NAMES, VARA_NAMES } from './panchang';
import { computeDoshaReport, type DoshaReport } from './personal-jyotish';
import type {
  AntardashaPeriod,
  AshtakavargaReport,
  CalendarProfile,
  DashaYearMode,
  DateParts,
  DayPanchang,
  GhadiPala,
  GrahaAspect,
  GrahaId,
  MahadashaPeriod,
  NavagrahaChart,
  SadeSatiReport,
  ShadbalaEntry,
  ShodashvargaMap,
  VimshottariTimeline,
} from './types';

export interface CinaInput {
  mode: 'bs-ghadi' | 'ad-clock';
  name?: string;
  bs?: DateParts;
  ghadi?: number;
  pala?: number;
  vipala?: number;
  ad?: DateParts;
  hours?: number;
  minutes?: number;
  observer?: GlobalCity | string;
  profile?: CalendarProfile;
  dashaYearMode?: DashaYearMode;
}

export interface AvakahadaChakra {
  nawaranSyllable: string;
  nawaranSyllableNe: string;
  rashi: string;
  rashiNe: string;
  rashiLord: GrahaId;
  nakshatra: string;
  nakshatraNe: string;
  nakshatraPada: number;
  nakshatraLord: GrahaId;
  varna: 'Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra';
  vashya: 'Chatushpada' | 'Manava' | 'Jalachara' | 'Vanachara' | 'Keeta';
  yoni: string;
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  nadi: 'Adi' | 'Madhya' | 'Antya';
  paya: 'Swarna (Gold)' | 'Rajata (Silver)' | 'Tamra (Copper)' | 'Loha (Iron)';
  tatva: 'Agni (Fire)' | 'Prithvi (Earth)' | 'Vayu (Air)' | 'Jala (Water)';
}

export interface NavamshaPlacement {
  id: GrahaId | 'Lagna';
  nameNe: string;
  rashiIndex: number;
  rashiName: string;
  rashiNameNe: string;
  isRetrograde?: boolean;
}

export interface GocharaTransitEntry {
  id: GrahaId;
  nameNe: string;
  transitRashi: string;
  houseFromNatalMoon: number;
  isRetrograde: boolean;
}

export interface CinaDossier {
  personName: string;
  profile: CalendarProfile;
  city: GlobalCity;
  utcOffsetHours: number;
  bs: DateParts;
  ad: DateParts;
  weekday: { name: string; nameNe: string };
  sunriseLocal: string;
  sunsetLocal: string;
  birthTimeLocal: string;
  birthTimeNpt: string;
  ghadiPalaFromSunrise: GhadiPala;
  birthJdUtc: number;
  panchangAtBirth: DayPanchang;
  avakahada: AvakahadaChakra;
  chartD1: NavagrahaChart;
  chartD9: NavamshaPlacement[];
  chandraLagnaIndex: number;
  moonShodashvarga: ShodashvargaMap;
  ashtakavarga: AshtakavargaReport;
  shadbala: ShadbalaEntry[];
  aspects: GrahaAspect[];
  dasha: VimshottariTimeline;
  currentDashaSummary: {
    mahadasha: MahadashaPeriod | null;
    antardasha: AntardashaPeriod | null;
  };
  doshas: DoshaReport;
  sadeSatiNow: SadeSatiReport;
  gocharaNow: GocharaTransitEntry[];
  interpretationBoundary: string;
}

// 27 Nakshatras x 4 Padas = 108 Classical Nawaran Aksharas (Roman + Devanagari)
const NAWARAN_108: readonly [string, string][] = [
  ['Chu', 'चु'], ['Che', 'चे'], ['Cho', 'चो'], ['La', 'ला'], // Ashwini
  ['Li', 'लि'], ['Lu', 'लु'], ['Le', 'ले'], ['Lo', 'लो'], // Bharani
  ['A', 'अ'], ['I', 'इ'], ['U', 'उ'], ['E', 'ए'], // Krittika
  ['O', 'ओ'], ['Va', 'वा'], ['Vi', 'वि'], ['Vu', 'वु'], // Rohini
  ['Ve', 'वे'], ['Vo', 'वो'], ['Ka', 'का'], ['Ki', 'कि'], // Mrigashira
  ['Ku', 'कु'], ['Gha', 'घ'], ['Nga', 'ङ'], ['Chha', 'छ'], // Ardra
  ['Ke', 'के'], ['Ko', 'को'], ['Ha', 'हा'], ['Hi', 'हि'], // Punarvasu
  ['Hu', 'हु'], ['He', 'हे'], ['Ho', 'हो'], ['Da', 'डा'], // Pushya
  ['Di', 'डि'], ['Du', 'डु'], ['De', 'डे'], ['Do', 'डो'], // Ashlesha
  ['Ma', 'मा'], ['Mi', 'मि'], ['Mu', 'मु'], ['Me', 'मे'], // Magha
  ['Mo', 'मो'], ['Ta', 'टा'], ['Ti', 'टि'], ['Tu', 'टु'], // Purva Phalguni
  ['Te', 'टे'], ['To', 'टो'], ['Pa', 'पा'], ['Pi', 'पि'], // Uttara Phalguni
  ['Pu', 'पु'], ['Sha', 'ष'], ['Na', 'ण'], ['Tha', 'ठ'], // Hasta
  ['Pe', 'पे'], ['Po', 'पो'], ['Ra', 'रा'], ['Ri', 'रि'], // Chitra
  ['Ru', 'रु'], ['Re', 'रे'], ['Ro', 'रो'], ['Ta', 'ता'], // Swati
  ['Ti', 'ति'], ['Tu', 'तु'], ['Te', 'ते'], ['To', 'तो'], // Vishakha
  ['Na', 'ना'], ['Ni', 'नि'], ['Nu', 'नु'], ['Ne', 'ने'], // Anuradha
  ['No', 'नो'], ['Ya', 'या'], ['Yi', 'यि'], ['Yu', 'यु'], // Jyeshtha
  ['Ye', 'ये'], ['Yo', 'यो'], ['Bha', 'भा'], ['Bhi', 'भि'], // Mula
  ['Bhu', 'भु'], ['Dha', 'धा'], ['Pha', 'फा'], ['Dha', 'ढा'], // Purva Ashadha
  ['Bhe', 'भे'], ['Bho', 'भो'], ['Ja', 'जा'], ['Ji', 'जि'], // Uttara Ashadha
  ['Ju', 'जु'], ['Je', 'जे'], ['Jo', 'जो'], ['Kha', 'खा'], // Shravana
  ['Ga', 'गा'], ['Gi', 'गि'], ['Gu', 'गु'], ['Ge', 'गे'], // Dhanishta
  ['Go', 'गो'], ['Sa', 'सा'], ['Si', 'सि'], ['Su', 'सु'], // Shatabhisha
  ['Se', 'से'], ['So', 'सो'], ['Da', 'दा'], ['Di', 'दि'], // Purva Bhadrapada
  ['Du', 'दु'], ['Tha', 'थ'], ['Jha', 'झ'], ['Nya', 'ञ'], // Uttara Bhadrapada
  ['De', 'दे'], ['Do', 'दो'], ['Cha', 'चा'], ['Chi', 'चि'], // Revati
];

const RASHI_LORDS: readonly GrahaId[] = [
  'Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury',
  'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter',
];

const VIMSHOTTARI_LORDS: readonly GrahaId[] = [
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
];

const NAK_YONI = [
  'Ashwa (Horse)', 'Gaja (Elephant)', 'Mesha (Sheep)', 'Sarpa (Serpent)', 'Sarpa (Serpent)',
  'Shwana (Dog)', 'Marjara (Cat)', 'Mesha (Sheep)', 'Marjara (Cat)', 'Mushaka (Rat)',
  'Mushaka (Rat)', 'Gau (Cow)', 'Mahisha (Buffalo)', 'Vyaghra (Tiger)', 'Mahisha (Buffalo)',
  'Vyaghra (Tiger)', 'Mriga (Deer)', 'Mriga (Deer)', 'Shwana (Dog)', 'Vanara (Monkey)',
  'Nakula (Mongoose)', 'Vanara (Monkey)', 'Simha (Lion)', 'Ashwa (Horse)', 'Simha (Lion)',
  'Gau (Cow)', 'Gaja (Elephant)',
] as const;

const NAK_GANA: readonly ('Deva' | 'Manushya' | 'Rakshasa')[] = [
  'Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya',
  'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya',
  'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa',
  'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa',
  'Manushya', 'Manushya', 'Deva',
];

const NAK_NADI: readonly ('Adi' | 'Madhya' | 'Antya')[] = [
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi',
  'Adi', 'Madhya', 'Antya',
];

const RASHI_VARNA: readonly ('Brahmin' | 'Kshatriya' | 'Vaishya' | 'Shudra')[] = [
  'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
  'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
  'Kshatriya', 'Vaishya', 'Shudra', 'Brahmin',
];

const RASHI_TATVA: readonly ('Agni (Fire)' | 'Prithvi (Earth)' | 'Vayu (Air)' | 'Jala (Water)')[] = [
  'Agni (Fire)', 'Prithvi (Earth)', 'Vayu (Air)', 'Jala (Water)',
  'Agni (Fire)', 'Prithvi (Earth)', 'Vayu (Air)', 'Jala (Water)',
  'Agni (Fire)', 'Prithvi (Earth)', 'Vayu (Air)', 'Jala (Water)',
];

const RASHI_VASHYA: readonly ('Chatushpada' | 'Manava' | 'Jalachara' | 'Vanachara' | 'Keeta')[] = [
  'Chatushpada', 'Chatushpada', 'Manava', 'Jalachara',
  'Vanachara', 'Manava', 'Manava', 'Keeta',
  'Manava', 'Jalachara', 'Manava', 'Jalachara',
];

function computePaya(lagnaRashiIdx: number, moonRashiIdx: number): AvakahadaChakra['paya'] {
  const houseFromLagna = ((moonRashiIdx - lagnaRashiIdx + 12) % 12) + 1;
  if (houseFromLagna === 1 || houseFromLagna === 6 || houseFromLagna === 11) return 'Swarna (Gold)';
  if (houseFromLagna === 2 || houseFromLagna === 5 || houseFromLagna === 9) return 'Rajata (Silver)';
  if (houseFromLagna === 3 || houseFromLagna === 7 || houseFromLagna === 10) return 'Tamra (Copper)';
  return 'Loha (Iron)';
}

export function computeAvakahadaChakra(
  moonSiderealLonDeg: number,
  lagnaRashiIndex: number
): AvakahadaChakra {
  const lon = norm360(moonSiderealLonDeg);
  const rIdx = Math.floor(lon / 30) % 12;
  const nakSpan = 360 / 27;
  const nakIdx = Math.floor(lon / nakSpan) % 27;
  const pada = (Math.floor((lon % nakSpan) / (nakSpan / 4)) % 4) + 1;
  const pada108 = Math.min(107, nakIdx * 4 + (pada - 1));
  const [ak, akNe] = NAWARAN_108[pada108] ?? ['A', 'अ'];

  return {
    nawaranSyllable: ak,
    nawaranSyllableNe: akNe,
    rashi: RASHI_NAMES[rIdx].name,
    rashiNe: RASHI_NAMES[rIdx].nameNe,
    rashiLord: RASHI_LORDS[rIdx],
    nakshatra: NAKSHATRA_NAMES[nakIdx],
    nakshatraNe: NAKSHATRA_NAMES_NE[nakIdx],
    nakshatraPada: pada,
    nakshatraLord: VIMSHOTTARI_LORDS[nakIdx % 9],
    varna: RASHI_VARNA[rIdx],
    vashya: RASHI_VASHYA[rIdx],
    yoni: NAK_YONI[nakIdx],
    gana: NAK_GANA[nakIdx],
    nadi: NAK_NADI[nakIdx],
    paya: computePaya(lagnaRashiIndex, rIdx),
    tatva: RASHI_TATVA[rIdx],
  };
}

/**
 * Generate a complete Nepali Cina / Janma Patrika dossier from either
 * traditional BS + Ghadi-Pala or Gregorian AD + Local Clock Time.
 */
export function generateCinaDossier(input: CinaInput): CinaDossier {
  const profile: CalendarProfile = input.profile ?? 'Surya-Nepal';
  const city: GlobalCity =
    typeof input.observer === 'string'
      ? getGlobalCityById(input.observer)
      : (input.observer ?? getGlobalCityById('kathmandu'));

  let ad: DateParts;
  let bs: DateParts;
  let birthJdUtc: number;
  let utcOffsetHours: number;

  if (input.mode === 'bs-ghadi') {
    if (!input.bs) throw new Error('BS date is required in bs-ghadi mode');
    bs = input.bs;
    ad = bsToAd(bs, profile);
    utcOffsetHours = resolveCityUtcOffsetHours(city, ad);
    const { sunriseJdUtc } = computeSunriseSunsetUtc(ad, city.latDeg, city.lonDeg, {
      elevationM: city.elevationM,
    });
    const offsetDays = ghadiPalaToDays({
      ghadi: input.ghadi ?? 0,
      pala: input.pala ?? 0,
      vipala: input.vipala ?? 0,
    });
    birthJdUtc = sunriseJdUtc + offsetDays;
  } else {
    if (!input.ad) throw new Error('AD date is required in ad-clock mode');
    ad = input.ad;
    bs = adToBs(ad, profile);
    utcOffsetHours = resolveCityUtcOffsetHours(city, ad);
    const hrs = input.hours ?? 6;
    const mins = input.minutes ?? 0;
    const utcHours = hrs + mins / 60 - utcOffsetHours;
    birthJdUtc = gregorianToJd(ad.year, ad.month, ad.day, utcHours);
  }

  const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(ad, city.latDeg, city.lonDeg, {
    elevationM: city.elevationM,
  });
  const gpSinceSunrise = daysToGhadiPala(
    birthJdUtc >= sunriseJdUtc ? birthJdUtc - sunriseJdUtc : birthJdUtc + 1 - sunriseJdUtc
  );

  const chartD1 = computeNavagrahaChart(birthJdUtc, profile, city);
  const moonG = chartD1.grahas.find((g) => g.id === 'Moon')!;
  const panchangAtBirth = getDayPanchang(ad, profile, city);
  const avakahada = computeAvakahadaChakra(moonG.siderealLonDeg, chartD1.lagnaRashi.index);

  const chartD9: NavamshaPlacement[] = [
    {
      id: 'Lagna',
      nameNe: 'लग्न',
      rashiIndex: chartD1.lagnaNavamsha.index,
      rashiName: chartD1.lagnaNavamsha.name,
      rashiNameNe: chartD1.lagnaNavamsha.nameNe,
    },
    ...chartD1.grahas.map((g) => ({
      id: g.id,
      nameNe: g.nameNe,
      rashiIndex: g.navamsha.index,
      rashiName: g.navamsha.name,
      rashiNameNe: g.navamsha.nameNe,
      isRetrograde: g.isRetrograde,
    })),
  ];

  const dasha = computeVimshottariDasha(
    moonG.siderealLonDeg,
    ad,
    input.dashaYearMode ?? 'solar'
  );
  const doshas = computeDoshaReport(chartD1);
  const moonShodashvarga = computeShodashvarga(moonG.siderealLonDeg);
  const ashtakavarga = computeAshtakavarga(chartD1);
  const shadbala = computeShadbala(chartD1);
  const aspects = computeGrahaAspects(chartD1.grahas);

  // Locate active Mahadasha & Antardasha for current date
  const nowDt = new Date();
  const nowInt =
    nowDt.getUTCFullYear() * 10000 + (nowDt.getUTCMonth() + 1) * 100 + nowDt.getUTCDate();
  const dateInt = (dp: DateParts) => dp.year * 10000 + dp.month * 100 + dp.day;
  const activeMaha =
    dasha.mahadashas.find((m) => nowInt >= dateInt(m.startAd) && nowInt <= dateInt(m.endAd)) ??
    dasha.mahadashas[0] ??
    null;
  const activeAntar =
    activeMaha?.antardashas.find((a) => nowInt >= dateInt(a.startAd) && nowInt <= dateInt(a.endAd)) ??
    activeMaha?.antardashas[0] ??
    null;

  // Live current Gochara & Sade Sati
  const nowJd = Date.now() / 86400000 + 2440587.5;
  const nowGrahas = computeAllGrahas(nowJd, profile).grahas;
  const nowSat = nowGrahas.find((g) => g.id === 'Saturn')!;
  const sadeSatiNow = computeSadeSatiStatus(moonG.rashi.index, nowSat.rashi.index);
  const gocharaNow: GocharaTransitEntry[] = nowGrahas.map((g) => ({
    id: g.id,
    nameNe: g.nameNe,
    transitRashi: g.rashi.name,
    houseFromNatalMoon: ((g.rashi.index - moonG.rashi.index + 12) % 12) + 1,
    isRetrograde: g.isRetrograde,
  }));

  const dow = weekdayIndex(ad);

  return {
    personName: input.name?.trim() || `Janma Patrika (${bs.year}-${String(bs.month).padStart(2, '0')}-${String(bs.day).padStart(2, '0')} BS)`,
    profile,
    city,
    utcOffsetHours,
    bs,
    ad,
    weekday: VARA_NAMES[dow],
    sunriseLocal: formatObserverTime(sunriseJdUtc, utcOffsetHours, true),
    sunsetLocal: formatObserverTime(sunsetJdUtc, utcOffsetHours, true),
    birthTimeLocal: formatObserverTime(birthJdUtc, utcOffsetHours, true),
    birthTimeNpt: formatNptTime(birthJdUtc, true),
    ghadiPalaFromSunrise: gpSinceSunrise,
    birthJdUtc,
    panchangAtBirth,
    avakahada,
    chartD1,
    chartD9,
    chandraLagnaIndex: moonG.rashi.index,
    moonShodashvarga,
    ashtakavarga,
    shadbala,
    aspects,
    dasha,
    currentDashaSummary: {
      mahadasha: activeMaha,
      antardasha: activeAntar,
    },
    doshas,
    sadeSatiNow,
    gocharaNow,
    interpretationBoundary: `Astronomical coordinates (${profile} profile, Ayanamsa ${chartD1.ayanamsaDeg.toFixed(3)}°) and Parashari tables (Avakahada, Shodashvarga, Ashtakavarga, Shadbala, Vimshottari) are deterministic mathematical outputs; any predictive significance is traditional Jyotish interpretation.`,
  };
}

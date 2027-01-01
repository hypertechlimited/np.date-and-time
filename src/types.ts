/**
 * Shared types for nMiti Core.
 *
 * Every calculated or verified calendar value carries explicit provenance
 * metadata via SourcedValue<T> so official and computed outputs are never
 * mixed silently.
 */

export type CalendarProfile = 'Surya-Nepal' | 'Ketaki-Nepal' | 'Modern-Drik';
export type AyanamsaSystem = 'surya' | 'ketaki' | 'lahiri' | 'raman' | 'kp' | 'true-chitra';
export type ValueStatus = 'official' | 'computed' | 'projected';

export interface AtmosphericOptions {
  /** Observer altitude above mean sea level in meters (for horizon dip & pressure) */
  elevationM?: number;
  /** Ambient pressure in hPa (auto-estimated from barometric formula if omitted) */
  pressureHpa?: number;
  /** Ambient temperature in Celsius (default: 15°C sea-level lapse-adjusted) */
  tempC?: number;
}

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface TimeParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export interface GhadiPala {
  ghadi: number;
  pala: number;
  vipala: number;
}

export interface SourcedValue<T> {
  value: T;
  status: ValueStatus;
  profile: CalendarProfile;
  rule: string;
  source: string;
  confidence: number;
}

export interface NepaliDate extends DateParts {
  toAD(): DateParts;
  toString(): string;
}

export interface GregorianDate extends DateParts {
  toBS(): NepaliDate;
}

export interface SuryaOptions {
  /** Lunar apogee bija revolutions per mahayuga (R17/OSN: -4 -> 488,199; classical: 0 -> 488,203) */
  lunarApogeeBija?: number;
  /** Apply equation-of-time bhujantara correction to Moon & nodes */
  includeBhujantara?: boolean;
  /** Apply classical udayantara (obliquity equation of time) correction */
  includeUdayantara?: boolean;
  /** Geographic meridian in degrees East for deshantara (default: Ujjain 75.7885°) */
  primeMeridianLon?: number;
}

export interface SunMoonState {
  /** Julian Day (UTC) */
  jdUtc: number;
  /** Sidereal solar longitude in degrees [0, 360) */
  sunLongitude: number;
  /** Sidereal lunar longitude in degrees [0, 360) */
  moonLongitude: number;
  /** Sidereal Rahu (ascending lunar node) longitude in degrees [0, 360) */
  rahuLongitude: number;
  /** Sidereal Ketu (descending lunar node) longitude in degrees [0, 360) */
  ketuLongitude: number;
  /** Instantaneous daily motion of Sun (deg/day) */
  sunDailyMotion: number;
  /** Instantaneous daily motion of Moon (deg/day) */
  moonDailyMotion: number;
  /** Ayanamsa applied/implied in degrees */
  ayanamsaDeg: number;
  /** Profile used for the calculation */
  profile: CalendarProfile;
}

export interface PanchangLimb {
  index: number;
  name: string;
  nameNe: string;
  /** NPT time (UTC+5:45) when the limb ends, if within the next ~32h */
  endsAt: string;
  /** Traditional duration from Kathmandu sunrise to limb end in ghadi-pala */
  endsAtGhadiPala: GhadiPala;
  /** Absolute Julian Day (UTC) when the limb ends */
  endJdUtc: number;
}

export interface TithiInfo extends PanchangLimb {
  paksha: 'Shukla' | 'Krishna';
  pakshaNe: string;
  pakshaDay: number;
  /** True if the same tithi holds at two consecutive sunrises */
  isVriddhi: boolean;
  /** Index(es) of skipped tithi(s) ending before next sunrise without touching either sunrise */
  kshayaTithiIndices: number[];
}

export interface NakshatraInfo extends PanchangLimb {
  pada: number;
}

export interface MuhurtaWindow {
  label: string;
  startNpt: string;
  endNpt: string;
}

export interface NepalSambatDate {
  year: number;
  monthIndex: number;
  monthName: string;
  monthNameNe: string;
  isAdhik: boolean;
  paksha: 'Thwa' | 'Ga';
  pakshaNe: string;
  tithiDay: number;
}

export interface DayPanchang {
  bs: DateParts;
  ad: DateParts;
  profile: CalendarProfile;
  sunriseNpt: string;
  sunsetNpt: string;
  sunriseJdUtc: number;
  sunsetJdUtc: number;
  dayLengthMinutes: number;
  vara: { index: number; name: string; nameNe: string };
  tithi: SourcedValue<TithiInfo>;
  nakshatra: SourcedValue<NakshatraInfo>;
  yoga: SourcedValue<PanchangLimb>;
  karana: SourcedValue<PanchangLimb>;
  lunarMonth: SourcedValue<{
    index: number;
    name: string;
    nameNe: string;
    isAdhik: boolean;
  }>;
  nepalSambat: SourcedValue<NepalSambatDate>;
  sunRashi: { index: number; name: string; nameNe: string };
  moonRashi: { index: number; name: string; nameNe: string };
  ayana: 'Uttarayana' | 'Dakshinayana';
  ritu: { name: string; nameNe: string };
  muhurta: {
    brahmaMuhurta: MuhurtaWindow;
    abhijitMuhurta: MuhurtaWindow;
    rahuKaal: MuhurtaWindow;
    yamaganda: MuhurtaWindow;
    gulikaKaal: MuhurtaWindow;
  };
  sunLongitude: number;
  moonLongitude: number;
  rahuLongitude: number;
  ketuLongitude: number;
  /** Optional profile divergence summary */
  profileNote?: string;
}

export interface FestivalRule {
  id: string;
  name: string;
  nameNe: string;
  lunarMonthIndex: number;
  paksha: 'Shukla' | 'Krishna';
  tithiDay: number;
  observance: 'sunrise' | 'afternoon' | 'midnight' | 'chirdaha' | 'next-sunrise';
  region: 'All Nepal' | 'Hills' | 'Terai';
  ruleCitation: string;
  reviewStatus: 'pending-review' | 'reviewed';
}

export interface ResolvedFestival {
  id: string;
  name: string;
  nameNe: string;
  region: 'All Nepal' | 'Hills' | 'Terai';
  bs: DateParts;
  ad: DateParts;
  tithiName: string;
  observance: FestivalRule['observance'];
  provenance: SourcedValue<string>;
}

export interface ObserverLocation {
  id: string;
  name: string;
  latDeg: number;
  lonDeg: number;
  tzOffsetHours: number;
  elevationM?: number;
}

export type GrahaId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type PlanetaryDignity =
  | 'Exalted'
  | 'Own'
  | 'Debilitated'
  | 'Neutral';

export interface GrahaPosition {
  id: GrahaId;
  nameNe: string;
  profile: CalendarProfile;
  /** Mean sidereal longitude in degrees [0, 360) */
  meanLonDeg: number;
  /** Manda correction (equation of center) in degrees */
  mandaEqDeg: number;
  /** Sighra correction (parallax/geocentric shift) in degrees (0 for Sun/Moon/Nodes) */
  sighraEqDeg: number;
  /** Final true geocentric sidereal longitude in degrees [0, 360) */
  siderealLonDeg: number;
  /** Tropical longitude in degrees [0, 360) */
  tropicalLonDeg: number;
  /** Ecliptic latitude in degrees */
  eclipticLatDeg: number;
  /** Instantaneous daily motion in degrees/day (negative when retrograde) */
  dailyMotionDeg: number;
  isRetrograde: boolean;
  isCombust: boolean;
  rashi: { index: number; name: string; nameNe: string; degreeInSign: number };
  navamsha: { index: number; name: string; nameNe: string };
  nakshatra: { index: number; name: string; nameNe: string; pada: number };
  dignity: PlanetaryDignity;
}

export interface BhavaCusp {
  house: number;
  rashiIndex: number;
  rashiName: string;
  wholeSignStartDeg: number;
  sripatiCuspDeg: number;
}

export interface NavagrahaChart {
  jdUtc: number;
  profile: CalendarProfile;
  observer: ObserverLocation;
  deltaTSeconds: number;
  ayanamsaDeg: number;
  gmstDeg: number;
  lstDeg: number;
  lagnaSiderealDeg: number;
  lagnaRashi: { index: number; name: string; nameNe: string; degreeInSign: number };
  lagnaNavamsha: { index: number; name: string; nameNe: string };
  mcSiderealDeg: number;
  grahas: GrahaPosition[];
  bhavas: BhavaCusp[];
}

export interface SunriseComparison {
  observer: ObserverLocation;
  ad: DateParts;
  modernSunriseNpt: string;
  modernSunsetNpt: string;
  modernDayMinutes: number;
  classicalSunriseNpt: string;
  classicalSunsetNpt: string;
  classicalDayMinutes: number;
  sunriseDiffSeconds: number;
  sunsetDiffSeconds: number;
  charakhandaMin: number;
  deshantaraMin: number;
  bhujantaraMin: number;
}

export interface ChoghadiyaSlot {
  index: number;
  period: 'day' | 'night';
  name: 'Udveg' | 'Char' | 'Labh' | 'Amrit' | 'Kaal' | 'Shubh' | 'Rog';
  ruler: GrahaId;
  quality: 'auspicious' | 'neutral' | 'inauspicious';
  startNpt: string;
  endNpt: string;
}

export interface HoraSlot {
  index: number;
  period: 'day' | 'night';
  ruler: GrahaId;
  startNpt: string;
  endNpt: string;
}

export interface SpecialYogaHit {
  name: string;
  kind: 'auspicious' | 'caution';
  rule: string;
}

export interface AntardashaPeriod {
  lord: GrahaId;
  years: number;
  startAd: DateParts;
  endAd: DateParts;
}

export interface MahadashaPeriod {
  lord: GrahaId;
  years: number;
  remainingYears: number;
  startAd: DateParts;
  endAd: DateParts;
  antardashas: AntardashaPeriod[];
}

export interface VimshottariTimeline {
  birthNakshatra: string;
  birthNakshatraLord: GrahaId;
  fractionElapsed: number;
  mahadashas: MahadashaPeriod[];
}

export interface EclipseEvent {
  kind: 'solar' | 'lunar';
  phaseType: 'total' | 'annular' | 'partial' | 'penumbral';
  maxJdUtc: number;
  nptDate: DateParts;
  nptTime: string;
  moonLatDeg: number;
  nodeDistDeg: number;
  magnitude: number;
  suryaMoonLatDeg: number;
  suryaAgrees: boolean;
  rule: string;
  /** Local observer visibility & contact times (optional when queried without observer) */
  visibleLocally: boolean;
  bodyAltitudeDeg: number;
  contactStartNpt?: string;
  contactEndNpt?: string;
  /** Exact UTC Julian Days for contact instants & Sutak start */
  contactStartJdUtc?: number;
  contactEndJdUtc?: number;
  c2JdUtc?: number;
  c3JdUtc?: number;
  sutakStartJdUtc?: number;
  /** Estimated C2 (totality/annularity start) NPT time when applicable */
  c2Npt?: string;
  /** Estimated C3 (totality/annularity end) NPT time when applicable */
  c3Npt?: string;
  /** Estimated disk obscuration percentage [0..100] */
  obscurationPct?: number;
  /** Dimensionless Besselian closest-approach gamma */
  gamma?: number;
  durationMinutes: number;
  sutakStartNpt?: string;
  sutakEndNpt?: string;
  /** Approximate central path coordinates (lat/lon) for solar eclipses */
  pathSample?: Array<{ latDeg: number; lonDeg: number; utcTime: string }>;
}

export type BhadraResidence = 'Svarga' | 'Prithvi' | 'Patala';

export type DashaYearMode = 'solar' | 'sidereal' | 'savana';

export type VargaDivision =
  | 'D1' | 'D2' | 'D3' | 'D4' | 'D7' | 'D9' | 'D10' | 'D12'
  | 'D16' | 'D20' | 'D24' | 'D27' | 'D30' | 'D40' | 'D45' | 'D60';

export type ShodashvargaMap = Record<
  VargaDivision,
  { rashiIndex: number; rashiName: string; rashiNameNe: string }
>;

export interface SadeSatiReport {
  natalMoonRashiIndex: number;
  natalMoonRashiName: string;
  transitSaturnRashiIndex: number;
  transitSaturnRashiName: string;
  houseFromMoon: number;
  phase: 'None' | 'Rising (12th)' | 'Peak (1st)' | 'Setting (2nd)';
  isActive: boolean;
}

export interface GrahaAspect {
  from: GrahaId;
  toRashiIndex: number;
  toRashiName: string;
  aspectHouse: number;
  isSpecial: boolean;
}

export interface BirthRecordInput {
  bs: DateParts;
  ghadi: number;
  pala: number;
  vipala?: number;
  observer?: ObserverLocation;
  profile?: CalendarProfile;
  dashaYearMode?: DashaYearMode;
}

export interface BirthRecordResult {
  input: BirthRecordInput;
  ad: DateParts;
  sunriseNpt: string;
  birthTimeNpt: string;
  birthJdUtc: number;
  chart: NavagrahaChart;
  dasha: VimshottariTimeline;
  moonShodashvarga: ShodashvargaMap;
  sadeSatiNow: SadeSatiReport;
}

export interface EkadashiEntry {
  bs: DateParts;
  ad: DateParts;
  lunarMonthName: string;
  paksha: 'Shukla' | 'Krishna';
  name: string;
  isDashamiViddha: boolean;
  smartaAd: DateParts;
  vaishnavaAd: DateParts;
  provenance: SourcedValue<string>;
}

export interface PitruPakshaEntry {
  tithiDay: number;
  tithiName: string;
  bs: DateParts;
  ad: DateParts;
  aparahnaWindowNpt: string;
  overlapMinutes: number;
}

export interface HistoricalBenchmarkReport {
  spanYears: number;
  minBsYear: number;
  maxBsYear: number;
  totalMonthsChecked: number;
  allRoundTripsPassed: boolean;
  allLengthsValid: boolean;
  meanSuryaDrikSunDeltaDeg: number;
  meanSuryaDrikMoonDeltaDeg: number;
  schemaValid: boolean;
  schemaErrors: string[];
  elapsedMs: number;
}

// ── v0.6–v0.8: Phenomena, Deep Jyotish, Muhurat, Cultural/Civic & 3-Way Diff ──

export interface CombustionReport {
  id: GrahaId;
  nameNe: string;
  elongationFromSunDeg: number;
  orbDeg: number;
  isCombust: boolean;
  isRetrograde: boolean;
  statusLabel: 'Udaya (Visible)' | 'Asta (Combust)';
}

export interface UdayastaWindow {
  id: GrahaId;
  nameNe: string;
  event: 'Asta (Set)' | 'Udaya (Rise)';
  jdUtc: number;
  ad: DateParts;
  bs: DateParts;
  nptTime: string;
  elongationDeg: number;
}

export interface GrahaYuddhaEvent {
  planetA: GrahaId;
  planetB: GrahaId;
  jdUtc: number;
  ad: DateParts;
  bs: DateParts;
  separationDeg: number;
  winner: GrahaId;
  note: string;
}

export interface GocharaIngress {
  planet: GrahaId;
  kind: 'rashi' | 'nakshatra';
  fromName: string;
  toName: string;
  toIndex: number;
  jdUtc: number;
  ad: DateParts;
  bs: DateParts;
  nptTime: string;
}

export interface AshtakavargaTable {
  planet: Exclude<GrahaId, 'Rahu' | 'Ketu'>;
  /** 12 sign bindus indexed by Rashi 0=Mesha..11=Meena */
  bindus: number[];
  total: number;
}

export interface AshtakavargaReport {
  bhinnashtakavarga: AshtakavargaTable[];
  /** Sum across all 7 classical planets per Rashi (invariant sum = 337) */
  sarvashtakavarga: number[];
  grandTotal: number;
}

export interface ShadbalaEntry {
  planet: Exclude<GrahaId, 'Rahu' | 'Ketu'>;
  sthanaBala: number;
  digBala: number;
  kalaBala: number;
  cheshtaBala: number;
  naisargikaBala: number;
  drikBala: number;
  totalShashtiamshas: number;
  totalRupas: number;
  requiredRupas: number;
  ratio: number;
  meetsMinimum: boolean;
}

export interface GunMilanKoota {
  name: string;
  maxPoints: number;
  score: number;
  boyValue: string;
  girlValue: string;
  note: string;
}

export interface GunMilanReport {
  kootas: GunMilanKoota[];
  totalScore: number;
  maxScore: 36;
  verdict: 'Excellent' | 'Good' | 'Average' | 'Caution';
  cancellations: string[];
}

export type MuhuratType = 'bibaha' | 'bratabandha' | 'griha-pravesh' | 'pasni';

export interface MuhuratCandidate {
  type: MuhuratType;
  bs: DateParts;
  ad: DateParts;
  vara: string;
  tithiName: string;
  nakshatraName: string;
  yogaName: string;
  score: number;
  reasons: string[];
  caveats: string[];
}

export interface RajpatraHoliday {
  id: string;
  bsYear: number;
  bs?: DateParts;
  ad?: DateParts;
  name: string;
  nameNe: string;
  category: 'national' | 'women-only' | 'regional' | 'ethnic' | 'valley-only' | 'festival-block';
  gazetteSource: string;
  tier: 'secondary-reference' | 'official-gazette';
  note?: string;
}

export interface LhosarDate {
  tradition: 'Tamu Lhosar' | 'Sonam Lhosar' | 'Gyalpo Lhosar';
  traditionNe: string;
  bs: DateParts;
  ad: DateParts;
  rule: string;
  confidence: number;
}

export interface HijriDate {
  year: number;
  month: number;
  monthName: string;
  day: number;
  uncertaintyDays: 1;
}

export interface NewariFestivalEntry {
  id: string;
  name: string;
  nameNe: string;
  bs: DateParts;
  ad: DateParts;
  nepalSambat: string;
  rule: string;
}

export interface ThreeProfileDayDiff {
  ad: DateParts;
  bs: Record<CalendarProfile, DateParts>;
  tithi: Record<CalendarProfile, string>;
  moonDeltaSuryaKetakiDeg: number;
  moonDeltaKetakiDrikDeg: number;
  moonDeltaSuryaDrikDeg: number;
  sunDeltaSuryaKetakiDeg: number;
  sunDeltaKetakiDrikDeg: number;
  allTithisAgree: boolean;
}




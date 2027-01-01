/**
 * nMiti Core — Nepal-accurate Bikram Sambat calendar, Panchang, Nepal Sambat,
 * Navagraha ephemeris, Shodashvarga, Lagna/Bhava/Dasha, local eclipse & Sutak
 * prediction, Ekadashi/Pitru Paksha, ICS export, and verification benchmarks.
 *
 * Zero third-party runtime dependencies. Every calculated value carries
 * explicit provenance metadata (status, profile, rule, source, confidence).
 *
 * @packageDocumentation
 */

export const VERSION = '0.9.0';
export const CALENDAR_RULE = 'Surya-Ketaki-Drik-1.0';
export const DATA_VERSION = '2082-83-secondary-ref';

export type {
  CalendarProfile,
  AyanamsaSystem,
  AtmosphericOptions,
  ValueStatus,
  DateParts,
  TimeParts,
  GhadiPala,
  NepaliDate as NepaliDateShape,
  GregorianDate,
  SourcedValue,
  SuryaOptions,
  SunMoonState,
  PanchangLimb,
  TithiInfo,
  NakshatraInfo,
  MuhurtaWindow,
  NepalSambatDate,
  DayPanchang,
  FestivalRule,
  ResolvedFestival,
  ObserverLocation,
  GrahaId,
  PlanetaryDignity,
  GrahaPosition,
  BhavaCusp,
  NavagrahaChart,
  SunriseComparison,
  ChoghadiyaSlot,
  HoraSlot,
  SpecialYogaHit,
  AntardashaPeriod,
  MahadashaPeriod,
  VimshottariTimeline,
  EclipseEvent,
  BhadraResidence,
  DashaYearMode,
  VargaDivision,
  ShodashvargaMap,
  SadeSatiReport,
  GrahaAspect,
  BirthRecordInput,
  BirthRecordResult,
  EkadashiEntry,
  PitruPakshaEntry,
  HistoricalBenchmarkReport,
  CombustionReport,
  UdayastaWindow,
  GrahaYuddhaEvent,
  GocharaIngress,
  AshtakavargaTable,
  AshtakavargaReport,
  ShadbalaEntry,
  GunMilanKoota,
  GunMilanReport,
  MuhuratType,
  MuhuratCandidate,
  RajpatraHoliday,
  LhosarDate,
  HijriDate,
  NewariFestivalEntry,
  ThreeProfileDayDiff,
} from './types';

export {
  KATHMANDU_LAT,
  KATHMANDU_LON,
  NPT_OFFSET_HOURS,
  UJJAIN_LON,
  computeSunMoon,
  computeSuryaNepal,
  computeKetakiNepal,
  computeModernDrik,
  computeSuryaAyanamsaDeg,
  computeAyanamsaDeg,
  computeSunriseZenithDeg,
  evaluateChebyshev,
  computeSunriseSunsetUtc,
  findSankrantiJdUtc,
  daysToGhadiPala,
  ghadiPalaToDays,
  formatNptTime,
  gregorianToJd,
  jdToGregorian,
  jdToNptDate,
  weekdayIndex,
  addAdDays,
  adDiffDays,
  norm360,
  signedDiffDeg,
} from './astronomy';

export {
  OBSERVER_PRESETS,
  GRAHA_NAMES_NE,
  getDignity,
  computeNavamshaIndex,
  estimateDeltaTSeconds,
  computeNutationAndObliquity,
  formatObserverTime,
  computeTopocentricMoonLongitudeDeg,
  computeModernMoonLatitudeDeg,
  computeModernMoonDistanceKm,
  computeAllGrahas,
  compareSunrises,
} from './ephemeris';

export {
  computeGmstDeg,
  computeLagnaAndMcTropical,
  computeNavagrahaChart,
  computeChoghadiya,
  computeHora,
  evaluateSpecialYogas,
  computeVimshottariDasha,
  computeShodashvarga,
  computeSadeSatiStatus,
  computeGrahaAspects,
  convertGhadiPalaBirthRecord,
} from './jyotish';

export {
  findEclipsesInYear,
  computeEclipseVisibilityMap,
  findUpcomingEclipse,
  evaluateEclipseCountdown,
} from './eclipses';
export type {
  EclipseVisibilityMap,
  UpcomingEclipseQuery,
  EclipseCountdownStage,
  EclipseCountdownState,
} from './eclipses';

export {
  BS_MIN_YEAR,
  BS_MAX_YEAR,
  BS_MONTH_NAMES,
  BS_MONTH_NAMES_NE,
  FROZEN_FORECAST_2084,
  bsToAd,
  adToBs,
  bsToAdSourced,
  adToBsSourced,
  getBsYearEntry,
  getTodayNpt,
  isValidBsDate,
  isValidBsDateStrict,
  isValidAdDate,
  GOLDEN_ANCHORS,
} from './conversion';
export type { BSYearEntry } from './conversion';

export { NepaliDate } from './nepali-date';

export {
  VARA_NAMES,
  RASHI_NAMES,
  RITU_NAMES,
  TITHI_NAMES,
  TITHI_NAMES_NE,
  NAKSHATRA_NAMES,
  NAKSHATRA_NAMES_NE,
  YOGA_NAMES,
  YOGA_NAMES_NE,
  getDayPanchang,
} from './panchang';

export {
  NS_MONTH_NAMES,
  NS_MONTH_NAMES_NE,
  deriveNepalSambat,
  getNepalSambatAtJd,
} from './nepal-sambat';

export {
  FESTIVAL_RULES,
  computeTithiOverlapMinutes,
  resolveFestivalsForYear,
  resolveEkadashisForYear,
  resolvePitruPakshaForYear,
} from './festivals';

export {
  generateFestivalsIcs,
  generateEkadashiIcs,
  generateRajpatraIcs,
  generateGlobalSaaitIcs,
  generateEclipseIcs,
} from './ics';

export { toDevanagariDigits, fromDevanagariDigits, WEEKDAY_SHORT, AD_MONTH_LABELS, UI_STRINGS } from './i18n';
export type { Locale } from './i18n';

export { validateGoldenAnchorsSchema, runHistoricalBenchmark } from './benchmarks';

export {
  REFERENCE_MONTH_TABLES,
  PARTIAL_QUARTER_REFERENCES,
} from './data/reference-tables';
export type { ReferenceMonthTable } from './data/reference-tables';

export {
  getCombustionStatuses,
  findUdayastaEvents,
  findGrahaYuddhaEvents,
  findGocharaIngresses,
} from './phenomena';

export {
  computeAshtakavarga,
  computeShadbala,
  computeGunMilan,
  findMuhurats,
} from './jyotish-advanced';

export { RAJPATRA_HOLIDAYS, getRajpatraHolidays } from './data/rajpatra-holidays';

export {
  HIJRI_MONTH_NAMES,
  computeHijriDate,
  resolveLhosarDates,
  resolveNewariFestivals,
  compareDayAcrossProfiles,
} from './cultural';

export {
  findBoundaryDays,
  compareProfiles,
  runAblationStudy,
  scoreReferenceDatasets,
} from './diagnostics';
export type {
  TithiBoundaryEvent,
  SankrantiBoundaryEvent,
  BoundaryReport,
  ProfileComparisonReport,
  AblationResult,
  ReferenceScore,
} from './diagnostics';

export { NEPAL_77_DISTRICTS } from './data/nepal-districts';
export type { NepalDistrictCity } from './data/nepal-districts';

export {
  GLOBAL_CITIES,
  WORLD_LANDMASSES,
  createCustomGlobalCity,
  searchGlobalCities,
  resolveCityUtcOffsetHours,
  getGlobalCityById,
  haversineDistanceKm,
  findNearestGlobalCity,
} from './data/global-cities';
export type {
  WorldRegion,
  GlobalCity,
  WorldLandmass,
  CustomCityInput,
  NearestCityMatch,
} from './data/global-cities';

export { PUBLISHED_SAAIT_REFS, findPublishedSaaitRef } from './data/saait-references';
export type { PublishedSaaitRef } from './data/saait-references';

export {
  SAAIT_FESTIVAL_META,
  CHIME_BELL_PRESETS,
  resolveGlobalSaaitForCity,
  resolveAllMajorSaaitsForCity,
  resolveGlobalSaaitMatrix,
  getSaaitPeakUtcMs,
  evaluateSaaitChimeAlert,
} from './saait';
export type {
  SaaitFestivalId,
  SaaitFestivalMeta,
  GlobalSaaitResult,
  ChimeBellPreset,
  ChimeBellPresetMeta,
  SaaitChimeEvaluation,
} from './saait';

export { computeAvakahadaChakra, generateCinaDossier } from './cina';
export type {
  CinaInput,
  AvakahadaChakra,
  NavamshaPlacement,
  GocharaTransitEntry,
  CinaDossier,
} from './cina';

export {
  computeTaraBala,
  computeChandraBala,
  computePersonalDayBriefing,
  computeDailyHoroscopeForecast,
  computePeriodHoroscopeForecast,
  computeDoshaReport,
  compareCinaProfiles,
} from './personal-jyotish';
export type {
  TaraBalaResult,
  ChandraBalaResult,
  PersonalDayBriefing,
  HoroscopeDomainScore,
  TransitInfluence,
  DailyHoroscopeForecast,
  PeriodHoroscopeDayPoint,
  PeriodHoroscopeForecast,
  DoshaReport,
  ProfileCompatibilityReport,
} from './personal-jyotish';

export { encryptBackupPayload, decryptBackupPayload } from './backup';
export type { EncryptedBackupEnvelope } from './backup';

export { SECONDARY_REFERENCE_BENCHMARKS } from './data/secondary-benchmarks';
export type { AnchorSourceType, VerificationAnchor } from './data/secondary-benchmarks';

export {
  parseAnchorInput,
  scoreVerificationAnchors,
  buildVerificationReportJson,
} from './verification';
export type {
  AnchorParseResult,
  ProfileAnchorResult,
  ScoredAnchorRow,
  ProfileAggregateScore,
  VerificationScoreReport,
} from './verification';

export { buildThreeProfileYearDiff } from './profile-diff';
export type {
  ThreeProfileDisagreementRow,
  ThreeProfileYearDiffReport,
} from './profile-diff';

export { planRecurringTithiDates, generateTithiPlannerIcs } from './reminders';
export type {
  TithiReminderKind,
  TithiPlannerInput,
  PlannedTithiOccurrence,
  TithiPlannerResult,
} from './reminders';

export {
  sanitizeCustomEvents,
  resolveCustomEventsForBsYear,
  resolveCustomEventsForAdDate,
  generateCustomEventsIcs,
  generateCustomEventsCsv,
} from './custom-events';
export type {
  CustomEventCategory,
  CustomEventRecurrence,
  CustomEventRule,
  ResolvedCustomEvent,
} from './custom-events';

export {
  generateMonthPanchangCsv,
  generateProfileDiffCsv,
  generateEclipsesCsv,
} from './exports';


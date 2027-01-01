/**
 * Global Saait (Auspicious Festival Timing) Engine for nMiti Core.
 *
 * Computes city-specific local festival dates, peak Shubha Saait times,
 * broader auspicious household windows, ritual facing directions (Disha Shoola),
 * and transparent scoring breakdowns for any city on Earth using local sunrise,
 * sunset, Tithi overlap, Abhijit Muhurta, Choghadiya, Hora, Rahu Kaal avoidance,
 * and eclipse/Sutak exclusion.
 *
 * Strictly separates published committee reference data (`status: 'secondary-reference'`)
 * from computed Saaits (`status: 'computed' | 'projected'`).
 *
 * @module saait
 */

import {
  addAdDays,
  adDiffDays,
  computeSunMoon,
  computeSunriseSunsetUtc,
  findSankrantiJdUtc,
  gregorianToJd,
  jdToGregorian,
  norm360,
  signedDiffDeg,
  weekdayIndex,
} from './astronomy';
import { adToBs, bsToAd, getBsYearEntry } from './conversion';
import {
  GLOBAL_CITIES,
  getGlobalCityById,
  resolveCityUtcOffsetHours,
  type GlobalCity,
  type WorldRegion,
} from './data/global-cities';
import { findPublishedSaaitRef, type PublishedSaaitRef } from './data/saait-references';
import { findEclipsesInYear } from './eclipses';
import { formatObserverTime } from './ephemeris';
import { resolveFestivalsForYear } from './festivals';
import { computeChoghadiya, computeHora, computeLagnaAndMcTropical } from './jyotish';
import { RASHI_NAMES, TITHI_NAMES } from './panchang';
import type { CalendarProfile, DateParts, GrahaId, SourcedValue } from './types';

export type SaaitFestivalId =
  | 'vijaya-dashami'
  | 'ghatasthapana'
  | 'bhai-tika'
  | 'laxmi-puja'
  | 'govardhan-mha-puja'
  | 'mahashivaratri'
  | 'janmashtami'
  | 'haritalika-teej'
  | 'akshaya-tritiya'
  | 'chaite-dashain'
  | 'maghe-sankranti'
  | 'fagu-purnima';

export interface SaaitFestivalMeta {
  id: SaaitFestivalId;
  name: string;
  nameNe: string;
  kaalKind: 'morning-abhijit' | 'midday-abhijit' | 'pradosha' | 'nishita' | 'sankranti';
  targetTithi1to30?: number;
  ruleSummary: string;
}

export const SAAIT_FESTIVAL_META: readonly SaaitFestivalMeta[] = [
  {
    id: 'vijaya-dashami',
    name: 'Vijaya Dashami (Tika)',
    nameNe: 'विजया दशमी (टीका)',
    kaalKind: 'midday-abhijit',
    targetTithi1to30: 10,
    ruleSummary: 'Ashwin Shukla Dashami · Abhijit / Shubha Choghadiya avoiding Rahu Kaal',
  },
  {
    id: 'ghatasthapana',
    name: 'Ghatasthapana (Jamara)',
    nameNe: 'घटस्थापना',
    kaalKind: 'morning-abhijit',
    targetTithi1to30: 1,
    ruleSummary: 'Ashwin Shukla Pratipada · Morning Pratah / Abhijit window avoiding Chitra-Vaidhriti',
  },
  {
    id: 'bhai-tika',
    name: 'Bhai Tika / Kija Puja',
    nameNe: 'भाइटीका / किजा पूजा',
    kaalKind: 'midday-abhijit',
    targetTithi1to30: 17,
    ruleSummary: 'Kartik Shukla Dwitiya · Midday Abhijit / Labha-Amrit window avoiding Rahu Kaal',
  },
  {
    id: 'laxmi-puja',
    name: 'Laxmi Puja (Deepawali)',
    nameNe: 'लक्ष्मी पूजा',
    kaalKind: 'pradosha',
    targetTithi1to30: 30,
    ruleSummary: 'Kartik Krishna Amavasya · Pradosha & Sthira (Vrishabha) Lagna evening window',
  },
  {
    id: 'govardhan-mha-puja',
    name: 'Govardhan / Mha Puja',
    nameNe: 'गोवर्धन / म्हः पूजा',
    kaalKind: 'morning-abhijit',
    targetTithi1to30: 16,
    ruleSummary: 'Kartik Shukla Pratipada · Morning Govardhan & evening Mha Puja window',
  },
  {
    id: 'maghe-sankranti',
    name: 'Maghe Sankranti',
    nameNe: 'माघे संक्रान्ति',
    kaalKind: 'sankranti',
    ruleSummary: 'Makara Sankranti solar ingress (270° sidereal) & daytime Punya Kaal',
  },
  {
    id: 'mahashivaratri',
    name: 'Mahashivaratri',
    nameNe: 'महाशिवरात्रि',
    kaalKind: 'nishita',
    targetTithi1to30: 29,
    ruleSummary: 'Phalguna Krishna Chaturdashi · Nishita Kaal (local solar midnight)',
  },
  {
    id: 'fagu-purnima',
    name: 'Fagu Purnima (Holi)',
    nameNe: 'फागु पूर्णिमा',
    kaalKind: 'pradosha',
    targetTithi1to30: 15,
    ruleSummary: 'Phalguna Shukla Purnima · Pradosha Chirdaha window avoiding Bhadra',
  },
  {
    id: 'chaite-dashain',
    name: 'Chaite Dashain',
    nameNe: 'चैते दशैं',
    kaalKind: 'midday-abhijit',
    targetTithi1to30: 8,
    ruleSummary: 'Chaitra Shukla Ashtami · Midday Abhijit Muhurta',
  },
  {
    id: 'akshaya-tritiya',
    name: 'Akshaya Tritiya',
    nameNe: 'अक्षय तृतीया',
    kaalKind: 'morning-abhijit',
    targetTithi1to30: 3,
    ruleSummary: 'Baisakh Shukla Tritiya · Morning Shubha / Abhijit window',
  },
  {
    id: 'haritalika-teej',
    name: 'Haritalika Teej',
    nameNe: 'हरितालिका तीज',
    kaalKind: 'pradosha',
    targetTithi1to30: 3,
    ruleSummary: 'Bhadra Shukla Tritiya · Pradosha & morning Shiva-Parvati puja',
  },
  {
    id: 'janmashtami',
    name: 'Krishna Janmashtami',
    nameNe: 'श्रीकृष्ण जन्माष्टमी',
    kaalKind: 'nishita',
    targetTithi1to30: 23,
    ruleSummary: 'Bhadra Krishna Ashtami · Nishita Kaal midnight birth puja',
  },
];

export interface GlobalSaaitResult {
  festivalId: SaaitFestivalId;
  festivalName: string;
  festivalNameNe: string;
  bsYear: number;
  city: GlobalCity;
  nepalAd: DateParts;
  localAd: DateParts;
  localBs: DateParts;
  /** -1 if observed a day earlier locally (e.g. Americas/Europe), 0 if same day, +1 if later */
  dateShiftVsNepalDays: number;
  tzLabel: string;
  utcOffsetHours: number;
  localSunrise: string;
  localSunset: string;
  abhijitWindow: string;
  rahuKaalWindow: string;
  peakTimeLocal: string;
  auspiciousWindowLocal: string;
  activeLagnaAtPeak: string;
  facingDirection: string;
  giverDirection: string;
  score: number;
  scoreReasons: string[];
  officialRef?: PublishedSaaitRef;
  refDeltaMinutes?: number;
  provenance: SourcedValue<string>;
}

const BENEFIC_HORA: ReadonlySet<GrahaId> = new Set(['Jupiter', 'Venus', 'Mercury', 'Moon']);
const STHIRA_RASHIS: ReadonlySet<number> = new Set([1, 4, 7, 10]); // Vrishabha, Simha, Vrishchika, Kumbha

// Classical Disha Shoola by weekday (0=Sun..6=Sat): avoid travelling/facing that direction;
// return recommended primary facing (East or North preferred when unblocked).
function computeRitualFacing(
  dow: number,
  festivalId: SaaitFestivalId
): { receiver: string; giver: string; note: string } {
  // Disha Shoola: Mon/Sat -> East, Thu -> South, Tue/Wed -> North, Sun/Fri -> West
  const shoolaByDow = ['West', 'East', 'North', 'North', 'South', 'West', 'East'][dow];
  let receiver = 'East';
  let giver = 'West';
  if (shoolaByDow === 'East') {
    receiver = 'North';
    giver = 'South';
  } else if (festivalId === 'laxmi-puja' || festivalId === 'mahashivaratri' || festivalId === 'janmashtami') {
    receiver = shoolaByDow === 'North' ? 'East' : 'North';
    giver = receiver === 'East' ? 'West' : 'South';
  }
  return {
    receiver: `${receiver} (Purva/Uttara preferred; avoids ${shoolaByDow} Disha Shoola)`,
    giver: `${giver}`,
    note: `Weekday Disha Shoola: ${shoolaByDow}`,
  };
}

function tithi1to30At(jdUtc: number, profile: CalendarProfile): number {
  const sm = computeSunMoon(jdUtc, profile);
  const diff = norm360(sm.moonLongitude - sm.sunLongitude);
  return Math.floor(diff / 12) + 1;
}

function parseHhMmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((x) => parseInt(x, 10));
  return (h || 0) * 60 + (m || 0);
}

function formatDateStr(d: DateParts): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

const festivalListCache = new Map<string, ReturnType<typeof resolveFestivalsForYear>>();

function findNepalFestivalAd(
  bsYear: number,
  festivalId: SaaitFestivalId,
  profile: CalendarProfile
): DateParts {
  if (festivalId === 'maghe-sankranti') {
    const entry = getBsYearEntry(bsYear, profile);
    return entry.sankrantis?.[9]?.adjustedDay ?? bsToAd({ year: bsYear, month: 10, day: 1 }, profile);
  }
  const key = `${bsYear}:${profile}`;
  let fests = festivalListCache.get(key);
  if (!fests) {
    if (festivalListCache.size >= 32) festivalListCache.clear();
    fests = resolveFestivalsForYear(bsYear, profile);
    festivalListCache.set(key, fests);
  }
  const idMap: Partial<Record<SaaitFestivalId, string>> = {
    'vijaya-dashami': 'vijaya-dashami',
    ghatasthapana: 'ghatasthapana',
    'bhai-tika': 'bhai-tika',
    'laxmi-puja': 'laxmi-puja',
    'govardhan-mha-puja': 'govardhan-mha-puja',
    mahashivaratri: 'shivaratri',
    janmashtami: 'janmashtami',
    'haritalika-teej': 'haritalika-teej',
    'akshaya-tritiya': 'akshaya-tritiya',
    'chaite-dashain': 'chaite-dashain',
    'fagu-purnima': 'fagu-hills',
  };
  const targetId = idMap[festivalId];
  const hit = fests.find((f) => f.id === targetId);
  if (hit) return hit.ad;
  return getBsYearEntry(bsYear, profile).startAD;
}

function localDateOfJd(jdUtc: number, tzOffsetHours: number): DateParts {
  return jdToGregorian(jdUtc + tzOffsetHours / 24).date;
}

function computeLocalClockEvents(
  localAd: DateParts,
  city: GlobalCity
): {
  tzOffsetHours: number;
  sunriseJd: number;
  sunsetJd: number;
  nextSunriseJd: number;
  sunriseStr: string;
  sunsetStr: string;
  abhijitStartJd: number;
  abhijitEndJd: number;
  rahuStartJd: number;
  rahuEndJd: number;
  yamagandaStartJd: number;
  yamagandaEndJd: number;
  dow: number;
  polarState: 'normal' | 'polar-day' | 'polar-night';
} {
  const tzOffsetHours = resolveCityUtcOffsetHours(city, localAd);
  // Check localAd (and if high positive longitude shifts UTC day, computeSunriseSunsetUtc still solves for localAd)
  const { sunriseJdUtc, sunsetJdUtc, polarState } = computeSunriseSunsetUtc(
    localAd,
    city.latDeg,
    city.lonDeg,
    { elevationM: city.elevationM }
  );
  const nextDay = addAdDays(localAd, 1);
  const nextSunriseJd = computeSunriseSunsetUtc(
    nextDay,
    city.latDeg,
    city.lonDeg,
    { elevationM: city.elevationM }
  ).sunriseJdUtc;

  const dayLen = Math.max(polarState === 'polar-night' ? 1 / 24 : 0, sunsetJdUtc - sunriseJdUtc);
  const effectiveSunsetJd = sunriseJdUtc + dayLen;
  const dow = weekdayIndex(localAd);
  const rahuSlot = [8, 2, 7, 5, 6, 4, 3][dow];
  const yamaSlot = [5, 4, 3, 2, 1, 7, 6][dow];

  const abhijitStartJd = sunriseJdUtc + (dayLen * 7) / 15;
  const abhijitEndJd = sunriseJdUtc + (dayLen * 8) / 15;
  const rahuStartJd = sunriseJdUtc + (dayLen * (rahuSlot - 1)) / 8;
  const rahuEndJd = sunriseJdUtc + (dayLen * rahuSlot) / 8;
  const yamagandaStartJd = sunriseJdUtc + (dayLen * (yamaSlot - 1)) / 8;
  const yamagandaEndJd = sunriseJdUtc + (dayLen * yamaSlot) / 8;

  return {
    tzOffsetHours,
    sunriseJd: sunriseJdUtc,
    sunsetJd: effectiveSunsetJd,
    nextSunriseJd,
    sunriseStr: polarState === 'polar-day' ? '00:00*' : polarState === 'polar-night' ? '—' : formatObserverTime(sunriseJdUtc, tzOffsetHours),
    sunsetStr: polarState === 'polar-day' ? '23:59*' : polarState === 'polar-night' ? '—' : formatObserverTime(effectiveSunsetJd, tzOffsetHours),
    abhijitStartJd,
    abhijitEndJd,
    rahuStartJd,
    rahuEndJd,
    yamagandaStartJd,
    yamagandaEndJd,
    dow,
    polarState,
  };
}

/**
 * Compute the local Saait (peak time, auspicious window, facing direction,
 * and provenance scorecard) for a major festival at any global city.
 */
export function resolveGlobalSaaitForCity(
  bsYear: number,
  festivalId: SaaitFestivalId,
  cityInput: GlobalCity | string = GLOBAL_CITIES[0],
  profile: CalendarProfile = 'Surya-Nepal'
): GlobalSaaitResult {
  const city = typeof cityInput === 'string' ? getGlobalCityById(cityInput) : cityInput;
  const meta = SAAIT_FESTIVAL_META.find((m) => m.id === festivalId) ?? SAAIT_FESTIVAL_META[0];
  const nepalAd = findNepalFestivalAd(bsYear, festivalId, profile);

  // Special exact solar ingress case for Maghe Sankranti
  if (meta.kaalKind === 'sankranti') {
    const entry = getBsYearEntry(bsYear, profile);
    const sk = entry.sankrantis?.[9];
    const approxDate = sk?.adjustedDay ?? nepalAd;
    const skJdUtc =
      sk?.jdUtc ??
      findSankrantiJdUtc(
        270,
        gregorianToJd(approxDate.year, approxDate.month, approxDate.day, 12),
        profile
      );
    const tzOffsetHours = resolveCityUtcOffsetHours(city, approxDate);
    const localAd = localDateOfJd(skJdUtc, tzOffsetHours);
    const ev = computeLocalClockEvents(localAd, city);
    const peakLocal = formatObserverTime(skJdUtc, ev.tzOffsetHours);
    const punyaStartJd = Math.max(ev.sunriseJd, skJdUtc);
    const punyaEndJd = Math.min(ev.sunsetJd, skJdUtc + 6 / 24);
    const winStr =
      punyaEndJd > punyaStartJd
        ? `${formatObserverTime(punyaStartJd, ev.tzOffsetHours)}–${formatObserverTime(punyaEndJd, ev.tzOffsetHours)}`
        : `${formatObserverTime(ev.sunriseJd, ev.tzOffsetHours)}–${formatObserverTime(ev.sunriseJd + (ev.sunsetJd - ev.sunriseJd) * 0.4, ev.tzOffsetHours)}`;
    const { lagnaTropDeg } = computeLagnaAndMcTropical(skJdUtc, city.latDeg, city.lonDeg);
    const sm = computeSunMoon(skJdUtc, profile);
    const lagnaRashi = RASHI_NAMES[Math.floor(norm360(lagnaTropDeg - sm.ayanamsaDeg) / 30) % 12];
    const facing = computeRitualFacing(ev.dow, festivalId);
    const scoreReasons = [
      `Exact Makara Sankranti ingress at ${peakLocal} (${city.tzLabel})`,
      ev.polarState === 'normal'
        ? 'Punya Kaal daytime स्नान/दान window aligned to local sunrise–sunset'
        : `High-latitude ${ev.polarState === 'polar-day' ? 'polar day (24h sun)' : 'polar night (no sunrise)'}: using synthetic solar window for Punya Kaal`,
      facing.note,
    ];
    return {
      festivalId,
      festivalName: meta.name,
      festivalNameNe: meta.nameNe,
      bsYear,
      city,
      nepalAd,
      localAd,
      localBs: adToBs(localAd, profile),
      dateShiftVsNepalDays: adDiffDays(nepalAd, localAd),
      tzLabel: city.tzLabel,
      utcOffsetHours: ev.tzOffsetHours,
      localSunrise: ev.sunriseStr,
      localSunset: ev.sunsetStr,
      abhijitWindow:
        ev.polarState === 'polar-night'
          ? '—'
          : `${formatObserverTime(ev.abhijitStartJd, ev.tzOffsetHours)}–${formatObserverTime(ev.abhijitEndJd, ev.tzOffsetHours)}`,
      rahuKaalWindow:
        ev.polarState === 'polar-night'
          ? '—'
          : `${formatObserverTime(ev.rahuStartJd, ev.tzOffsetHours)}–${formatObserverTime(ev.rahuEndJd, ev.tzOffsetHours)}`,
      peakTimeLocal: peakLocal,
      auspiciousWindowLocal: winStr,
      activeLagnaAtPeak: lagnaRashi.name,
      facingDirection: facing.receiver,
      giverDirection: facing.giver,
      score: ev.polarState === 'normal' ? 96 : 84,
      scoreReasons,
      provenance: {
        value: `${formatDateStr(localAd)} ${peakLocal}`,
        status: bsYear >= 2084 ? 'projected' : 'computed',
        profile,
        rule: meta.ruleSummary,
        source: `nmiti-core Global Saait Engine (${city.name}, ${city.latDeg.toFixed(2)}°, ${city.lonDeg.toFixed(2)}°)`,
        confidence: 0.92,
      },
    };
  }

  const targetTithi = meta.targetTithi1to30 ?? 10;
  const eclipses = findEclipsesInYear(nepalAd.year, city);

  let bestGlobal: {
    score: number;
    localAd: DateParts;
    peakJd: number;
    winStartJd: number;
    winEndJd: number;
    ev: ReturnType<typeof computeLocalClockEvents>;
    reasons: string[];
    lagnaName: string;
  } | null = null;

  for (const dayDelta of [-1, 0, 1]) {
    const candAd = addAdDays(nepalAd, dayDelta);
    const ev = computeLocalClockEvents(candAd, city);

    let searchStart: number;
    let searchEnd: number;
    if (meta.kaalKind === 'morning-abhijit') {
      searchStart = ev.sunriseJd + 5 / 1440;
      searchEnd = ev.abhijitEndJd + 24 / 1440;
    } else if (meta.kaalKind === 'midday-abhijit') {
      searchStart = ev.sunriseJd + 5 / 1440;
      searchEnd = ev.sunsetJd - (ev.sunsetJd - ev.sunriseJd) * 0.1;
    } else if (meta.kaalKind === 'pradosha') {
      searchStart = ev.sunsetJd - 24 / 1440;
      searchEnd = ev.sunsetJd + 150 / 1440;
    } else {
      // Nishita Kaal around true local night midpoint
      const nightMid = ev.sunsetJd + (ev.nextSunriseJd - ev.sunsetJd) / 2;
      searchStart = nightMid - 60 / 1440;
      searchEnd = nightMid + 60 / 1440;
    }

    const chogSlots = computeChoghadiya(candAd, city);
    const horaSlots = computeHora(candAd, city);

    // Sample in 5-minute steps for fast, deterministic candidate scoring
    const stepDays = 5 / 1440;
    const validHits: Array<{ jd: number; pts: number; reasons: string[]; lagna: string }> = [];
    const hasUdayaTithi = tithi1to30At(ev.sunriseJd, profile) === targetTithi;

    for (let jd = searchStart; jd <= searchEnd; jd += stepDays) {
      const tNow = tithi1to30At(jd, profile);
      if (tNow !== targetTithi) continue;

      let pts = 50;
      const reasons: string[] = [`${TITHI_NAMES[targetTithi - 1]} active locally`];

      // Dharmasindhu Udaya-Tithi rule: sunrise tithi takes precedence for daytime/Tika Saaits
      if (hasUdayaTithi) {
        pts += 35;
        reasons.push('Udaya-tithi present at local sunrise');
      }

      // Avoid Rahu Kaal & Yamaganda
      if (jd >= ev.rahuStartJd && jd <= ev.rahuEndJd) {
        pts -= 45;
        reasons.push('Inside local Rahu Kaal (penalized)');
      } else {
        pts += 15;
        reasons.push('Avoids local Rahu Kaal');
      }

      if (jd >= ev.yamagandaStartJd && jd <= ev.yamagandaEndJd) {
        pts -= 12;
      }

      // Check local Eclipse / Sutak proximity
      const nearEclipse = eclipses.some(
        (ec) => ec.visibleLocally && Math.abs(ec.maxJdUtc - jd) < 0.5
      );
      if (nearEclipse) {
        pts -= 40;
        reasons.push('Eclipse/Sutak overlap nearby');
      }

      // Abhijit Muhurta preference for morning/midday Saaits
      if (
        (meta.kaalKind === 'midday-abhijit' || meta.kaalKind === 'morning-abhijit') &&
        jd >= ev.abhijitStartJd &&
        jd <= ev.abhijitEndJd
      ) {
        pts += 22;
        reasons.push('Inside Abhijit Muhurta');
      }

      // Choghadiya check (safe index bounds for high-latitude / polar days)
      const isDay = jd >= ev.sunriseJd && jd <= ev.sunsetJd;
      const safeDaySpan = Math.max(1 / 24, ev.sunsetJd - ev.sunriseJd);
      const safeNightSpan = Math.max(1 / 24, ev.nextSunriseJd - ev.sunsetJd);
      const clampIdx = (raw: number, max: number) => Math.max(0, Math.min(max, raw));
      const slotIdx = isDay
        ? clampIdx(Math.floor(((jd - ev.sunriseJd) / safeDaySpan) * 8), 7)
        : clampIdx(Math.floor(((jd - ev.sunsetJd) / safeNightSpan) * 8), 7) + 8;
      const chog = chogSlots[slotIdx];
      if (chog) {
        if (chog.quality === 'auspicious') {
          pts += 12;
          reasons.push(`${chog.name} Choghadiya`);
        } else if (chog.quality === 'inauspicious') {
          pts -= 14;
        }
      }

      // Hora check
      const hIdx = isDay
        ? clampIdx(Math.floor(((jd - ev.sunriseJd) / safeDaySpan) * 12), 11)
        : clampIdx(Math.floor(((jd - ev.sunsetJd) / safeNightSpan) * 12), 11) + 12;
      const hora = horaSlots[hIdx];
      if (hora && BENEFIC_HORA.has(hora.ruler)) {
        pts += 8;
        reasons.push(`${hora.ruler} Hora`);
      }

      // Lagna check (Pradosha prefers Sthira Lagna like Vrishabha)
      const { lagnaTropDeg } = computeLagnaAndMcTropical(jd, city.latDeg, city.lonDeg);
      const sm = computeSunMoon(jd, profile);
      const rIdx = Math.floor(norm360(lagnaTropDeg - sm.ayanamsaDeg) / 30) % 12;
      const lagnaName = RASHI_NAMES[rIdx].name;
      if (meta.kaalKind === 'pradosha' && STHIRA_RASHIS.has(rIdx)) {
        pts += 14;
        reasons.push(`Sthira ${lagnaName} Lagna`);
      }

      validHits.push({ jd, pts, reasons, lagna: lagnaName });
    }

    if (validHits.length === 0) continue;

    // Pick peak score (tie-break toward middle of highest contiguous plateau)
    const maxPts = Math.max(...validHits.map((h) => h.pts));
    const topHits = validHits.filter((h) => h.pts >= maxPts - 3);
    const peakHit = topHits[Math.floor(topHits.length / 2)];

    // Broader household window = contiguous range around peak where pts >= maxPts - 18
    const goodThreshold = Math.max(40, maxPts - 18);
    const goodHits = validHits.filter((h) => h.pts >= goodThreshold);
    const winStartJd = goodHits[0]?.jd ?? peakHit.jd;
    const winEndJd = goodHits[goodHits.length - 1]?.jd ?? peakHit.jd;

    // Prefer the day where Tithi + score is highest (tie-break slight favor for dayDelta=0)
    const dayScore = peakHit.pts + (dayDelta === 0 ? 1 : 0);
    if (!bestGlobal || dayScore > bestGlobal.score) {
      bestGlobal = {
        score: peakHit.pts,
        localAd: candAd,
        peakJd: peakHit.jd,
        winStartJd,
        winEndJd,
        ev,
        reasons: peakHit.reasons,
        lagnaName: peakHit.lagna,
      };
    }
  }

  // Fallback if extreme high-latitude midnight sun or edge case had 0 hits
  const finalEv = bestGlobal?.ev ?? computeLocalClockEvents(nepalAd, city);
  const finalLocalAd = bestGlobal?.localAd ?? nepalAd;
  const peakJd = bestGlobal?.peakJd ?? finalEv.abhijitStartJd;
  const winStartJd = bestGlobal?.winStartJd ?? finalEv.abhijitStartJd;
  const winEndJd = bestGlobal?.winEndJd ?? finalEv.abhijitEndJd;
  const peakLocal = formatObserverTime(peakJd, finalEv.tzOffsetHours);
  const winStr = `${formatObserverTime(winStartJd, finalEv.tzOffsetHours)}–${formatObserverTime(winEndJd, finalEv.tzOffsetHours)}`;
  const facing = computeRitualFacing(finalEv.dow, festivalId);

  const officialRef =
    festivalId === 'vijaya-dashami' ||
    festivalId === 'bhai-tika' ||
    festivalId === 'ghatasthapana'
      ? findPublishedSaaitRef(bsYear, festivalId, city.id)
      : undefined;

  let refDeltaMinutes: number | undefined;
  if (officialRef) {
    const refMin = parseHhMmToMinutes(officialRef.peakTimeLocal);
    const compMin = parseHhMmToMinutes(peakLocal);
    refDeltaMinutes = compMin - refMin;
  }

  const reasons = bestGlobal?.reasons ?? ['Local Abhijit fallback window'];
  if (finalEv.polarState !== 'normal') {
    reasons.push(`High-latitude ${finalEv.polarState} solar-noon approximation used`);
  }
  reasons.push(facing.note);

  return {
    festivalId,
    festivalName: meta.name,
    festivalNameNe: meta.nameNe,
    bsYear,
    city,
    nepalAd,
    localAd: finalLocalAd,
    localBs: adToBs(finalLocalAd, profile),
    dateShiftVsNepalDays: adDiffDays(nepalAd, finalLocalAd),
    tzLabel: city.tzLabel,
    utcOffsetHours: finalEv.tzOffsetHours,
    localSunrise: finalEv.sunriseStr,
    localSunset: finalEv.sunsetStr,
    abhijitWindow: `${formatObserverTime(finalEv.abhijitStartJd, finalEv.tzOffsetHours)}–${formatObserverTime(finalEv.abhijitEndJd, finalEv.tzOffsetHours)}`,
    rahuKaalWindow: `${formatObserverTime(finalEv.rahuStartJd, finalEv.tzOffsetHours)}–${formatObserverTime(finalEv.rahuEndJd, finalEv.tzOffsetHours)}`,
    peakTimeLocal: peakLocal,
    auspiciousWindowLocal: winStr,
    activeLagnaAtPeak: bestGlobal?.lagnaName ?? 'Vrischika',
    facingDirection: facing.receiver,
    giverDirection: facing.giver,
    score: Math.min(100, Math.max(0, bestGlobal?.score ?? 70)),
    scoreReasons: Array.from(new Set(reasons)),
    officialRef,
    refDeltaMinutes,
    provenance: {
      value: `${formatDateStr(finalLocalAd)} ${peakLocal}`,
      status: bsYear >= 2084 ? 'projected' : 'computed',
      profile,
      rule: meta.ruleSummary,
      source: `nmiti-core Global Saait Engine (${city.name}, ${city.latDeg.toFixed(2)}°, ${city.lonDeg.toFixed(2)}°)`,
      confidence: bestGlobal ? 0.89 : 0.72,
    },
  };
}

/**
 * Resolve all 12 major festival Saaits for a given city & BS year.
 */
export function resolveAllMajorSaaitsForCity(
  bsYear: number,
  cityInput: GlobalCity | string = GLOBAL_CITIES[0],
  profile: CalendarProfile = 'Surya-Nepal'
): GlobalSaaitResult[] {
  const city = typeof cityInput === 'string' ? getGlobalCityById(cityInput) : cityInput;
  return SAAIT_FESTIVAL_META.map((m) =>
    resolveGlobalSaaitForCity(bsYear, m.id, city, profile)
  ).sort((a, b) => {
    const da = a.localAd.year * 10000 + a.localAd.month * 100 + a.localAd.day;
    const db = b.localAd.year * 10000 + b.localAd.month * 100 + b.localAd.day;
    return da - db;
  });
}

/**
 * Resolve one festival Saait across all 220+ owned global cities & custom pins
 * (optionally filtered by region).
 */
export function resolveGlobalSaaitMatrix(
  bsYear: number,
  festivalId: SaaitFestivalId,
  profile: CalendarProfile = 'Surya-Nepal',
  regionFilter?: WorldRegion | 'All',
  extraCities: readonly GlobalCity[] = []
): GlobalSaaitResult[] {
  const pool = [...extraCities, ...GLOBAL_CITIES];
  const cities =
    regionFilter && regionFilter !== 'All'
      ? pool.filter((c) => c.region === regionFilter)
      : pool;
  return cities.map((c) => resolveGlobalSaaitForCity(bsYear, festivalId, c, profile));
}

/**
 * Convert a resolved GlobalSaaitResult local date & peak HH:MM time into UTC epoch milliseconds.
 */
export function getSaaitPeakUtcMs(saait: Pick<GlobalSaaitResult, 'localAd' | 'peakTimeLocal' | 'utcOffsetHours'>): number {
  const [hStr, mStr] = saait.peakTimeLocal.split(':');
  const hh = Number.parseInt(hStr ?? '0', 10) || 0;
  const mm = Number.parseInt(mStr ?? '0', 10) || 0;
  const localAsUtcMs = Date.UTC(saait.localAd.year, saait.localAd.month - 1, saait.localAd.day, hh, mm, 0, 0);
  return localAsUtcMs - Math.round(saait.utcOffsetHours * 3600_000);
}

export type ChimeBellPreset =
  | 'singing-bowl'
  | 'temple-bell'
  | 'shankha-pad'
  | 'gentle-chime';

export interface ChimeBellPresetMeta {
  id: ChimeBellPreset;
  label: string;
  labelNe: string;
  description: string;
  descriptionNe: string;
}

export const CHIME_BELL_PRESETS: readonly ChimeBellPresetMeta[] = [
  {
    id: 'singing-bowl',
    label: 'Singing Bowl',
    labelNe: 'सिंगिङ बाउल',
    description: 'Warm Himalayan bowl resonance (396/528/792 Hz)',
    descriptionNe: 'मधुर हिमाली बाउलको गुन्जन',
  },
  {
    id: 'temple-bell',
    label: 'Temple Bell (Ghanta)',
    labelNe: 'मन्दिर घण्ट',
    description: 'Crisp bronze ghanta overtones with gentle decay',
    descriptionNe: 'काँसको घण्टको पवित्र ध्वनि',
  },
  {
    id: 'shankha-pad',
    label: 'Shankha Drone',
    labelNe: 'शङ्ख ध्वनि',
    description: 'Soft conch-inspired harmonic fifth pad',
    descriptionNe: 'शान्त शङ्ख-प्रेरित गुन्जन',
  },
  {
    id: 'gentle-chime',
    label: 'Soft Chime',
    labelNe: 'हल्का झंकार',
    description: 'Two-note tranquil wind chime cue',
    descriptionNe: 'दुई-स्वरको हल्का झंकार',
  },
];

export interface SaaitChimeEvaluation {
  saait: GlobalSaaitResult;
  peakUtcMs: number;
  minutesUntilPeak: number;
  status: 'upcoming' | 'window-open' | 'peak-now' | 'passed';
  shouldChime: boolean;
  alertKey: string;
  label: string;
  labelNe: string;
}

/**
 * Evaluate whether an auspicious Saait peak window warrants a subtle chime alert right now.
 * Prevents duplicate chimes via the caller-supplied firedKeys set.
 */
export function evaluateSaaitChimeAlert(
  saaits: readonly GlobalSaaitResult[],
  nowUtcMs: number,
  leadMinutes = 15,
  firedKeys: ReadonlySet<string> = new Set()
): SaaitChimeEvaluation | null {
  if (saaits.length === 0) return null;
  const clampedLead = Math.max(0, Math.min(180, Math.round(leadMinutes)));
  const candidates = saaits
    .map((s) => {
      const peakUtcMs = getSaaitPeakUtcMs(s);
      const minutesUntilPeak = Math.round((peakUtcMs - nowUtcMs) / 60_000);
      return { saait: s, peakUtcMs, minutesUntilPeak };
    })
    .sort((a, b) => a.peakUtcMs - b.peakUtcMs);

  // Pick the first Saait that hasn't passed by more than 10 minutes
  const next = candidates.find((c) => c.minutesUntilPeak >= -10) ?? candidates[candidates.length - 1];
  const { saait, peakUtcMs, minutesUntilPeak } = next;
  const alertKey = `${saait.city.id}:${saait.festivalId}:${saait.bsYear}:${clampedLead}`;

  let status: SaaitChimeEvaluation['status'] = 'upcoming';
  if (minutesUntilPeak < -10) {
    status = 'passed';
  } else if (minutesUntilPeak >= -5 && minutesUntilPeak <= 2) {
    status = 'peak-now';
  } else if (minutesUntilPeak > 2 && minutesUntilPeak <= clampedLead) {
    status = 'window-open';
  }

  const shouldChime =
    (status === 'peak-now' || status === 'window-open') && !firedKeys.has(alertKey);

  const label =
    status === 'peak-now'
      ? `${saait.festivalName} peak now (${saait.peakTimeLocal} ${saait.tzLabel})`
      : status === 'window-open'
        ? `${saait.festivalName} peak in ${minutesUntilPeak} min (${saait.peakTimeLocal} ${saait.tzLabel})`
        : status === 'upcoming'
          ? `Next peak: ${saait.festivalName} on ${formatDateStr(saait.localAd)} · ${saait.peakTimeLocal} ${saait.tzLabel}`
          : `${saait.festivalName} peak passed`;

  const labelNe =
    status === 'peak-now'
      ? `${saait.festivalNameNe} मुख्य साइत अहिले (${saait.peakTimeLocal} ${saait.tzLabel})`
      : status === 'window-open'
        ? `${saait.festivalNameNe} साइत ${minutesUntilPeak} मिनेटमा (${saait.peakTimeLocal} ${saait.tzLabel})`
        : status === 'upcoming'
          ? `आगामी साइत: ${saait.festivalNameNe} · ${formatDateStr(saait.localAd)} · ${saait.peakTimeLocal}`
          : `${saait.festivalNameNe} साइत बितिसक्यो`;

  return {
    saait,
    peakUtcMs,
    minutesUntilPeak,
    status,
    shouldChime,
    alertKey,
    label,
    labelNe,
  };
}

export { signedDiffDeg };

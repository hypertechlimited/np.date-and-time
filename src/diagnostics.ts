/**
 * Research, verification, and adversarial stress-test utilities for nMiti Core.
 *
 * Directly supports:
 *   - HYA-648: Ablation study (bija = -4 vs 0, bhujantara, udayantara, meridian)
 *   - HYA-651: Full-year Surya-Nepal vs Modern-Drik profile divergence counts
 *   - HYA-653: Boundary-day stress scanner (tithis within N min of sunrise,
 *              kshaya/vriddhi tithis, sankrantis near midnight/sunrise/sunset)
 *
 * @module diagnostics
 */

import {
  addAdDays,
  computeSunMoon,
  computeSunriseSunsetUtc,
  formatNptTime,
  norm360,
  signedDiffDeg,
  UJJAIN_LON,
} from './astronomy';
import { adToBs, BS_MONTH_NAMES, getBsYearEntry } from './conversion';
import { PARTIAL_QUARTER_REFERENCES, REFERENCE_MONTH_TABLES } from './data/reference-tables';
import { getDayPanchang, TITHI_NAMES } from './panchang';
import type { CalendarProfile, DateParts, SuryaOptions } from './types';

export interface TithiBoundaryEvent {
  bs: DateParts;
  ad: DateParts;
  tithiName: string;
  endsAtNpt: string;
  minutesFromSunrise: number;
  kind: 'near-sunrise' | 'kshaya' | 'vriddhi';
}

export interface SankrantiBoundaryEvent {
  bsMonth: string;
  nptDate: DateParts;
  nptTime: string;
  minutesFromMidnight: number;
  minutesFromSunrise: number;
  minutesFromSunset: number;
  nearBoundary: 'midnight' | 'sunrise' | 'sunset';
}

export interface BoundaryReport {
  bsYear: number;
  profile: CalendarProfile;
  thresholdMinutes: number;
  tithiEvents: TithiBoundaryEvent[];
  sankrantiEvents: SankrantiBoundaryEvent[];
}

/**
 * Scan an entire BS year for adversarial boundary days (HYA-653):
 *   - Tithis ending within `thresholdMinutes` of Kathmandu sunrise
 *   - Kshaya (skipped) and Vriddhi (repeated) tithis
 *   - Sankrantis within `thresholdMinutes` of midnight, sunrise, or sunset
 */
export function findBoundaryDays(
  bsYear: number,
  thresholdMinutes = 30,
  profile: CalendarProfile = 'Surya-Nepal'
): BoundaryReport {
  const entry = getBsYearEntry(bsYear, profile);
  const tithiEvents: TithiBoundaryEvent[] = [];
  const sankrantiEvents: SankrantiBoundaryEvent[] = [];

  for (let offset = 0; offset < entry.totalDays; offset++) {
    const ad = addAdDays(entry.startAD, offset);
    const p = getDayPanchang(ad, profile);
    const minsAfterSunrise = Math.round((p.tithi.value.endJdUtc - p.sunriseJdUtc) * 1440);
    const minsToNextSunrise = Math.round(
      (p.sunriseJdUtc + 1 - p.tithi.value.endJdUtc) * 1440
    );

    if (p.tithi.value.isVriddhi) {
      tithiEvents.push({
        bs: p.bs,
        ad,
        tithiName: `${p.tithi.value.paksha} ${p.tithi.value.name}`,
        endsAtNpt: p.tithi.value.endsAt,
        minutesFromSunrise: minsAfterSunrise,
        kind: 'vriddhi',
      });
    } else if (p.tithi.value.kshayaTithiIndices.length > 0) {
      const skipped = p.tithi.value.kshayaTithiIndices.map((idx) => TITHI_NAMES[idx - 1]).join(', ');
      tithiEvents.push({
        bs: p.bs,
        ad,
        tithiName: `Skipped: ${skipped}`,
        endsAtNpt: p.tithi.value.endsAt,
        minutesFromSunrise: minsAfterSunrise,
        kind: 'kshaya',
      });
    } else if (minsAfterSunrise <= thresholdMinutes || minsToNextSunrise <= thresholdMinutes) {
      tithiEvents.push({
        bs: p.bs,
        ad,
        tithiName: `${p.tithi.value.paksha} ${p.tithi.value.name}`,
        endsAtNpt: p.tithi.value.endsAt,
        minutesFromSunrise:
          minsAfterSunrise <= thresholdMinutes ? minsAfterSunrise : -minsToNextSunrise,
        kind: 'near-sunrise',
      });
    }
  }

  for (const sk of entry.sankrantis || []) {
    const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc(sk.nptDate);
    const nptMinutes =
      ((sk.jdUtc + 5.75 / 24 + 0.5) % 1) * 1440;
    const minFromMidnight = Math.min(nptMinutes, 1440 - nptMinutes);
    const minFromSunrise = Math.abs(sk.jdUtc - sunriseJdUtc) * 1440;
    const minFromSunset = Math.abs(sk.jdUtc - sunsetJdUtc) * 1440;

    let nearBoundary: SankrantiBoundaryEvent['nearBoundary'] | null = null;
    if (minFromMidnight <= thresholdMinutes) nearBoundary = 'midnight';
    else if (minFromSunrise <= thresholdMinutes) nearBoundary = 'sunrise';
    else if (minFromSunset <= thresholdMinutes) nearBoundary = 'sunset';

    if (nearBoundary) {
      sankrantiEvents.push({
        bsMonth: BS_MONTH_NAMES[sk.month - 1],
        nptDate: sk.nptDate,
        nptTime: formatNptTime(sk.jdUtc, true),
        minutesFromMidnight: Math.round(minFromMidnight),
        minutesFromSunrise: Math.round(minFromSunrise),
        minutesFromSunset: Math.round(minFromSunset),
        nearBoundary,
      });
    }
  }

  return { bsYear, profile, thresholdMinutes, tithiEvents, sankrantiEvents };
}

export interface ProfileComparisonReport {
  bsYear: number;
  totalDays: number;
  monthLengthDiffCount: number;
  monthLengthDiffs: Array<{ month: string; suryaNepal: number; modernDrik: number }>;
  tithiDiffCount: number;
  nakshatraDiffCount: number;
  meanSunDeltaDeg: number;
  meanMoonDeltaDeg: number;
  maxMoonDeltaDeg: number;
  sampleTithiDiffs: Array<{
    ad: DateParts;
    bs: DateParts;
    suryaTithi: string;
    modernTithi: string;
    moonDeltaDeg: number;
  }>;
}

/**
 * Full-year comparison between isolated Surya-Nepal and Modern-Drik profiles (HYA-651).
 */
export function compareProfiles(bsYear: number): ProfileComparisonReport {
  const snEntry = getBsYearEntry(bsYear, 'Surya-Nepal');
  const mdEntry = getBsYearEntry(bsYear, 'Modern-Drik');

  const monthLengthDiffs: ProfileComparisonReport['monthLengthDiffs'] = [];
  for (let i = 0; i < 12; i++) {
    if (snEntry.monthLengths[i] !== mdEntry.monthLengths[i]) {
      monthLengthDiffs.push({
        month: BS_MONTH_NAMES[i],
        suryaNepal: snEntry.monthLengths[i],
        modernDrik: mdEntry.monthLengths[i],
      });
    }
  }

  let tithiDiffCount = 0;
  let nakshatraDiffCount = 0;
  let sumSunDelta = 0;
  let sumMoonDelta = 0;
  let maxMoonDeltaDeg = 0;
  const sampleTithiDiffs: ProfileComparisonReport['sampleTithiDiffs'] = [];

  for (let offset = 0; offset < snEntry.totalDays; offset++) {
    const ad = addAdDays(snEntry.startAD, offset);
    const { sunriseJdUtc } = computeSunriseSunsetUtc(ad);
    const sn = computeSunMoon(sunriseJdUtc, 'Surya-Nepal');
    const md = computeSunMoon(sunriseJdUtc, 'Modern-Drik');

    const sunD = Math.abs(signedDiffDeg(sn.sunLongitude, md.sunLongitude));
    const moonD = Math.abs(signedDiffDeg(sn.moonLongitude, md.moonLongitude));
    sumSunDelta += sunD;
    sumMoonDelta += moonD;
    if (moonD > maxMoonDeltaDeg) maxMoonDeltaDeg = moonD;

    const snTithi = Math.floor(norm360(sn.moonLongitude - sn.sunLongitude) / 12) + 1;
    const mdTithi = Math.floor(norm360(md.moonLongitude - md.sunLongitude) / 12) + 1;
    if (snTithi !== mdTithi) {
      tithiDiffCount++;
      if (sampleTithiDiffs.length < 12) {
        sampleTithiDiffs.push({
          ad,
          bs: adToBs(ad, 'Surya-Nepal'),
          suryaTithi: TITHI_NAMES[snTithi - 1],
          modernTithi: TITHI_NAMES[mdTithi - 1],
          moonDeltaDeg: Number(moonD.toFixed(3)),
        });
      }
    }

    const snNak = Math.floor(sn.moonLongitude / (360 / 27)) + 1;
    const mdNak = Math.floor(md.moonLongitude / (360 / 27)) + 1;
    if (snNak !== mdNak) nakshatraDiffCount++;
  }

  return {
    bsYear,
    totalDays: snEntry.totalDays,
    monthLengthDiffCount: monthLengthDiffs.length,
    monthLengthDiffs,
    tithiDiffCount,
    nakshatraDiffCount,
    meanSunDeltaDeg: Number((sumSunDelta / snEntry.totalDays).toFixed(4)),
    meanMoonDeltaDeg: Number((sumMoonDelta / snEntry.totalDays).toFixed(4)),
    maxMoonDeltaDeg: Number(maxMoonDeltaDeg.toFixed(4)),
    sampleTithiDiffs,
  };
}

export interface AblationResult {
  label: string;
  options: SuryaOptions;
  meanMoonShiftArcsec: number;
  maxMoonShiftArcsec: number;
}

/**
 * Run ablation comparing Surya Siddhanta parameters (bija = -4 vs 0, bhujantara,
 * udayantara, meridian) against baseline Surya-Nepal (HYA-648).
 */
export function runAblationStudy(adDates: DateParts[]): AblationResult[] {
  const variants: Array<{ label: string; options: SuryaOptions }> = [
    {
      label: 'Classical (bija 0, no correction)',
      options: { lunarApogeeBija: 0, includeBhujantara: true, includeUdayantara: false },
    },
    {
      label: 'Without bhujantara',
      options: { lunarApogeeBija: -4, includeBhujantara: false, includeUdayantara: false },
    },
    {
      label: 'With udayantara enabled',
      options: { lunarApogeeBija: -4, includeBhujantara: true, includeUdayantara: true },
    },
    {
      label: 'Kathmandu prime meridian (+9.53°)',
      options: {
        lunarApogeeBija: -4,
        includeBhujantara: true,
        includeUdayantara: false,
        primeMeridianLon: UJJAIN_LON + 9.5355,
      },
    },
  ];

  return variants.map((v) => {
    let sum = 0;
    let max = 0;
    for (const ad of adDates) {
      const { sunriseJdUtc } = computeSunriseSunsetUtc(ad);
      const base = computeSunMoon(sunriseJdUtc, 'Surya-Nepal');
      const alt = computeSunMoon(sunriseJdUtc, 'Surya-Nepal', v.options);
      const diffArcsec = Math.abs(signedDiffDeg(alt.moonLongitude, base.moonLongitude)) * 3600;
      sum += diffArcsec;
      if (diffArcsec > max) max = diffArcsec;
    }
    return {
      label: v.label,
      options: v.options,
      meanMoonShiftArcsec: Math.round(sum / adDates.length),
      maxMoonShiftArcsec: Math.round(max),
    };
  });
}

export interface ReferenceScore {
  bsYear: number;
  source: string;
  tier: string;
  matchedMonths: number;
  totalMonths: number;
  diffs: Array<{ month: string; engine: number; reference: number }>;
}

/**
 * Score the Surya-Nepal engine against all stored reference month tables.
 */
export function scoreReferenceDatasets(): {
  fullYears: ReferenceScore[];
  partialQuarters: ReferenceScore[];
} {
  const fullYears: ReferenceScore[] = REFERENCE_MONTH_TABLES.map((ref) => {
    const entry = getBsYearEntry(ref.bsYear, 'Surya-Nepal');
    const diffs: ReferenceScore['diffs'] = [];
    for (let i = 0; i < 12; i++) {
      if (entry.monthLengths[i] !== ref.monthLengths[i]) {
        diffs.push({
          month: BS_MONTH_NAMES[i],
          engine: entry.monthLengths[i],
          reference: ref.monthLengths[i],
        });
      }
    }
    return {
      bsYear: ref.bsYear,
      source: ref.source,
      tier: ref.tier,
      matchedMonths: 12 - diffs.length,
      totalMonths: 12,
      diffs,
    };
  });

  const partialQuarters: ReferenceScore[] = PARTIAL_QUARTER_REFERENCES.map((ref) => {
    const entry = getBsYearEntry(ref.bsYear, 'Surya-Nepal');
    const diffs: ReferenceScore['diffs'] = [];
    for (let i = 0; i < 3; i++) {
      if (entry.monthLengths[i] !== ref.firstThreeMonths[i]) {
        diffs.push({
          month: BS_MONTH_NAMES[i],
          engine: entry.monthLengths[i],
          reference: ref.firstThreeMonths[i],
        });
      }
    }
    return {
      bsYear: ref.bsYear,
      source: ref.source,
      tier: 'secondary-reference',
      matchedMonths: 3 - diffs.length,
      totalMonths: 3,
      diffs,
    };
  });

  return { fullYears, partialQuarters };
}

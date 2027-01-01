/**
 * Multi-decade scientific benchmark harness & golden anchor schema validator.
 *
 * Validates `tests/golden/anchors.json` structure strictly against
 * `tests/golden/schema.json` rules without pulling in AJV or external libs,
 * and measures BS 1901–2199 round-trip integrity plus Surya-Nepal vs
 * Modern-Drik convergence statistics.
 *
 * @module benchmarks
 */

import { computeSunMoon, computeSunriseSunsetUtc, signedDiffDeg } from './astronomy';
import { adToBs, BS_MAX_YEAR, BS_MIN_YEAR, bsToAd, getBsYearEntry, GOLDEN_ANCHORS } from './conversion';
import type { HistoricalBenchmarkReport } from './types';

interface RawAnchorCandidate {
  bs?: { year?: unknown; month?: unknown; day?: unknown };
  ad?: { year?: unknown; month?: unknown; day?: unknown };
  note?: unknown;
  source?: unknown;
  verified?: unknown;
  verifiedBy?: unknown;
}

/**
 * Pure-TS validator matching `tests/golden/schema.json`.
 */
export function validateGoldenAnchorsSchema(
  anchors: readonly RawAnchorCandidate[] = GOLDEN_ANCHORS
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  anchors.forEach((a, i) => {
    const p = `anchor[${i}]`;
    if (!a.bs || typeof a.bs !== 'object') errors.push(`${p}: missing bs object`);
    else {
      if (!Number.isInteger(a.bs.year) || (a.bs.year as number) < BS_MIN_YEAR || (a.bs.year as number) > BS_MAX_YEAR) {
        errors.push(`${p}.bs.year out of range`);
      }
      if (!Number.isInteger(a.bs.month) || (a.bs.month as number) < 1 || (a.bs.month as number) > 12) {
        errors.push(`${p}.bs.month out of range`);
      }
      if (!Number.isInteger(a.bs.day) || (a.bs.day as number) < 1 || (a.bs.day as number) > 32) {
        errors.push(`${p}.bs.day out of range`);
      }
    }
    if (!a.ad || typeof a.ad !== 'object') errors.push(`${p}: missing ad object`);
    else {
      if (!Number.isInteger(a.ad.year)) errors.push(`${p}.ad.year must be integer`);
      if (!Number.isInteger(a.ad.month) || (a.ad.month as number) < 1 || (a.ad.month as number) > 12) {
        errors.push(`${p}.ad.month out of range`);
      }
      if (!Number.isInteger(a.ad.day) || (a.ad.day as number) < 1 || (a.ad.day as number) > 31) {
        errors.push(`${p}.ad.day out of range`);
      }
    }
    if (typeof a.note !== 'string' || a.note.length === 0) errors.push(`${p}: note must be non-empty string`);
    if (typeof a.source !== 'string' || a.source.length === 0) errors.push(`${p}: source must be non-empty string`);
    if (a.verified !== undefined && typeof a.verified !== 'boolean') {
      errors.push(`${p}: verified must be boolean`);
    }
  });
  return { valid: errors.length === 0, errors };
}

/**
 * Run a fast multi-decade benchmark checking round-trips, month-length invariants,
 * golden schema compliance, and Surya-Nepal vs Modern-Drik drift.
 */
export function runHistoricalBenchmark(
  minBsYear = 1970,
  maxBsYear = 2100
): HistoricalBenchmarkReport {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let allRoundTripsPassed = true;
  let allLengthsValid = true;
  let totalMonthsChecked = 0;
  let sumSunDelta = 0;
  let sumMoonDelta = 0;
  let deltaSamples = 0;

  for (let y = minBsYear; y <= maxBsYear; y++) {
    const entry = getBsYearEntry(y, 'Surya-Nepal');
    if (entry.monthLengths.length !== 12 || (entry.totalDays !== 365 && entry.totalDays !== 366)) {
      allLengthsValid = false;
    }
    for (let m = 1; m <= 12; m++) {
      totalMonthsChecked++;
      const len = entry.monthLengths[m - 1];
      if (len < 29 || len > 32) allLengthsValid = false;

      const first = { year: y, month: m, day: 1 };
      const last = { year: y, month: m, day: len };
      const fAd = bsToAd(first, 'Surya-Nepal');
      const lAd = bsToAd(last, 'Surya-Nepal');
      const fBack = adToBs(fAd, 'Surya-Nepal');
      const lBack = adToBs(lAd, 'Surya-Nepal');
      if (
        fBack.year !== first.year || fBack.month !== first.month || fBack.day !== first.day ||
        lBack.year !== last.year || lBack.month !== last.month || lBack.day !== last.day
      ) {
        allRoundTripsPassed = false;
      }

      if (m === 1 || m === 7) {
        const { sunriseJdUtc } = computeSunriseSunsetUtc(fAd);
        const sn = computeSunMoon(sunriseJdUtc, 'Surya-Nepal');
        const md = computeSunMoon(sunriseJdUtc, 'Modern-Drik');
        sumSunDelta += Math.abs(signedDiffDeg(sn.sunLongitude, md.sunLongitude));
        sumMoonDelta += Math.abs(signedDiffDeg(sn.moonLongitude, md.moonLongitude));
        deltaSamples++;
      }
    }
  }

  const schema = validateGoldenAnchorsSchema(GOLDEN_ANCHORS);
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    spanYears: maxBsYear - minBsYear + 1,
    minBsYear,
    maxBsYear,
    totalMonthsChecked,
    allRoundTripsPassed,
    allLengthsValid,
    meanSuryaDrikSunDeltaDeg: Number((sumSunDelta / Math.max(1, deltaSamples)).toFixed(4)),
    meanSuryaDrikMoonDeltaDeg: Number((sumMoonDelta / Math.max(1, deltaSamples)).toFixed(4)),
    schemaValid: schema.valid,
    schemaErrors: schema.errors,
    elapsedMs: Math.round(t1 - t0),
  };
}

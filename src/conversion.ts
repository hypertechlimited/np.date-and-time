/**
 * Bikram Sambat ↔ Gregorian conversion engine.
 *
 * Strategy: Lookup table with anchor-based interpolation.
 * Data source: Nepal Panchanga Nirnayak Samiti official almanac.
 *
 * @module conversion
 */

import type { DateParts, NepaliDate, GregorianDate } from './types';

/**
 * BS year boundaries: [startAD, endAD, totalDays]
 * Each entry represents one BS year.
 * TODO: Populate from official almanac (HYA-649).
 */
export interface BSYearEntry {
  bsYear: number;
  startAD: DateParts; // Baisakh 1 in Gregorian
  totalDays: number;  // 365 or 366
  monthLengths: number[]; // 12 months, each 29-32 days
}

/**
 * Anchor dates for golden tests.
 * Source: Official Nepal almanac.
 */
export const GOLDEN_ANCHORS: Array<{
  bs: DateParts;
  ad: DateParts;
  note: string;
}> = [
  // TODO: Populate from official 2082/2083 almanac PDFs
  // Example structure:
  // { bs: { year: 2082, month: 1, day: 1 }, ad: { year: 2025, month: 4, day: 14 }, note: 'Nepali New Year 2082' },
];

/**
 * Convert BS date to AD date.
 * Uses lookup table with anchor-based calculation.
 */
export function bsToAd(bs: DateParts): DateParts {
  // TODO: Implement lookup table conversion
  // Algorithm:
  // 1. Find the BS year entry
  // 2. Calculate days from start of BS year
  // 3. Add days to startAD
  throw new Error('Not implemented — awaiting golden dataset (HYA-649)');
}

/**
 * Convert AD date to BS date.
 */
export function adToBs(ad: DateParts): DateParts {
  // TODO: Implement reverse lookup
  throw new Error('Not implemented — awaiting golden dataset (HYA-649)');
}

/**
 * Validate a BS date.
 */
export function isValidBsDate(date: DateParts): boolean {
  if (date.year < 1901 || date.year > 2199) return false;
  if (date.month < 1 || date.month > 12) return false;
  if (date.day < 1 || date.day > 32) return false;
  return true;
}

/**
 * Validate an AD date.
 */
export function isValidAdDate(date: DateParts): boolean {
  const d = new Date(date.year, date.month - 1, date.day);
  return (
    d.getFullYear() === date.year &&
    d.getMonth() === date.month - 1 &&
    d.getDate() === date.day
  );
}

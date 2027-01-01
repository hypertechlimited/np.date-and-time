/**
 * Golden tests for BS ↔ AD conversion.
 *
 * These tests verify against official Nepal almanac data.
 * Run with: npm test
 */

import { describe, it, expect } from 'vitest';
import { bsToAd, adToBs, isValidBsDate, isValidAdDate, GOLDEN_ANCHORS } from './conversion';

describe('BS ↔ AD Conversion', () => {
  describe('isValidBsDate', () => {
    it('should accept valid BS dates', () => {
      expect(isValidBsDate({ year: 2082, month: 1, day: 1 })).toBe(true);
      expect(isValidBsDate({ year: 2082, month: 12, day: 30 })).toBe(true);
    });

    it('should reject invalid BS dates', () => {
      expect(isValidBsDate({ year: 1900, month: 1, day: 1 })).toBe(false);
      expect(isValidBsDate({ year: 2200, month: 1, day: 1 })).toBe(false);
      expect(isValidBsDate({ year: 2082, month: 0, day: 1 })).toBe(false);
      expect(isValidBsDate({ year: 2082, month: 13, day: 1 })).toBe(false);
      expect(isValidBsDate({ year: 2082, month: 1, day: 0 })).toBe(false);
      expect(isValidBsDate({ year: 2082, month: 1, day: 33 })).toBe(false);
    });
  });

  describe('isValidAdDate', () => {
    it('should accept valid AD dates', () => {
      expect(isValidAdDate({ year: 2025, month: 4, day: 14 })).toBe(true);
      expect(isValidAdDate({ year: 2024, month: 2, day: 29 })).toBe(true); // leap year
    });

    it('should reject invalid AD dates', () => {
      expect(isValidAdDate({ year: 2023, month: 2, day: 29 })).toBe(false); // not leap year
      expect(isValidAdDate({ year: 2025, month: 13, day: 1 })).toBe(false);
      expect(isValidAdDate({ year: 2025, month: 4, day: 31 })).toBe(false); // April has 30 days
    });
  });

  describe('Golden Anchors', () => {
    it('should have golden anchors defined', () => {
      // Will be populated from official almanac (HYA-649)
      expect(Array.isArray(GOLDEN_ANCHORS)).toBe(true);
    });

    it('should pass all golden anchor tests', () => {
      for (const anchor of GOLDEN_ANCHORS) {
        const adResult = bsToAd(anchor.bs);
        expect(adResult).toEqual(anchor.ad);

        const bsResult = adToBs(anchor.ad);
        expect(bsResult).toEqual(anchor.bs);
      }
    });
  });
});

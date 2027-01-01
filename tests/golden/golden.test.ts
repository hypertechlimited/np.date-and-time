/**
 * Golden test runner.
 *
 * Loads anchors from tests/golden/anchors.json and verifies
 * BS ↔ AD conversion against them.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { bsToAd, adToBs } from '../../src/conversion';

interface GoldenAnchor {
  bs: { year: number; month: number; day: number };
  ad: { year: number; month: number; day: number };
  note: string;
  source: string;
  verified: boolean;
}

interface GoldenData {
  version: string;
  description: string;
  anchors: GoldenAnchor[];
}

function loadAnchors(): GoldenAnchor[] {
  const path = join(__dirname, 'anchors.json');
  const data: GoldenData = JSON.parse(readFileSync(path, 'utf-8'));
  return data.anchors;
}

describe('Golden Tests — BS ↔ AD Conversion', () => {
  const anchors = loadAnchors();

  it('should load anchors from golden dataset', () => {
    expect(anchors.length).toBeGreaterThan(0);
  });

  it('should have required fields in each anchor', () => {
    for (const anchor of anchors) {
      expect(anchor.bs).toBeDefined();
      expect(anchor.bs.year).toBeDefined();
      expect(anchor.bs.month).toBeDefined();
      expect(anchor.bs.day).toBeDefined();
      expect(anchor.ad).toBeDefined();
      expect(anchor.note).toBeDefined();
      expect(anchor.source).toBeDefined();
    }
  });

  // Skip conversion tests until implementation is complete
  describe.skip('Conversion verification (pending M1)', () => {
    for (const anchor of anchors) {
      it(`should convert ${anchor.note}`, () => {
        const adResult = bsToAd(anchor.bs);
        expect(adResult).toEqual(anchor.ad);

        const bsResult = adToBs(anchor.ad);
        expect(bsResult).toEqual(anchor.bs);
      });
    }
  });
});

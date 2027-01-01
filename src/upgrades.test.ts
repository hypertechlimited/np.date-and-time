import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SECONDARY_REFERENCE_BENCHMARKS } from './data/secondary-benchmarks';
import { computeEclipseVisibilityMap, findEclipsesInYear } from './eclipses';
import { buildThreeProfileYearDiff } from './profile-diff';
import { generateTithiPlannerIcs, planRecurringTithiDates } from './reminders';
import {
  buildVerificationReportJson,
  parseAnchorInput,
  scoreVerificationAnchors,
} from './verification';

describe('nMiti v0.9.0+ upgrades', () => {
  it('scores built-in secondary-reference benchmarks honestly across all 3 profiles', () => {
    expect(SECONDARY_REFERENCE_BENCHMARKS.length).toBeGreaterThanOrEqual(8);
    for (const a of SECONDARY_REFERENCE_BENCHMARKS) {
      expect(['secondary-reference', 'forecast-baseline']).toContain(a.sourceType);
    }

    const report = scoreVerificationAnchors(SECONDARY_REFERENCE_BENCHMARKS, { toleranceMinutes: 1 });
    expect(report.totalAnchors).toBe(SECONDARY_REFERENCE_BENCHMARKS.length);
    for (const profile of ['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik'] as const) {
      expect(report.profiles[profile].totalAnchors).toBe(SECONDARY_REFERENCE_BENCHMARKS.length);
      expect(report.profiles[profile].maxAbsDayDelta).toBeLessThanOrEqual(2);
    }
    const json = buildVerificationReportJson(report);
    expect(JSON.parse(json).totalAnchors).toBe(SECONDARY_REFERENCE_BENCHMARKS.length);
  });

  it('parses both JSON and CSV user-supplied NPNS anchor imports with warnings', () => {
    const csv = [
      'bs,ad,label,tithi,tithiEndNpt,nakshatra,sourceType,source',
      '2083-01-01,2026-04-14,Baisakh 1 2083,Shukla Pratipada,08:30,,user-pdf-import,NPNS Test',
      '2083-01-02,bad-date,Broken row,,,,user-pdf-import,Test',
    ].join('\n');
    const parsedCsv = parseAnchorInput(csv);
    expect(parsedCsv.anchors.length).toBe(1);
    expect(parsedCsv.warnings.length).toBe(1);
    expect(parsedCsv.anchors[0].tithiIndex1to30).toBe(1);

    const parsedJson = parseAnchorInput(JSON.stringify({ anchors: parsedCsv.anchors }));
    expect(parsedJson.anchors.length).toBe(1);
    expect(parsedJson.warnings.length).toBe(0);
  });

  it('computes full-year 3-profile diff metrics cleanly', () => {
    const diff = buildThreeProfileYearDiff(2083, { maxRows: 15 });
    expect(diff.bsYear).toBe(2083);
    expect(diff.totalDays).toBeGreaterThanOrEqual(365);
    expect(diff.sampleDisagreements.length).toBeLessThanOrEqual(15);
    expect(diff.ayanamsaMidYear.lahiriDeg).toBeCloseTo(diff.ayanamsaMidYear.ketakiDeg - 0.004, 3);
    expect(diff.meanAbsMoonKetakiDrikDeg).toBeLessThan(0.05);
  });

  it('plans multi-year Janma Tithi and Annual Shraddha dates and exports valid RFC 5545 .ics', () => {
    const janma = planRecurringTithiDates({
      label: 'Aarav Janma Tithi',
      kind: 'janma-tithi',
      lunarMonthIndex0Baisakh: 0,
      paksha: 'Shukla',
      tithiDay1to15: 5,
      startBsYear: 2083,
      years: 3,
      profile: 'Surya-Nepal',
    });
    expect(janma.occurrences.length).toBe(3);
    const ics = generateTithiPlannerIcs(janma);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('Aarav Janma Tithi');

    const shraddha = planRecurringTithiDates({
      label: 'Annual Shraddha',
      kind: 'shraddha',
      lunarMonthIndex0Baisakh: 5,
      paksha: 'Krishna',
      tithiDay1to15: 10,
      startBsYear: 2083,
      years: 2,
    });
    expect(shraddha.occurrences.length).toBe(2);
    expect(shraddha.occurrences[0].ruleApplied).toContain('Aparahna');
  });

  it('computes finite global eclipse visibility footprints and terminator polygons', () => {
    const eclipses = findEclipsesInYear(2026);
    expect(eclipses.length).toBeGreaterThanOrEqual(2);
    const vis = computeEclipseVisibilityMap(eclipses[0]);
    expect(Number.isFinite(vis.subPointLatDeg)).toBe(true);
    expect(Number.isFinite(vis.subPointLonDeg)).toBe(true);
    expect(vis.visibleHemispherePoly.length).toBeGreaterThan(36);
  });

  it('is 100% air-gapped with zero external font CDNs and precaches all modular UI files', () => {
    const root = resolve(process.cwd());
    const html = readFileSync(resolve(root, 'public/index.html'), 'utf-8');
    const sw = readFileSync(resolve(root, 'public/sw.js'), 'utf-8');

    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
    expect(html).toContain("connect-src 'self'");
    expect(html).not.toMatch(/<\/style>[\s\S]*\.nav-btn.*<\/style>/);

    for (const mod of [
      './modules/profile-diff.js',
      './modules/verification-lab.js',
      './modules/tithi-planner.js',
      './modules/eclipse-map.js',
      './modules/saait-card.js',
    ]) {
      expect(sw).toContain(mod);
    }
    expect(sw).not.toContain('FONT_CACHE_NAME');
  });
});

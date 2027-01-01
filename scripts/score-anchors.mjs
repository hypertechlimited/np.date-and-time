#!/usr/bin/env node
/**
 * Score secondary-reference or user-supplied NPNS anchor JSON/CSV files
 * against all 3 nMiti profiles (Surya-Nepal, Ketaki-Nepal, Modern-Drik).
 *
 * Usage:
 *   npm run verify:anchors
 *   npm run verify:anchors -- path/to/my-npns-anchors.csv
 *   npm run verify:anchors -- path/to/my-npns-anchors.json --tolerance=2
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as nmiti from '../dist/index.js';

const args = process.argv.slice(2);
const fileArg = args.find((a) => !a.startsWith('--'));
const tolArg = args.find((a) => a.startsWith('--tolerance='));
const toleranceMinutes = tolArg ? Math.max(0, Number(tolArg.split('=')[1]) || 1) : 1;

let anchors = nmiti.SECONDARY_REFERENCE_BENCHMARKS;
let sourceLabel = 'Built-in secondary-reference + BS 2084 forecast baseline (pending NPNS PDFs)';

if (fileArg) {
  const fullPath = resolve(process.cwd(), fileArg);
  const raw = readFileSync(fullPath, 'utf-8');
  const parsed = nmiti.parseAnchorInput(raw);
  if (parsed.warnings.length > 0) {
    console.log('Parse warnings:');
    for (const w of parsed.warnings) console.log(`  - ${w}`);
  }
  anchors = parsed.anchors;
  sourceLabel = fullPath;
}

const report = nmiti.scoreVerificationAnchors(anchors, { toleranceMinutes });
console.log(`nMiti Core v${nmiti.VERSION} — Anchor Verification Scorecard`);
console.log(`Source: ${sourceLabel}`);
console.log(`Anchors: ${report.totalAnchors} | Tolerance: ±${report.toleranceMinutes} min`);
console.log('Profile       | Passed | Date Exact | Max |Δd| | Tithi Exact | End MAE (min)');
console.log('--------------+--------+------------+----------+-------------+--------------');

for (const profile of ['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik']) {
  const p = report.profiles[profile];
  const mae = p.tithiEndMaeMin === null ? '—' : p.tithiEndMaeMin.toFixed(2);
  console.log(
    `${profile.padEnd(13)} | ${`${p.passedAnchors}/${p.totalAnchors}`.padStart(6)} | ` +
      `${`${p.dateExact}/${p.dateChecked}`.padStart(10)} | ${String(p.maxAbsDayDelta).padStart(8)} | ` +
      `${`${p.tithiExact}/${p.tithiChecked}`.padStart(11)} | ${mae.padStart(13)}`
  );
}

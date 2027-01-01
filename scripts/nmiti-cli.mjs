#!/usr/bin/env node
/**
 * Zero-dependency CLI for nMiti Core v0.8.0.
 *
 * Usage:
 *   node scripts/nmiti-cli.mjs today [profile]
 *   node scripts/nmiti-cli.mjs convert-bs 2083-01-01 [profile]
 *   node scripts/nmiti-cli.mjs convert-ad 2026-04-14 [profile]
 *   node scripts/nmiti-cli.mjs diff 2026-04-14
 *   node scripts/nmiti-cli.mjs eclipses 2026
 *   node scripts/nmiti-cli.mjs muhurat 2083 bibaha
 */

import * as nmiti from '../dist/index.js';

const [, , cmd = 'today', arg1, arg2] = process.argv;

function parseDate(str) {
  const [y, m, d] = String(str).split('-').map(Number);
  return { year: y, month: m, day: d };
}

function fmt(d) {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

if (cmd === 'today') {
  const profile = arg1 || 'Surya-Nepal';
  const ad = nmiti.getTodayNpt().ad;
  const p = nmiti.getDayPanchang(ad, profile);
  console.log(`nMiti v${nmiti.VERSION} [${profile}]`);
  console.log(`BS: ${fmt(p.bs)} | AD: ${fmt(p.ad)} | ${p.vara.name}`);
  console.log(`Tithi: ${p.tithi.value.paksha} ${p.tithi.value.name} (ends ${p.tithi.value.endsAt} NPT)`);
  console.log(`Nakshatra: ${p.nakshatra.value.name} P${p.nakshatra.value.pada} | Yoga: ${p.yoga.value.name}`);
  console.log(`Nepal Sambat: ${p.nepalSambat.value.year} ${p.nepalSambat.value.monthName}`);
  console.log(`Sunrise: ${p.sunriseNpt} | Sunset: ${p.sunsetNpt}`);
} else if (cmd === 'convert-bs' && arg1) {
  const profile = arg2 || 'Surya-Nepal';
  const ad = nmiti.bsToAd(parseDate(arg1), profile);
  console.log(JSON.stringify({ bs: arg1, ad: fmt(ad), profile }, null, 2));
} else if (cmd === 'convert-ad' && arg1) {
  const profile = arg2 || 'Surya-Nepal';
  const bs = nmiti.adToBs(parseDate(arg1), profile);
  console.log(JSON.stringify({ ad: arg1, bs: fmt(bs), profile }, null, 2));
} else if (cmd === 'diff' && arg1) {
  console.log(JSON.stringify(nmiti.compareDayAcrossProfiles(parseDate(arg1)), null, 2));
} else if (cmd === 'eclipses') {
  const year = Number(arg1) || 2026;
  console.log(JSON.stringify(nmiti.findEclipsesInYear(year), null, 2));
} else if (cmd === 'muhurat') {
  const year = Number(arg1) || 2083;
  const type = arg2 || 'bibaha';
  console.log(JSON.stringify(nmiti.findMuhurats(year, type, 'Surya-Nepal', 10), null, 2));
} else {
  console.log('Commands: today | convert-bs <YYYY-MM-DD> | convert-ad <YYYY-MM-DD> | diff <YYYY-MM-DD> | eclipses <YYYY> | muhurat <BS_YEAR> <type>');
}

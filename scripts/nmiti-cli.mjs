#!/usr/bin/env node
/**
 * Zero-dependency CLI for nMiti Core v0.9.0.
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

const ALLOWED_PROFILES = new Set(['Surya-Nepal', 'Ketaki-Nepal', 'Modern-Drik']);
const ALLOWED_MUHURATS = new Set(['bibaha', 'bratabandha', 'griha-pravesh', 'pasni']);

const [, , cmd = 'today', arg1, arg2] = process.argv;

function fail(msg) {
  console.error(`Error: ${msg}`);
  process.exit(1);
}

function parseProfile(value) {
  const profile = value || 'Surya-Nepal';
  if (!ALLOWED_PROFILES.has(profile)) {
    fail(`Invalid profile "${profile}". Expected one of: ${Array.from(ALLOWED_PROFILES).join(', ')}`);
  }
  return profile;
}

function parseDate(str) {
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(String(str))) {
    fail(`Invalid date format "${str}". Expected YYYY-MM-DD.`);
  }
  const [y, m, d] = String(str).split('-').map(Number);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || m < 1 || m > 12 || d < 1 || d > 32) {
    fail(`Date out of range: "${str}".`);
  }
  return { year: y, month: m, day: d };
}

function fmt(d) {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}

try {
  if (cmd === 'today') {
    const profile = parseProfile(arg1);
    const ad = nmiti.getTodayNpt().ad;
    const p = nmiti.getDayPanchang(ad, profile);
    console.log(`nMiti v${nmiti.VERSION} [${profile}]`);
    console.log(`BS: ${fmt(p.bs)} | AD: ${fmt(p.ad)} | ${p.vara.name}`);
    console.log(`Tithi: ${p.tithi.value.paksha} ${p.tithi.value.name} (ends ${p.tithi.value.endsAt} NPT)`);
    console.log(`Nakshatra: ${p.nakshatra.value.name} P${p.nakshatra.value.pada} | Yoga: ${p.yoga.value.name}`);
    console.log(`Nepal Sambat: ${p.nepalSambat.value.year} ${p.nepalSambat.value.monthName}`);
    console.log(`Sunrise: ${p.sunriseNpt} | Sunset: ${p.sunsetNpt}`);
  } else if (cmd === 'convert-bs' && arg1) {
    const profile = parseProfile(arg2);
    const bs = parseDate(arg1);
    if (!nmiti.isValidBsDate(bs)) fail(`BS date "${arg1}" is outside supported range (${nmiti.BS_MIN_YEAR}–${nmiti.BS_MAX_YEAR}).`);
    const ad = nmiti.bsToAd(bs, profile);
    console.log(JSON.stringify({ bs: arg1, ad: fmt(ad), profile }, null, 2));
  } else if (cmd === 'convert-ad' && arg1) {
    const profile = parseProfile(arg2);
    const ad = parseDate(arg1);
    if (!nmiti.isValidAdDate(ad)) fail(`Invalid Gregorian date "${arg1}".`);
    const bs = nmiti.adToBs(ad, profile);
    console.log(JSON.stringify({ ad: arg1, bs: fmt(bs), profile }, null, 2));
  } else if (cmd === 'diff' && arg1) {
    const ad = parseDate(arg1);
    if (!nmiti.isValidAdDate(ad)) fail(`Invalid Gregorian date "${arg1}".`);
    console.log(JSON.stringify(nmiti.compareDayAcrossProfiles(ad), null, 2));
  } else if (cmd === 'eclipses') {
    const year = arg1 === undefined ? 2026 : Number(arg1);
    if (!Number.isInteger(year) || year < 1900 || year > 2150) {
      fail('Eclipse year must be an integer between 1900 and 2150.');
    }
    console.log(JSON.stringify(nmiti.findEclipsesInYear(year), null, 2));
  } else if (cmd === 'muhurat') {
    const year = arg1 === undefined ? 2083 : Number(arg1);
    if (!Number.isInteger(year) || year < nmiti.BS_MIN_YEAR || year > nmiti.BS_MAX_YEAR) {
      fail(`BS year must be an integer between ${nmiti.BS_MIN_YEAR} and ${nmiti.BS_MAX_YEAR}.`);
    }
    const type = arg2 || 'bibaha';
    if (!ALLOWED_MUHURATS.has(type)) {
      fail(`Invalid muhurat type "${type}". Expected one of: ${Array.from(ALLOWED_MUHURATS).join(', ')}`);
    }
    console.log(JSON.stringify(nmiti.findMuhurats(year, type, 'Surya-Nepal', 10), null, 2));
  } else {
    console.log('Commands: today | convert-bs <YYYY-MM-DD> | convert-ad <YYYY-MM-DD> | diff <YYYY-MM-DD> | eclipses <YYYY> | muhurat <BS_YEAR> <type>');
  }
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}

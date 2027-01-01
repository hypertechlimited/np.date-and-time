#!/usr/bin/env node
/**
 * Dev-only verification harness: prints internal convergence & residual
 * scorecard comparing Surya-Nepal vs Ketaki-Nepal vs Modern-Drik across
 * 1990–2040 AD, plus optional live check against NASA JPL Horizons API
 * when run with `--live-jpl` (never required at runtime or CI).
 */

import * as nmiti from '../dist/index.js';

const YEARS = [1990, 2000, 2010, 2020, 2025, 2026, 2027, 2030, 2040];
console.log(`nMiti Core v${nmiti.VERSION} — 3-Profile Ephemeris Residual Scorecard`);
console.log('Year | Sun(S-K) | Sun(K-D) | Moon(S-K) | Moon(K-D) | Ayanamsa(S/K/L)');
console.log('-----+----------+----------+-----------+-----------+----------------');

for (const y of YEARS) {
  const jd = nmiti.gregorianToJd(y, 4, 14, 0);
  const sn = nmiti.computeSunMoon(jd, 'Surya-Nepal');
  const kt = nmiti.computeSunMoon(jd, 'Ketaki-Nepal');
  const dr = nmiti.computeSunMoon(jd, 'Modern-Drik');
  const dsSK = nmiti.signedDiffDeg(sn.sunLongitude, kt.sunLongitude).toFixed(4);
  const dsKD = nmiti.signedDiffDeg(kt.sunLongitude, dr.sunLongitude).toFixed(4);
  const dmSK = nmiti.signedDiffDeg(sn.moonLongitude, kt.moonLongitude).toFixed(4);
  const dmKD = nmiti.signedDiffDeg(kt.moonLongitude, dr.moonLongitude).toFixed(4);
  console.log(
    `${y} | ${dsSK.padStart(8)} | ${dsKD.padStart(8)} | ${dmSK.padStart(9)} | ${dmKD.padStart(9)} | ` +
    `${sn.ayanamsaDeg.toFixed(2)}/${kt.ayanamsaDeg.toFixed(2)}/${dr.ayanamsaDeg.toFixed(2)}`
  );
}

console.log('\nElevation Sunrise Physics (2026-04-14, Kathmandu lat/lon):');
for (const elev of [72, 1400, 2514, 5364]) {
  const sr = nmiti.computeSunriseSunsetUtc({ year: 2026, month: 4, day: 14 }, nmiti.KATHMANDU_LAT, nmiti.KATHMANDU_LON, { elevationM: elev });
  console.log(`  elev=${String(elev).padStart(4)}m -> sunrise=${nmiti.formatNptTime(sr.sunriseJdUtc, true)} NPT  zenith=${nmiti.computeSunriseZenithDeg({ elevationM: elev }).toFixed(3)}°`);
}

if (process.argv.includes('--live-jpl')) {
  console.log('\nLive NASA JPL Horizons query (Sun & Moon geocentric ecliptic @ 2026-04-14 00:00 UTC)...');
  const url = 'https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=%27301%27&EPHEM_TYPE=%27OBSERVER%27&CENTER=%27500@399%27&START_TIME=%272026-04-14%27&STOP_TIME=%272026-04-15%27&STEP_SIZE=%271%20d%27&QUANTITIES=%2731%27';
  fetch(url)
    .then((r) => r.json())
    .then((d) => console.log(String(d.result || '').slice(0, 600)))
    .catch((e) => console.log('JPL Horizons unreachable in this environment:', e.message));
}

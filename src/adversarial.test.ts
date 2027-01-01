import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  computeAyanamsaDeg,
  computeKetakiNepal,
  computeModernDrik,
  computeSunriseSunsetUtc,
  estimateDeltaTSeconds,
  gregorianToJd,
  utcJdToTtJd,
} from './astronomy';
import { adToBs, adToBsSourced, bsToAd, bsToAdSourced } from './conversion';
import { GLOBAL_CITIES, type GlobalCity } from './data/global-cities';
import { findEclipsesInYear } from './eclipses';
import { estimateDeltaTSeconds as ephemerisEstimateDeltaT } from './ephemeris';
import {
  resolveEkadashisForYear,
  resolveFestivalsForYear,
  resolvePitruPakshaForYear,
} from './festivals';
import { deriveNepalSambat } from './nepal-sambat';
import { getDayPanchang } from './panchang';
import { resolveGlobalSaaitForCity } from './saait';

describe('adversarial hardening & edge cases', () => {
  it('shares a single ΔT source of truth between astronomy and ephemeris', () => {
    expect(ephemerisEstimateDeltaT).toBe(estimateDeltaTSeconds);
    const jdUtc = gregorianToJd(2026, 4, 14, 0);
    const deltaT = estimateDeltaTSeconds(2026 + (4 - 0.5) / 12);
    expect(deltaT).toBeGreaterThan(60);
    expect(deltaT).toBeLessThan(80);
    expect((utcJdToTtJd(jdUtc) - jdUtc) * 86400).toBeCloseTo(deltaT, 0);
  });

  it('keeps Modern-Drik and Ketaki-Nepal aligned to single-source ayanamsa on TT', () => {
    for (const year of [1950, 2000, 2026, 2084, 2140]) {
      const jdUtc = gregorianToJd(year, 6, 15, 6);
      const jdTt = utcJdToTtJd(jdUtc);
      const drik = computeModernDrik(jdUtc);
      const ketaki = computeKetakiNepal(jdUtc);
      expect(drik.ayanamsaDeg).toBeCloseTo(computeAyanamsaDeg(jdTt, 'lahiri'), 10);
      expect(ketaki.ayanamsaDeg).toBeCloseTo(computeAyanamsaDeg(jdTt, 'ketaki'), 10);
      expect(drik.profile).toBe('Modern-Drik');
      expect(ketaki.profile).toBe('Ketaki-Nepal');
    }
  });

  it('preserves Ketaki-Nepal provenance without mislabeling as Modern-Drik', () => {
    const bs = { year: 2083, month: 1, day: 1 };
    const ad = bsToAd(bs, 'Ketaki-Nepal');
    const bsRes = bsToAdSourced(bs, 'Ketaki-Nepal');
    const adRes = adToBsSourced(ad, 'Ketaki-Nepal');
    const panchang = getDayPanchang(ad, 'Ketaki-Nepal');

    expect(bsRes.profile).toBe('Ketaki-Nepal');
    expect(bsRes.source).toContain('Ketaki');
    expect(bsRes.source).not.toContain('Modern-Drik');
    expect(adRes.profile).toBe('Ketaki-Nepal');
    expect(adRes.source).toContain('Ketaki');
    expect(adRes.source).not.toContain('Modern-Drik');
    expect(panchang.tithi.profile).toBe('Ketaki-Nepal');
    expect(panchang.tithi.source).toContain('Ketaki');
    expect(panchang.tithi.source).not.toContain('Modern-Drik');
    expect(panchang.tithi.source).not.toContain('22-term');
  });

  it('propagates observer elevation physics across Panchang and festival resolvers', () => {
    const base = GLOBAL_CITIES[0];
    const terai: GlobalCity = { ...base, id: 'test-terai', name: 'Terai Test', elevationM: 72 };
    const everest: GlobalCity = {
      ...base,
      id: 'test-everest',
      name: 'Everest Base Camp',
      elevationM: 5364,
    };

    const lowPanchang = getDayPanchang({ year: 2026, month: 4, day: 14 }, 'Surya-Nepal', terai);
    const highPanchang = getDayPanchang({ year: 2026, month: 4, day: 14 }, 'Surya-Nepal', everest);
    expect(highPanchang.sunriseJdUtc).toBeLessThan(lowPanchang.sunriseJdUtc);

    // Ensure high-elevation observer runs cleanly across all festival resolvers
    expect(resolveFestivalsForYear(2083, 'Surya-Nepal', everest).length).toBeGreaterThan(10);
    expect(resolveEkadashisForYear(2083, 'Surya-Nepal', everest).length).toBeGreaterThanOrEqual(22);
    expect(resolvePitruPakshaForYear(2083, 'Surya-Nepal', everest).length).toBeGreaterThanOrEqual(14);
  });

  it('guards polar-day and polar-night latitudes against NaN and invalid times', () => {
    const summer = computeSunriseSunsetUtc({ year: 2026, month: 6, day: 21 }, 69.65, 18.96);
    const winter = computeSunriseSunsetUtc({ year: 2026, month: 12, day: 21 }, 69.65, 18.96);
    expect(summer.polarState).toBe('polar-day');
    expect(winter.polarState).toBe('polar-night');

    const tromso: GlobalCity = {
      ...GLOBAL_CITIES[0],
      id: 'tromso-polar',
      name: 'Tromsø',
      country: 'Norway',
      region: 'Europe',
      latDeg: 69.65,
      lonDeg: 18.96,
      tzOffsetHours: 1,
      ianaTz: 'Europe/Oslo',
      tzLabel: 'CET',
      elevationM: 10,
    };

    const saait = resolveGlobalSaaitForCity(2083, 'maghe-sankranti', tromso, 'Surya-Nepal');
    expect(Number.isFinite(saait.score)).toBe(true);
    expect(saait.score).toBeGreaterThanOrEqual(0);
    expect(saait.score).toBeLessThanOrEqual(100);
    expect(saait.peakTimeLocal).not.toContain('NaN');
    expect(saait.auspiciousWindowLocal).not.toContain('NaN');
    expect(saait.localSunrise).not.toContain('NaN');
    expect(saait.localSunset).not.toContain('NaN');
    expect(saait.scoreReasons.some((r) => /polar/i.test(r))).toBe(true);
  });

  it('rolls Nepal Sambat year only at Kachhala (0), keeping Kaula (11) in prior year', () => {
    // Amanta index 5 = Ashwin -> NS month (5 - 6 + 12) % 12 = 11 (Kaula)
    const kaulaNov = deriveNepalSambat(
      { year: 2026, month: 11, day: 1 },
      5, // Ashwin -> Kaula (11)
      false,
      25,
      'Surya-Nepal',
      'computed'
    );
    expect(kaulaNov.value.monthIndex).toBe(11);
    expect(kaulaNov.value.monthName).toBe('Kaula');
    expect(kaulaNov.value.year).toBe(1146);

    const kachhalaNov = deriveNepalSambat(
      { year: 2026, month: 11, day: 11 },
      6, // Kartik -> Kachhala (0)
      false,
      1,
      'Surya-Nepal',
      'computed'
    );
    expect(kachhalaNov.value.monthIndex).toBe(0);
    expect(kachhalaNov.value.monthName).toBe('Kachhala');
    expect(kachhalaNov.value.year).toBe(1147);
  });

  it('returns consistent cached eclipses across observers for the same year', () => {
    const ktm = GLOBAL_CITIES[0];
    const nyc = GLOBAL_CITIES.find((c) => c.id === 'new-york') ?? GLOBAL_CITIES[1];
    const e1 = findEclipsesInYear(2026, ktm);
    const e2 = findEclipsesInYear(2026, nyc);
    expect(e1.length).toBeGreaterThanOrEqual(2);
    expect(e1.length).toBe(e2.length);
    for (let i = 0; i < e1.length; i++) {
      expect(e1[i].kind).toBe(e2[i].kind);
      expect(e1[i].maxJdUtc).toBeCloseTo(e2[i].maxJdUtc, 8);
    }
  });

  it('handles boundary years, DST cities, and International Date Line cities cleanly', () => {
    const startAd = bsToAd({ year: 1901, month: 1, day: 1 });
    expect(adToBs(startAd)).toEqual({ year: 1901, month: 1, day: 1 });
    const endAd = bsToAd({ year: 2199, month: 12, day: 1 });
    expect(adToBs(endAd)).toEqual({ year: 2199, month: 12, day: 1 });

    const sampleCities = GLOBAL_CITIES.filter(
      (c) => Math.abs(c.lonDeg) > 150 || c.autumnDstOffsetHours !== undefined
    ).slice(0, 6);
    expect(sampleCities.length).toBeGreaterThan(0);
    for (const city of sampleCities) {
      const res = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', city, 'Surya-Nepal');
      expect(Number.isFinite(res.score)).toBe(true);
      expect(res.peakTimeLocal).not.toContain('NaN');
      expect(res.localSunrise).not.toContain('NaN');
    }
  });

  it('enforces subpath-safe PWA assets, CSP header, and relative service worker registration', () => {
    const root = resolve(process.cwd());
    const sw = readFileSync(resolve(root, 'public/sw.js'), 'utf-8');
    const html = readFileSync(resolve(root, 'public/index.html'), 'utf-8');
    const appJs = readFileSync(resolve(root, 'public/app.js'), 'utf-8');

    expect(sw).not.toContain("'/index.html'");
    expect(sw).toContain('self.registration.scope');
    expect(html).toContain('Content-Security-Policy');
    expect(html).toContain('href="./manifest.webmanifest"');
    expect(appJs).toContain(".register('./sw.js')");
    expect(appJs).not.toContain(".register('/sw.js')");
  });
});

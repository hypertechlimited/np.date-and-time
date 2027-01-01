import { describe, expect, it } from 'vitest';
import {
  GLOBAL_CITIES,
  WORLD_LANDMASSES,
  createCustomGlobalCity,
  getGlobalCityById,
  searchGlobalCities,
} from './data/global-cities';
import { NEPAL_77_DISTRICTS } from './data/nepal-districts';
import { generateGlobalSaaitIcs } from './ics';
import {
  resolveAllMajorSaaitsForCity,
  resolveGlobalSaaitForCity,
  resolveGlobalSaaitMatrix,
} from './saait';

describe('Owned Global Cities, 77 Nepal Districts & World Map Geometry', () => {
  it('contains all 77 Nepal districts across 7 provinces and 210+ global cities across 8 regions', () => {
    expect(NEPAL_77_DISTRICTS.length).toBe(77);
    const provinces = new Set(NEPAL_77_DISTRICTS.map((d) => d.province));
    expect(provinces.size).toBe(7);

    expect(GLOBAL_CITIES.length).toBeGreaterThanOrEqual(210);
    const regions = new Set(GLOBAL_CITIES.map((c) => c.region));
    expect(regions.size).toBe(8);

    const ids = new Set<string>();
    for (const c of GLOBAL_CITIES) {
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(c.latDeg).toBeGreaterThanOrEqual(-90);
      expect(c.latDeg).toBeLessThanOrEqual(90);
      expect(c.lonDeg).toBeGreaterThanOrEqual(-180);
      expect(c.lonDeg).toBeLessThanOrEqual(180);
      expect(c.ianaTz.length).toBeGreaterThan(3);
    }
  });

  it('creates custom offline city coordinates and supports search filtering', () => {
    const custom = createCustomGlobalCity({
      name: 'Pokhara Lakeside Custom',
      country: 'Nepal',
      latDeg: 28.209,
      lonDeg: 83.959,
      tzOffsetHours: 5.75,
      elevationM: 827,
    });
    expect(custom.isCustom).toBe(true);
    expect(custom.region).toBe('Nepal');
    expect(custom.tzLabel).toBe('UTC+05:45');

    const hits = searchGlobalCities('manang', [custom]);
    expect(hits.some((c) => c.id === 'manang')).toBe(true);
    const customHits = searchGlobalCities('lakeside', [custom]);
    expect(customHits[0]?.id).toBe(custom.id);
  });

  it('includes owned offline landmass polygons for world mapping', () => {
    expect(WORLD_LANDMASSES.length).toBeGreaterThanOrEqual(10);
    for (const lm of WORLD_LANDMASSES) {
      expect(lm.coords.length).toBeGreaterThanOrEqual(5);
    }
  });
});

describe('Global Saait Engine & Timed ICS Export', () => {
  it('resolves Vijaya Dashami 2083 BS in Kathmandu on 2026-10-21 with high confidence', () => {
    const ktm = getGlobalCityById('kathmandu');
    const res = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', ktm, 'Surya-Nepal');
    expect(res.localAd).toEqual({ year: 2026, month: 10, day: 21 });
    expect(res.dateShiftVsNepalDays).toBe(0);
    expect(res.peakTimeLocal).toMatch(/^\d{2}:\d{2}$/);
    expect(res.auspiciousWindowLocal).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
    expect(res.facingDirection.length).toBeGreaterThan(5);
    expect(res.officialRef?.peakTimeLocal).toBe('10:26');
    expect(res.score).toBeGreaterThanOrEqual(70);
  });

  it('resolves Vijaya Dashami 2083 BS in New York on 2026-10-20 (-1 day shift vs Nepal)', () => {
    const ny = getGlobalCityById('new-york');
    const res = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', ny, 'Surya-Nepal');
    expect(res.localAd).toEqual({ year: 2026, month: 10, day: 20 });
    expect(res.dateShiftVsNepalDays).toBe(-1);
    expect(res.officialRef?.localDateStr).toBe('2026-10-20');
  });

  it('generates timed city-specific Global Saait ICS with 30-min VALARM', () => {
    const ics = generateGlobalSaaitIcs(2083, 'new-york', 'Surya-Nepal');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-PT30M');
    expect(ics).toContain('DTSTART:20261020T');
    expect(ics).toContain('Vijaya Dashami');
  });

  it('resolves Bhai Tika 2083 BS for Sydney & Tokyo cleanly', () => {
    const syd = resolveGlobalSaaitForCity(2083, 'bhai-tika', 'sydney', 'Surya-Nepal');
    const tyo = resolveGlobalSaaitForCity(2083, 'bhai-tika', 'tokyo', 'Surya-Nepal');
    expect(syd.localAd.year).toBe(2026);
    expect(syd.localAd.month).toBe(11);
    expect(tyo.localAd.year).toBe(2026);
    expect(tyo.localAd.month).toBe(11);
    expect(syd.peakTimeLocal).toMatch(/^\d{2}:\d{2}$/);
    expect(tyo.peakTimeLocal).toMatch(/^\d{2}:\d{2}$/);
  });

  it('resolves all 12 major Saaits chronologically for any global city', () => {
    const all = resolveAllMajorSaaitsForCity(2083, 'london', 'Surya-Nepal');
    expect(all.length).toBe(12);
    const byId = new Map(all.map((s) => [s.festivalId, s]));
    expect(byId.get('haritalika-teej')?.localAd.month).toBe(9);
    expect(byId.get('govardhan-mha-puja')?.localAd.month).toBe(11);
    expect([2, 3]).toContain(byId.get('mahashivaratri')?.localAd.month);
    expect([2, 3]).toContain(byId.get('fagu-purnima')?.localAd.month);
    for (let i = 1; i < all.length; i++) {
      const prev = all[i - 1].localAd.year * 10000 + all[i - 1].localAd.month * 100 + all[i - 1].localAd.day;
      const cur = all[i].localAd.year * 10000 + all[i].localAd.month * 100 + all[i].localAd.day;
      expect(cur).toBeGreaterThanOrEqual(prev);
    }
  });

  it('computes full global matrix across all 210+ cities and districts cleanly', () => {
    const matrix = resolveGlobalSaaitMatrix(2083, 'vijaya-dashami', 'Surya-Nepal');
    expect(matrix.length).toBe(GLOBAL_CITIES.length);
    const americas = resolveGlobalSaaitMatrix(2083, 'vijaya-dashami', 'Surya-Nepal', 'Americas');
    expect(americas.length).toBeGreaterThanOrEqual(30);
    for (const row of americas) {
      expect(row.city.region).toBe('Americas');
      expect(row.dateShiftVsNepalDays).toBe(-1);
    }
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GLOBAL_CITIES,
  createCustomGlobalCity,
  getGlobalCityById,
  searchGlobalCities,
} from '../../src/data/global-cities';
import { NEPAL_77_DISTRICTS } from '../../src/data/nepal-districts';
import { generateGlobalSaaitIcs } from '../../src/ics';
import { resolveAllMajorSaaitsForCity, resolveGlobalSaaitForCity } from '../../src/saait';
import { computeAvakahadaChakra, generateCinaDossier } from '../../src/cina';
import {
  compareCinaProfiles,
  computePersonalDayBriefing,
} from '../../src/personal-jyotish';
import { decryptBackupPayload, encryptBackupPayload } from '../../src/backup';

test('owned global cities + all 77 Nepal districts + custom city helper work offline', () => {
  assert.equal(NEPAL_77_DISTRICTS.length, 77);
  assert.ok(GLOBAL_CITIES.length >= 210);
  const ktm = getGlobalCityById('kathmandu');
  assert.equal(ktm.country, 'Nepal');

  const custom = createCustomGlobalCity({
    name: 'Bandipur Ridge',
    latDeg: 27.9378,
    lonDeg: 84.4055,
    tzOffsetHours: 5.75,
  });
  assert.equal(custom.region, 'Nepal');
  const hits = searchGlobalCities('bandipur', [custom]);
  assert.equal(hits[0]?.id, custom.id);
});

test('global Saait and timed ICS export produce New York -1 day and VALARM reminders', () => {
  const ny = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', 'new-york', 'Surya-Nepal');
  assert.equal(ny.dateShiftVsNepalDays, -1);
  assert.deepEqual(ny.localAd, { year: 2026, month: 10, day: 20 });

  const all = resolveAllMajorSaaitsForCity(2083, 'sydney', 'Surya-Nepal');
  assert.equal(all.length, 12);

  const ics = generateGlobalSaaitIcs(2083, 'new-york', 'Surya-Nepal');
  assert.ok(ics.includes('TRIGGER:-PT30M'));
  assert.ok(ics.includes('DTSTART:20261020T'));
});

test('Nepali Cina, Tara/Chandra Bala daily briefing, Dosha, profile match, and WebCrypto backup pass', async () => {
  const av = computeAvakahadaChakra(2.0, 0);
  assert.equal(av.nawaranSyllable, 'Chu');
  const d1 = generateCinaDossier({
    mode: 'bs-ghadi',
    name: 'Test Native A',
    bs: { year: 2052, month: 3, day: 1 },
    ghadi: 12,
    pala: 30,
    observer: 'kathmandu',
  });
  const d2 = generateCinaDossier({
    mode: 'ad-clock',
    name: 'Test Native B',
    ad: { year: 1998, month: 5, day: 14 },
    hours: 8,
    minutes: 20,
    observer: 'manang',
  });
  assert.equal(d1.ashtakavarga.grandTotal, 337);
  assert.ok(d1.doshas.manglik.status.length > 0);
  const briefing = computePersonalDayBriefing(d1, { year: 2027, month: 1, day: 1 });
  assert.ok(['auspicious', 'mixed', 'caution'].includes(briefing.overallStatus));
  const match = compareCinaProfiles(d1, d2);
  assert.equal(match.gunMilan.maxScore, 36);

  const enc = await encryptBackupPayload({ count: 2 }, 'secret123');
  const dec = await decryptBackupPayload<{ count: number }>(enc, 'secret123');
  assert.equal(dec.count, 2);
});

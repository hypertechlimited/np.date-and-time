import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  GLOBAL_CITIES,
  createCustomGlobalCity,
  getGlobalCityById,
  searchGlobalCities,
} from '../../src/data/global-cities';
import { NEPAL_77_DISTRICTS } from '../../src/data/nepal-districts';
import { generateGlobalSaaitIcs } from '../../src/ics';
import {
  CHIME_BELL_PRESETS,
  evaluateSaaitChimeAlert,
  getSaaitPeakUtcMs,
  resolveAllMajorSaaitsForCity,
  resolveGlobalSaaitForCity,
} from '../../src/saait';
import { computeAvakahadaChakra, generateCinaDossier } from '../../src/cina';
import {
  compareCinaProfiles,
  computeDailyHoroscopeForecast,
  computePeriodHoroscopeForecast,
  computePersonalDayBriefing,
} from '../../src/personal-jyotish';
import { decryptBackupPayload, encryptBackupPayload } from '../../src/backup';
import { VERSION } from '../../src/index';

describe('Offline Global Cities, Saait, Cina & Hardening Suite', () => {
  it('supports all 77 Nepal districts, 210+ global cities, and custom city pins offline', () => {
    expect(NEPAL_77_DISTRICTS).toHaveLength(77);
    expect(GLOBAL_CITIES.length).toBeGreaterThanOrEqual(210);
    const ktm = getGlobalCityById('kathmandu');
    expect(ktm.country).toBe('Nepal');

    const custom = createCustomGlobalCity({
      name: 'Bandipur Ridge',
      latDeg: 27.9378,
      lonDeg: 84.4055,
      tzOffsetHours: 5.75,
    });
    expect(custom.region).toBe('Nepal');
    const hits = searchGlobalCities('bandipur', [custom]);
    expect(hits[0]?.id).toBe(custom.id);
  });

  it('computes global Saait and timed ICS export with New York -1 day and VALARM reminders', () => {
    const ny = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', 'new-york', 'Surya-Nepal');
    expect(ny.dateShiftVsNepalDays).toBe(-1);
    expect(ny.localAd).toEqual({ year: 2026, month: 10, day: 20 });

    const all = resolveAllMajorSaaitsForCity(2083, 'sydney', 'Surya-Nepal');
    expect(all).toHaveLength(12);

    const ics = generateGlobalSaaitIcs(2083, 'new-york', 'Surya-Nepal');
    expect(ics).toContain('TRIGGER:-PT30M');
    expect(ics).toContain('DTSTART:20261020T');
  });

  it('generates Nepali Cina dossiers, daily briefings, profile matching, and encrypted backups', async () => {
    const av = computeAvakahadaChakra(2.0, 0);
    expect(av.nawaranSyllable).toBe('Chu');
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
    expect(d1.ashtakavarga.grandTotal).toBe(337);
    expect(d1.doshas.manglik.status.length).toBeGreaterThan(0);
    const briefing = computePersonalDayBriefing(d1, { year: 2027, month: 1, day: 1 });
    expect(['auspicious', 'mixed', 'caution']).toContain(briefing.overallStatus);
    const match = compareCinaProfiles(d1, d2);
    expect(match.gunMilan.maxScore).toBe(36);

    const enc = await encryptBackupPayload({ count: 2 }, 'secret123');
    const dec = await decryptBackupPayload<{ count: number }>(enc, 'secret123');
    expect(dec.count).toBe(2);
  });

  it('rejects tampered, weak-iteration, or malformed encrypted backup envelopes', async () => {
    const valid = await encryptBackupPayload({ ok: true }, 'strong-pass');
    await expect(
      decryptBackupPayload({ ...valid, iterations: 10 }, 'strong-pass')
    ).rejects.toThrow(/iteration/i);
    await expect(
      decryptBackupPayload({ ...valid, iterations: 5_000_000 }, 'strong-pass')
    ).rejects.toThrow(/iteration/i);
    await expect(
      decryptBackupPayload({ ...valid, saltB64: 'AAAA' }, 'strong-pass')
    ).rejects.toThrow(/salt/i);
    await expect(
      decryptBackupPayload({ ...valid, ivB64: 'AAAA' }, 'strong-pass')
    ).rejects.toThrow(/IV/i);
    await expect(
      decryptBackupPayload(valid, 'wrong-pass')
    ).rejects.toThrow(/passphrase|tampered/i);
    await expect(
      encryptBackupPayload({ ok: true }, 'ab')
    ).rejects.toThrow(/4 characters/i);
  });

  it('computes daily, weekly, and monthly horoscope forecasts with Nepali parity', () => {
    const target = { year: 2027, month: 1, day: 1 };
    for (let rashiIdx = 0; rashiIdx < 12; rashiIdx++) {
      const fc = computeDailyHoroscopeForecast({
        profileLabel: `Rashi-${rashiIdx}`,
        natalMoonRashiIndex: rashiIdx,
        natalNakIndex: rashiIdx * 2,
        ad: target,
        profile: 'Surya-Nepal',
      });
      expect(fc.natalRashiIndex).toBe(rashiIdx);
      expect(fc.overallScore).toBeGreaterThanOrEqual(25);
      expect(fc.overallScore).toBeLessThanOrEqual(96);
      expect(fc.domains).toHaveLength(4);
      expect(fc.keyTransits).toHaveLength(7);
      expect(fc.taraBala).not.toBeNull();
      expect(fc.headlineNe.length).toBeGreaterThan(4);
      expect(fc.luckyNumber).toBeGreaterThanOrEqual(1);
      expect(fc.luckyNumber).toBeLessThanOrEqual(9);
    }

    const wk = computePeriodHoroscopeForecast({
      period: 'weekly',
      profileLabel: 'Mesha',
      natalMoonRashiIndex: 0,
      startAd: target,
      profile: 'Surya-Nepal',
    });
    expect(wk.series).toHaveLength(7);
    expect(wk.domains).toHaveLength(4);
    expect(wk.peakDays.length).toBeGreaterThanOrEqual(1);

    const mo = computePeriodHoroscopeForecast({
      period: 'monthly',
      profileLabel: 'Karka',
      natalMoonRashiIndex: 3,
      natalNakIndex: 7,
      startAd: target,
      profile: 'Surya-Nepal',
    });
    expect(mo.series).toHaveLength(30);
    expect(mo.peakDays).toHaveLength(3);
    expect(mo.majorEvents.length).toBe(mo.majorEventsNe.length);
  });

  it('triggers Saait chime alerts inside lead window with deduplication and Nepali labels', () => {
    expect(CHIME_BELL_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(CHIME_BELL_PRESETS.some((p) => p.id === 'temple-bell')).toBe(true);
    expect(CHIME_BELL_PRESETS.every((p) => p.labelNe.length > 2)).toBe(true);

    const ny = resolveGlobalSaaitForCity(2083, 'vijaya-dashami', 'new-york', 'Surya-Nepal');
    const peakMs = getSaaitPeakUtcMs(ny);

    const early = evaluateSaaitChimeAlert([ny], peakMs - 60 * 60_000, 15);
    expect(early?.status).toBe('upcoming');
    expect(early?.shouldChime).toBe(false);

    const insideLead = evaluateSaaitChimeAlert([ny], peakMs - 10 * 60_000, 15);
    expect(insideLead?.status).toBe('window-open');
    expect(insideLead?.shouldChime).toBe(true);

    const fired = new Set([insideLead!.alertKey]);
    const deduped = evaluateSaaitChimeAlert([ny], peakMs - 5 * 60_000, 15, fired);
    expect(deduped?.shouldChime).toBe(false);

    const peakNow = evaluateSaaitChimeAlert([ny], peakMs, 15);
    expect(peakNow?.status).toBe('peak-now');
    expect(peakNow?.shouldChime).toBe(true);

    const passed = evaluateSaaitChimeAlert([ny], peakMs + 30 * 60_000, 15);
    expect(passed?.status).toBe('passed');
    expect(passed?.shouldChime).toBe(false);
  });

  it('ships valid, aligned PWA manifest, icons, service worker, and safe frontend code', () => {
    const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf-8'));
    expect(pkg.version).toBe(VERSION);

    const manifest = JSON.parse(readFileSync(resolve('public/manifest.webmanifest'), 'utf-8'));
    expect(manifest.id).toBe('/');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.short_name.length).toBeLessThanOrEqual(12);

    const icons = manifest.icons as Array<{ src: string; sizes: string; purpose: string }>;
    expect(icons.some((i) => i.sizes === '192x192' && i.purpose === 'any')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);
    expect(icons.every((i) => !i.purpose.includes('any maskable'))).toBe(true);
    for (const icon of icons) {
      expect(existsSync(resolve('public', icon.src.replace(/^\//, '')))).toBe(true);
    }
    expect(existsSync(resolve('public/apple-touch-icon.png'))).toBe(true);

    const sw = readFileSync(resolve('public/sw.js'), 'utf-8');
    expect(sw).toContain(`nmiti-offline-v${VERSION}`);

    const appJs = readFileSync(resolve('public/app.js'), 'utf-8');
    const nonEmptyInnerHtml = appJs
      .split('\n')
      .filter((line) => line.includes('.innerHTML') && !/\.innerHTML\s*=\s*(''|""|``)\s*;/.test(line));
    expect(nonEmptyInnerHtml).toHaveLength(0);
  });
});

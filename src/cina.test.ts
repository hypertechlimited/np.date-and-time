import { describe, expect, it } from 'vitest';
import { decryptBackupPayload, encryptBackupPayload } from './backup';
import { computeAvakahadaChakra, generateCinaDossier } from './cina';
import {
  compareCinaProfiles,
  computeChandraBala,
  computeDoshaReport,
  computePersonalDayBriefing,
  computeTaraBala,
} from './personal-jyotish';

describe('Nepali Cina, Personal Daily Jyotish, Dosha & Encrypted Backup', () => {
  it('computes deterministic 108-pada Avakahada Chakra and Nawaran syllable', () => {
    const av = computeAvakahadaChakra(2.0, 0);
    expect(av.nawaranSyllable).toBe('Chu');
    expect(av.nawaranSyllableNe).toBe('चु');
    expect(av.rashi).toBe('Mesha');
    expect(av.nakshatra).toBe('Ashwini');
    expect(av.nakshatraPada).toBe(1);
    expect(av.gana).toBe('Deva');
    expect(av.nadi).toBe('Adi');
    expect(av.paya).toBe('Swarna (Gold)');
  });

  it('generates complete Cina dossier with Dosha breakdown and active Antardasha', () => {
    const dossier = generateCinaDossier({
      mode: 'bs-ghadi',
      name: 'Arjun',
      bs: { year: 2052, month: 3, day: 1 },
      ghadi: 12,
      pala: 30,
      observer: 'kathmandu',
      profile: 'Surya-Nepal',
      dashaYearMode: 'solar',
    });

    expect(dossier.personName).toBe('Arjun');
    expect(dossier.chartD1.grahas.length).toBe(9);
    expect(dossier.chartD9.length).toBe(10);
    expect(dossier.ashtakavarga.grandTotal).toBe(337);
    expect(dossier.shadbala.length).toBe(7);
    expect(dossier.dasha.mahadashas.length).toBe(9);
    expect(dossier.currentDashaSummary.mahadasha).not.toBeNull();
    expect(dossier.doshas).toBeDefined();
    expect(['None', 'Cancelled', 'Partial', 'Present']).toContain(dossier.doshas.manglik.status);
    expect(dossier.gocharaNow.length).toBe(9);
    expect(dossier.interpretationBoundary).toContain('deterministic');
  });

  it('computes Tara Bala, Chandra Bala, Personal Day Briefing, and Profile Compatibility', () => {
    const tb2 = computeTaraBala(0, 1); // Sampat
    expect(tb2.taraNumber).toBe(2);
    expect(tb2.isAuspicious).toBe(true);

    const cb8 = computeChandraBala(0, 7); // 8th house Chandrashtama
    expect(cb8.houseFromNatalMoon).toBe(8);
    expect(cb8.isChandrashtama).toBe(true);

    const chartA = generateCinaDossier({
      mode: 'ad-clock',
      name: 'Maya',
      ad: { year: 1998, month: 10, day: 21 },
      hours: 14,
      minutes: 25,
      observer: 'new-york',
      profile: 'Modern-Drik',
    });
    const chartB = generateCinaDossier({
      mode: 'bs-ghadi',
      name: 'Rohan',
      bs: { year: 2053, month: 7, day: 12 },
      ghadi: 15,
      pala: 10,
      observer: 'pokhara',
      profile: 'Modern-Drik',
    });

    const briefing = computePersonalDayBriefing(chartA, { year: 2027, month: 1, day: 1 });
    expect(['auspicious', 'mixed', 'caution']).toContain(briefing.overallStatus);
    expect(briefing.taraBala.taraNumber).toBeGreaterThanOrEqual(1);
    expect(briefing.taraBala.taraNumber).toBeLessThanOrEqual(9);

    const dosha = computeDoshaReport(chartA.chartD1);
    expect(typeof dosha.kaalsarpa.present).toBe('boolean');

    const match = compareCinaProfiles(chartA, chartB);
    expect(match.gunMilan.maxScore).toBe(36);
    expect(match.overallSummary).toContain('36');
  });

  it('encrypts and decrypts offline backup payloads via WebCrypto PBKDF2 + AES-GCM', async () => {
    const sample = { charts: [{ label: 'Sita', lagna: 'Simha' }], customCities: [] };
    const env = await encryptBackupPayload(sample, 'nepal-2083');
    expect(env.format).toBe('nmiti-encrypted-backup-v1');
    expect(env.cipher).toBe('AES-GCM-256');

    const restored = await decryptBackupPayload<typeof sample>(env, 'nepal-2083');
    expect(restored).toEqual(sample);

    await expect(decryptBackupPayload(env, 'wrong-pass')).rejects.toThrow(/Incorrect passphrase/);
  });
});

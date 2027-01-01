import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveLhosarDates, resolveNewariFestivals } from './cultural';
import {
  generateCustomEventsCsv,
  generateCustomEventsIcs,
  resolveCustomEventsForAdDate,
  resolveCustomEventsForBsYear,
  sanitizeCustomEvents,
  type CustomEventRule,
} from './custom-events';
import { findEclipsesInYear } from './eclipses';
import { OBSERVER_PRESETS } from './ephemeris';
import {
  generateEclipsesCsv,
  generateMonthPanchangCsv,
  generateProfileDiffCsv,
} from './exports';
import { computeChoghadiya, computeHora } from './jyotish';
import { getDayPanchang } from './panchang';
import { buildThreeProfileYearDiff } from './profile-diff';
import { planRecurringTithiDates } from './reminders';

const fmtIso = (d: { year: number; month: number; day: number }) =>
  `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;

describe('cultural festivals, reminders, polar/elevation guards, custom days & unified exports', () => {
  it('resolves BS 2083 Newari & Lhosar festivals with Amanta New-Moon bracketing', () => {
    const newari = resolveNewariFestivals(2083);
    const byId = new Map(newari.map((x) => [x.id, x]));

    // Confirmed Nepal 2083 dates:
    // Indra Jatra: ~2026-09-25/26, Mha Puja (NS 1147 start): 2026-11-10, Kija Puja: 2026-11-11,
    // Yomari Punhi: 2026-12-24, Ghode Jatra / Pahan Charhe: 2027-04-06
    expect(fmtIso(byId.get('indra-jatra')!.ad)).toMatch(
      /^2026-09-2[56]$/
    );
    expect(fmtIso(byId.get('mha-puja')!.ad)).toBe('2026-11-10');
    expect(fmtIso(byId.get('kija-puja')!.ad)).toBe('2026-11-11');
    expect(fmtIso(byId.get('yomari-punhi')!.ad)).toBe('2026-12-24');
    expect(fmtIso(byId.get('pahan-charhe')!.ad)).toBe('2027-04-06');

    const lhosars = resolveLhosarDates(2083);
    const sonam = lhosars.find((x) => x.tradition === 'Sonam Lhosar');
    const gyalpo = lhosars.find((x) => x.tradition === 'Gyalpo Lhosar');
    expect(sonam).toBeDefined();
    expect(gyalpo).toBeDefined();
    expect(fmtIso(sonam!.ad)).toBe('2027-02-07');
    expect(fmtIso(gyalpo!.ad)).toBe('2027-03-09');
  });

  it('computes accurate positive tithi overlapMinutes in planRecurringTithiDates', () => {
    const plan = planRecurringTithiDates({
      label: 'Janma Tithi Test',
      kind: 'janma-tithi',
      lunarMonthIndex0Baisakh: 0,
      paksha: 'Shukla',
      tithiDay1to15: 5,
      startBsYear: 2083,
      years: 2,
      profile: 'Surya-Nepal',
    });
    expect(plan.occurrences.length).toBe(2);
    for (const occ of plan.occurrences) {
      expect(occ.overlapMinutes).toBeGreaterThan(20);
      expect(occ.overlapMinutes).toBeLessThanOrEqual(480);
    }
  });

  it('guards polar-night Choghadiya/Hora spans and propagates observer elevation', () => {
    const tromso = {
      id: 'tromso-polar',
      name: 'Tromso Polar',
      latDeg: 69.65,
      lonDeg: 18.96,
      tzOffsetHours: 1,
      elevationM: 10,
    };
    const choghadiya = computeChoghadiya({ year: 2026, month: 12, day: 21 }, tromso);
    const hora = computeHora({ year: 2026, month: 12, day: 21 }, tromso);
    expect(choghadiya).toHaveLength(16);
    expect(hora).toHaveLength(24);
    for (const slot of [...choghadiya, ...hora]) {
      expect(slot.startNpt).toMatch(/^\d{2}:\d{2}$/);
      expect(slot.endNpt).toMatch(/^\d{2}:\d{2}$/);
      expect(slot.startNpt).not.toBe(slot.endNpt);
    }

    const seaLevel = getDayPanchang(
      { year: 2026, month: 4, day: 14 },
      'Surya-Nepal',
      { ...OBSERVER_PRESETS[0], elevationM: 0 }
    );
    const mountain = getDayPanchang(
      { year: 2026, month: 4, day: 14 },
      'Surya-Nepal',
      { ...OBSERVER_PRESETS[0], elevationM: 4000 }
    );
    expect(mountain.sunriseJdUtc).toBeLessThan(seaLevel.sunriseJdUtc);
    expect(mountain.sunsetJdUtc).toBeGreaterThan(seaLevel.sunsetJdUtc);
  });

  it('builds, sanitizes, resolves, and exports Custom Days & Festivals cleanly', () => {
    const dirtyInput = [
      { title: '   ', category: 'personal', recurrence: 'bs-annual' },
      {
        id: 'rule-bs',
        title: 'Nepali New Year Feast',
        titleNe: 'नयाँ वर्ष भोज',
        category: 'festival',
        recurrence: 'bs-annual',
        bsMonth: 1,
        bsDay: 32, // Should clamp cleanly to Baisakh 2083 length
      },
      {
        id: 'rule-lunar',
        title: 'Kul Puja',
        category: 'community',
        recurrence: 'lunar-tithi',
        lunarMonthIndex0Baisakh: 7,
        paksha: 'Shukla',
        tithiDay1to15: 15,
        observance: 'sunrise',
      },
      {
        id: 'rule-ad',
        title: 'Leap Day Birthday',
        category: 'personal',
        recurrence: 'ad-annual',
        adMonth: 2,
        adDay: 29, // Clamps to Feb 28 in non-leap years
      },
      {
        id: 'rule-one',
        title: 'Opening Ceremony',
        category: 'community',
        recurrence: 'one-time',
        bsYear: 2083,
        bsMonth: 2,
        bsDay: 10,
      },
    ];

    const rules: CustomEventRule[] = sanitizeCustomEvents(dirtyInput);
    expect(rules).toHaveLength(4);

    const resolved = resolveCustomEventsForBsYear(rules, 2083, 'Surya-Nepal', OBSERVER_PRESETS[0]);
    expect(resolved).toHaveLength(4);
    const bsItem = resolved.find((r) => r.ruleId === 'rule-bs');
    expect(bsItem?.bs.year).toBe(2083);
    expect(bsItem?.bs.month).toBe(1);
    expect(bsItem?.bs.day).toBeLessThanOrEqual(31);

    const adHits = resolveCustomEventsForAdDate(rules, bsItem!.ad, 'Surya-Nepal', OBSERVER_PRESETS[0]);
    expect(adHits.some((h) => h.ruleId === 'rule-bs')).toBe(true);

    const ics = generateCustomEventsIcs(rules, 2083, 'Surya-Nepal', OBSERVER_PRESETS[0]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('Nepali New Year Feast');
    expect(ics).toContain('BEGIN:VALARM');

    const csv = generateCustomEventsCsv(resolved);
    expect(csv.split('\r\n')[0]).toBe(
      'Title,Nepali Title,Category,Recurrence,BS Date,AD Date,Tithi,Rule,Notes'
    );
    expect(csv).toContain('Kul Puja');
  });

  it('generates valid RFC 4180 CSV exports for Month Panchang, 3-Profile Diff, and Eclipses', () => {
    const monthCsv = generateMonthPanchangCsv(2083, 1, 'Surya-Nepal', OBSERVER_PRESETS[0]);
    const monthRows = monthCsv.trim().split('\r\n');
    expect(monthRows[0]).toContain('BS Date,BS Month,AD Date,Weekday');
    expect(monthRows.length).toBeGreaterThanOrEqual(31);

    const diff = buildThreeProfileYearDiff(2083, { maxRows: 10 });
    const diffCsv = generateProfileDiffCsv(diff);
    expect(diffCsv.split('\r\n')[0]).toContain('AD Date,BS Surya-Nepal,BS Ketaki-Nepal,BS Modern-Drik');

    const eclipses = findEclipsesInYear(2026);
    const eclipsesCsv = generateEclipsesCsv(eclipses);
    expect(eclipsesCsv.split('\r\n')[0]).toContain('Date (NPT),Time (NPT),Kind,Phase');
    expect(eclipsesCsv.trim().split('\r\n').length).toBe(eclipses.length + 1);
  });

  it('stays 100% air-gapped and keeps every public module precached in sw.js and vite.config.ts', () => {
    const root = resolve(process.cwd());
    const sw = readFileSync(resolve(root, 'public/sw.js'), 'utf-8');
    const viteCfg = readFileSync(resolve(root, 'vite.config.ts'), 'utf-8');

    const filesToScan = [
      resolve(root, 'public/index.html'),
      resolve(root, 'public/app.js'),
      ...readdirSync(resolve(root, 'public/modules'))
        .filter((f) => f.endsWith('.js'))
        .map((f) => resolve(root, 'public/modules', f)),
    ];

    for (const filePath of filesToScan) {
      const content = readFileSync(filePath, 'utf-8');
      expect(content).not.toContain('IBM Plex');
      expect(content).not.toContain('Plus Jakarta');
      expect(content).not.toContain('fonts.googleapis.com');
      expect(content).not.toContain('fonts.gstatic.com');
    }

    const moduleFiles = readdirSync(resolve(root, 'public/modules')).filter((f) => f.endsWith('.js'));
    for (const mod of moduleFiles) {
      expect(sw).toContain(`./modules/${mod}`);
      expect(viteCfg).toContain(`modules/${mod}`);
    }
  });
});

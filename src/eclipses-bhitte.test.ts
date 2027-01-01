import { describe, expect, it } from 'vitest';
import {
  adToBs,
  evaluateEclipseCountdown,
  findEclipsesInYear,
  findUpcomingEclipse,
  generateEclipseIcs,
  OBSERVER_PRESETS,
} from './index.js';

describe('Eclipse Horizon Visibility, Live Countdown Engine & ICS Export', () => {
  const kathmandu = OBSERVER_PRESETS[0];

  it('detects rising/setting partial-visibility eclipses via C1/C4 altitude sampling (2026-03-03 KTM)', () => {
    const eclipses2026 = findEclipsesInYear(2026, kathmandu);
    const mar03 = eclipses2026.find(
      (e) => e.nptDate.year === 2026 && e.nptDate.month === 3 && e.nptDate.day === 3
    );
    expect(mar03).toBeDefined();
    expect(mar03?.kind).toBe('lunar');
    expect(mar03?.phaseType).toBe('total');
    expect(mar03?.visibleLocally).toBe(true);
    expect(mar03?.contactStartJdUtc).toBeTypeOf('number');
    expect(mar03?.contactEndJdUtc).toBeTypeOf('number');
    expect(mar03?.c2JdUtc).toBeTypeOf('number');
    expect(mar03?.c3JdUtc).toBeTypeOf('number');
    expect(mar03?.sutakStartJdUtc).toBeTypeOf('number');
  });

  it('finds the upcoming Total Lunar Eclipse visible in Nepal (2028-12-31 / BS 2085 Poush 17)', () => {
    const jan2027UtcMs = Date.UTC(2027, 0, 1, 12, 0, 0);
    const nextTotal = findUpcomingEclipse({
      nowUtcMs: jan2027UtcMs,
      observer: kathmandu,
      kind: 'lunar',
      phaseType: 'total',
      visibleOnly: true,
      maxSearchYears: 10,
    });

    expect(nextTotal).not.toBeNull();
    expect(nextTotal?.kind).toBe('lunar');
    expect(nextTotal?.phaseType).toBe('total');
    expect(nextTotal?.visibleLocally).toBe(true);
    expect(nextTotal?.nptDate).toEqual({ year: 2028, month: 12, day: 31 });
    expect(nextTotal?.bodyAltitudeDeg).toBeGreaterThan(60);

    const bs = adToBs(nextTotal!.nptDate, 'Surya-Nepal');
    expect(bs.year).toBe(2085);
    expect(bs.month).toBe(9); // Poush
  });

  it('evaluates live eclipse countdown stages (upcoming, sutak-active, partial, totality, completed) and alert deduplication', () => {
    const jan2027UtcMs = Date.UTC(2027, 0, 1, 12, 0, 0);
    const ev = findUpcomingEclipse({
      nowUtcMs: jan2027UtcMs,
      observer: kathmandu,
      kind: 'lunar',
      phaseType: 'total',
      visibleOnly: true,
      maxSearchYears: 10,
    })!;

    const c1Ms = (ev.contactStartJdUtc! - 2440587.5) * 86_400_000;
    const c2Ms = (ev.c2JdUtc! - 2440587.5) * 86_400_000;
    const c3Ms = (ev.c3JdUtc! - 2440587.5) * 86_400_000;
    const c4Ms = (ev.contactEndJdUtc! - 2440587.5) * 86_400_000;
    const sutakMs = (ev.sutakStartJdUtc! - 2440587.5) * 86_400_000;

    // 1) Long before eclipse: upcoming, not notifying yet
    const far = evaluateEclipseCountdown(ev, c1Ms - 48 * 3_600_000, 60);
    expect(far.stage).toBe('upcoming');
    expect(far.days).toBeGreaterThanOrEqual(2);
    expect(far.shouldNotify).toBe(false);

    // 2) Inside Sutak Kaal before C1: sutak-active
    const inSutak = evaluateEclipseCountdown(ev, sutakMs + 60_000, 540);
    expect(inSutak.stage).toBe('sutak-active');
    expect(inSutak.shouldNotify).toBe(true);

    // 3) Lead window (30 min before C1) fires once and deduplicates via firedKeys
    const fired = new Set<string>();
    const preC1First = evaluateEclipseCountdown(ev, c1Ms - 30 * 60_000, 60, fired);
    expect(preC1First.shouldNotify).toBe(true);
    fired.add(preC1First.alertKey);

    const preC1Second = evaluateEclipseCountdown(ev, c1Ms - 29 * 60_000, 60, fired);
    expect(preC1Second.shouldNotify).toBe(false);

    // 4) Between C1 and C2: partial ingress
    const partial = evaluateEclipseCountdown(ev, (c1Ms + c2Ms) / 2, 60);
    expect(partial.stage).toBe('partial');
    expect(partial.eclipseProgressPct).toBeGreaterThan(0);
    expect(partial.eclipseProgressPct).toBeLessThan(100);

    // 5) Between C2 and C3: totality active
    const totality = evaluateEclipseCountdown(ev, (c2Ms + c3Ms) / 2, 60);
    expect(totality.stage).toBe('totality');

    // 6) After C4: completed
    const after = evaluateEclipseCountdown(ev, c4Ms + 120_000, 60);
    expect(after.stage).toBe('completed');
    expect(after.eclipseProgressPct).toBe(100);
    expect(after.shouldNotify).toBe(false);
  });

  it('exports a valid RFC 5545 .ics calendar file with C1 and Sutak VALARMs', () => {
    const ev = findUpcomingEclipse({
      nowUtcMs: Date.UTC(2027, 0, 1),
      observer: kathmandu,
      kind: 'lunar',
      phaseType: 'total',
      visibleOnly: true,
      maxSearchYears: 10,
    })!;

    const ics = generateEclipseIcs(ev, kathmandu.name);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('Total Lunar Eclipse (Max ');
    expect(ics).toContain('DTSTART:20281231T');
    expect(ics).toContain('TRIGGER:-PT60M');
    expect(ics).toContain('Sutak Kaal begins');
    expect(ics).toContain('END:VCALENDAR');
  });
});

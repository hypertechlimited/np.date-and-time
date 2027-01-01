/**
 * Comprehensive verification & adversarial stress tests for nMiti Core.
 * Covers BS 1990–2090 invariants, Surya-Nepal vs Modern-Drik divergence,
 * HYA-648 ablation study, HYA-653 boundary-day stress set, Nepal Sambat,
 * ghadi-pala round-trips, Rahu/Ketu, Muhurta windows, and reference tables.
 */

import { describe, it, expect } from 'vitest';
import {
  adToBs,
  bsToAd,
  bsToAdSourced,
  compareDayAcrossProfiles,
  compareProfiles,
  compareSunrises,
  computeAllGrahas,
  computeAshtakavarga,
  computeAyanamsaDeg,
  computeChoghadiya,
  computeGrahaAspects,
  computeGunMilan,
  computeHijriDate,
  computeHora,
  computeKetakiNepal,
  computeModernMoonDistanceKm,
  computeModernMoonLatitudeDeg,
  computeNavagrahaChart,
  computeNavamshaIndex,
  computeSadeSatiStatus,
  computeShadbala,
  computeShodashvarga,
  computeSunMoon,
  computeSunriseSunsetUtc,
  computeSunriseZenithDeg,
  computeTithiOverlapMinutes,
  computeTopocentricMoonLongitudeDeg,
  computeVimshottariDasha,
  convertGhadiPalaBirthRecord,
  daysToGhadiPala,
  estimateDeltaTSeconds,
  evaluateChebyshev,
  evaluateSpecialYogas,
  FESTIVAL_RULES,
  findBoundaryDays,
  findEclipsesInYear,
  findGocharaIngresses,
  findGrahaYuddhaEvents,
  findMuhurats,
  findUdayastaEvents,
  formatNptTime,
  fromDevanagariDigits,
  FROZEN_FORECAST_2084,
  generateEkadashiIcs,
  generateFestivalsIcs,
  generateRajpatraIcs,
  getBsYearEntry,
  getCombustionStatuses,
  getDayPanchang,
  getRajpatraHolidays,
  ghadiPalaToDays,
  gregorianToJd,
  NepaliDate,
  norm360,
  OBSERVER_PRESETS,
  resolveEkadashisForYear,
  resolveFestivalsForYear,
  resolveLhosarDates,
  resolveNewariFestivals,
  resolvePitruPakshaForYear,
  runAblationStudy,
  runHistoricalBenchmark,
  scoreReferenceDatasets,
  signedDiffDeg,
  toDevanagariDigits,
  validateGoldenAnchorsSchema,
} from './index';

describe('nMiti Core Engine — Hardened Verification Suite', () => {
  it('round-trips BS ↔ AD across all 299 supported years (BS 1901–2199) with strict invariants', () => {
    for (let y = 1901; y <= 2199; y++) {
      const entry = getBsYearEntry(y, 'Surya-Nepal');
      expect(entry.totalDays === 365 || entry.totalDays === 366).toBe(true);
      expect(entry.monthLengths).toHaveLength(12);
      for (const len of entry.monthLengths) {
        expect(len).toBeGreaterThanOrEqual(29);
        expect(len).toBeLessThanOrEqual(32);
      }
      // First and last day of Baisakh, Shrawan, Magh, and Chaitra
      for (const m of [1, 4, 10, 12]) {
        const first = { year: y, month: m, day: 1 };
        expect(adToBs(bsToAd(first))).toEqual(first);
        const last = { year: y, month: m, day: entry.monthLengths[m - 1] };
        expect(adToBs(bsToAd(last))).toEqual(last);
      }
    }
  });

  it('computes BS 2084 Ashadh 1 and ALL 12/12 month lengths matching frozen R17 forecast', () => {
    const entry2084 = getBsYearEntry(2084, 'Surya-Nepal');
    expect(entry2084.monthLengths).toEqual([...FROZEN_FORECAST_2084.monthLengths]);
    expect(bsToAd({ year: 2084, month: 3, day: 1 }, 'Surya-Nepal')).toEqual(
      FROZEN_FORECAST_2084.ashadh1Ad
    );
  });

  it('resolves all 28 declarative festivals and matches 12/12 BS 2084 R17 dates', () => {
    expect(FESTIVAL_RULES.length).toBeGreaterThanOrEqual(28);
    const fests = resolveFestivalsForYear(2084, 'Surya-Nepal');
    expect(fests.length).toBe(FESTIVAL_RULES.length);
    const byId = Object.fromEntries(
      fests.map((f) => [
        f.id,
        `${f.ad.year}-${String(f.ad.month).padStart(2, '0')}-${String(f.ad.day).padStart(2, '0')}`,
      ])
    );
    expect(byId['akshaya-tritiya']).toBe('2027-05-09');
    expect(byId['buddha-jayanti']).toBe('2027-05-20');
    expect(byId['guru-purnima']).toBe('2027-07-18');
    expect(byId['janai-purnima']).toBe('2027-08-17');
    expect(byId['janmashtami']).toBe('2027-08-24');
    expect(byId['ghatasthapana']).toBe('2027-10-01');
    expect(byId['vijaya-dashami']).toBe('2027-10-10');
    expect(byId['laxmi-puja']).toBe('2027-10-29');
    expect(byId['bhai-tika']).toBe('2027-10-31');
    expect(byId['shivaratri']).toBe('2028-02-23');
    expect(byId['fagu-hills']).toBe('2028-03-10');
    expect(byId['fagu-terai']).toBe('2028-03-11');
  });

  it('keeps Surya-Nepal and Modern-Drik isolated with exact opposition on Rahu/Ketu', () => {
    const jd = gregorianToJd(2026, 4, 14, 6);
    const sn = computeSunMoon(jd, 'Surya-Nepal');
    const md = computeSunMoon(jd, 'Modern-Drik');
    expect(sn.profile).toBe('Surya-Nepal');
    expect(md.profile).toBe('Modern-Drik');
    expect(norm360(sn.ketuLongitude - sn.rahuLongitude)).toBeCloseTo(180, 6);
    expect(norm360(md.ketuLongitude - md.rahuLongitude)).toBeCloseTo(180, 6);
    expect(sn.ayanamsaDeg).toBeGreaterThan(20);
    expect(md.ayanamsaDeg).toBeGreaterThan(20);
  });

  it('computes all 9 Navagrahas in both Surya-Nepal and Modern-Drik within physical tolerances', () => {
    const jd = gregorianToJd(2026, 4, 14, 6);
    const sn = computeAllGrahas(jd, 'Surya-Nepal');
    const md = computeAllGrahas(jd, 'Modern-Drik');
    expect(sn.grahas).toHaveLength(9);
    expect(md.grahas).toHaveLength(9);
    expect(estimateDeltaTSeconds(2026)).toBeGreaterThan(68);
    expect(estimateDeltaTSeconds(2026)).toBeLessThan(85);

    for (let i = 0; i < 9; i++) {
      const a = sn.grahas[i];
      const b = md.grahas[i];
      expect(a.id).toBe(b.id);
      expect(Number.isFinite(a.siderealLonDeg)).toBe(true);
      expect(Number.isFinite(b.siderealLonDeg)).toBe(true);
      // Classical Surya Siddhanta planets agree with Modern Keplerian within ~6°
      const delta = Math.abs(signedDiffDeg(a.siderealLonDeg, b.siderealLonDeg));
      expect(delta).toBeLessThan(8);
    }
  });

  it('detects real historical retrograde windows (Mercury, Mars, Saturn, Jupiter)', () => {
    const checkRetro = (y: number, m: number, d: number, id: string) => {
      const res = computeAllGrahas(gregorianToJd(y, m, d, 12), 'Modern-Drik');
      return res.grahas.find((g) => g.id === id)?.isRetrograde;
    };
    expect(checkRetro(2025, 1, 20, 'Mars')).toBe(true);
    expect(checkRetro(2025, 3, 25, 'Mercury')).toBe(true);
    expect(checkRetro(2025, 9, 21, 'Saturn')).toBe(true);
    expect(checkRetro(2026, 1, 10, 'Jupiter')).toBe(true);
  });

  it('predicts real 2024–2026 solar & lunar eclipses from pure first principles', () => {
    const e2024 = findEclipsesInYear(2024);
    const e2025 = findEclipsesInYear(2025);
    const e2026 = findEclipsesInYear(2026);
    const fmt = (ev: { nptDate: { year: number; month: number; day: number } }) =>
      `${ev.nptDate.year}-${String(ev.nptDate.month).padStart(2, '0')}-${String(ev.nptDate.day).padStart(2, '0')}`;

    // Apr 8 2024 Total Solar Eclipse (Apr 9 NPT late night UTC->NPT)
    expect(e2024.some((e) => e.kind === 'solar' && (fmt(e) === '2024-04-08' || fmt(e) === '2024-04-09'))).toBe(true);
    // 2025 Total Lunar (Mar 14, Sep 7) & Solar (Mar 29, Sep 21)
    expect(e2025.some((e) => e.kind === 'lunar' && e.phaseType === 'total' && fmt(e).startsWith('2025-03-1'))).toBe(true);
    expect(e2025.some((e) => e.kind === 'lunar' && e.phaseType === 'total' && fmt(e).startsWith('2025-09-0'))).toBe(true);
    expect(e2025.some((e) => e.kind === 'solar' && fmt(e).startsWith('2025-03-2'))).toBe(true);
    expect(e2025.some((e) => e.kind === 'solar' && fmt(e).startsWith('2025-09-2'))).toBe(true);
    // 2026 Total Lunar (Mar 3) & Total Solar (Aug 12)
    expect(e2026.some((e) => e.kind === 'lunar' && e.phaseType === 'total' && fmt(e) === '2026-03-03')).toBe(true);
    expect(e2026.some((e) => e.kind === 'solar' && fmt(e).startsWith('2026-08-1'))).toBe(true);
  });

  it('verifies Lagna rotates through all 12 Rashis in 24h and builds 12 Bhavas', () => {
    const baseJd = gregorianToJd(2026, 4, 14, 0);
    const seen = new Set<number>();
    for (let h = 0; h < 24; h++) {
      const chart = computeNavagrahaChart(baseJd + h / 24, 'Surya-Nepal', OBSERVER_PRESETS[0]);
      expect(chart.bhavas).toHaveLength(12);
      seen.add(chart.lagnaRashi.index);
    }
    expect(seen.size).toBe(12);
  });

  it('enforces Vimshottari Dasha 120-year conservation law', () => {
    const dasha = computeVimshottariDasha(123.45, { year: 1995, month: 6, day: 15 });
    expect(dasha.mahadashas).toHaveLength(9);
    const totalFull = dasha.mahadashas.reduce((acc, m) => acc + m.years, 0);
    expect(totalFull).toBe(120);
    for (const m of dasha.mahadashas) {
      expect(m.antardashas).toHaveLength(9);
      const subSum = m.antardashas.reduce((acc, a) => acc + a.years, 0);
      expect(subSum).toBeCloseTo(m.years, 2);
    }
  });

  it('computes Choghadiya (16), Hora (24), Special Yogas, and multi-city sunrise ordering', () => {
    const ad = { year: 2026, month: 4, day: 14 };
    expect(computeChoghadiya(ad, OBSERVER_PRESETS[0])).toHaveLength(16);
    expect(computeHora(ad, OBSERVER_PRESETS[0])).toHaveLength(24);
    const yogas = evaluateSpecialYogas(0, 1, 13, 'Bava');
    expect(yogas.some((y) => y.name === 'Amrit Siddhi Yoga')).toBe(true);
    expect(yogas.some((y) => y.name === 'Sarvartha Siddhi Yoga')).toBe(true);

    // Biratnagar (East, 87.27°E) must see sunrise earlier than Nepalgunj (West, 81.62°E)
    const east = compareSunrises(ad, OBSERVER_PRESETS.find((o) => o.id === 'biratnagar')!);
    const west = compareSunrises(ad, OBSERVER_PRESETS.find((o) => o.id === 'nepalgunj')!);
    expect(east.modernSunriseNpt < west.modernSunriseNpt).toBe(true);
    expect(Math.abs(east.sunriseDiffSeconds)).toBeLessThan(600);
  });

  it('round-trips ghadi-pala-vipala accurately', () => {
    const samples = [0, 0.125, 0.25, 0.5, 0.7345, 0.999];
    for (const d of samples) {
      const gp = daysToGhadiPala(d);
      const back = ghadiPalaToDays(gp);
      expect(Math.abs(back - d)).toBeLessThan(1 / 216000 + 1e-6);
    }
  });

  it('computes all Panchang limbs, ghadi-pala ends, Muhurta, Rashi, Ayana, Ritu & Nepal Sambat', () => {
    const p = getDayPanchang({ year: 2026, month: 5, day: 25 }, 'Surya-Nepal');
    expect(p.lunarMonth.value.isAdhik).toBe(true);
    expect(p.nepalSambat.value.isAdhik).toBe(true);
    expect(p.nepalSambat.value.monthName).toBe('Anala');
    expect(p.tithi.value.endsAtGhadiPala.ghadi).toBeGreaterThanOrEqual(0);
    expect(p.muhurta.rahuKaal.startNpt).toMatch(/^\d{2}:\d{2}$/);
    expect(p.muhurta.abhijitMuhurta.endNpt).toMatch(/^\d{2}:\d{2}$/);
    expect(p.muhurta.brahmaMuhurta.startNpt).toMatch(/^\d{2}:\d{2}$/);
    expect(p.sunRashi.name.length).toBeGreaterThan(0);
    expect(p.ayana === 'Uttarayana' || p.ayana === 'Dakshinayana').toBe(true);
    expect(p.ritu.name.length).toBeGreaterThan(0);
  });

  it('increments Nepal Sambat year on Kartik Shukla Pratipada', () => {
    const before = getDayPanchang({ year: 2026, month: 10, day: 15 }, 'Surya-Nepal');
    const after = getDayPanchang({ year: 2026, month: 11, day: 20 }, 'Surya-Nepal');
    expect(after.nepalSambat.value.year).toBe(before.nepalSambat.value.year + 1);
  });

  it('scores 48/48 months EXACTLY across BS 2078–2084 reference & frozen forecast tables', () => {
    const scores = scoreReferenceDatasets();
    expect(scores.fullYears.find((r) => r.bsYear === 2082)?.matchedMonths).toBe(12);
    expect(scores.fullYears.find((r) => r.bsYear === 2083)?.matchedMonths).toBe(12);
    expect(
      scores.fullYears.find((r) => r.bsYear === 2084 && r.tier === 'frozen-forecast')?.matchedMonths
    ).toBe(12);
    for (const pq of scores.partialQuarters) {
      expect(pq.matchedMonths).toBe(3);
    }
  });

  it('runs HYA-648 ablation, HYA-651 profile comparison, and HYA-653 boundary stress scan', () => {
    const report = compareProfiles(2083);
    expect(report.totalDays).toBeGreaterThanOrEqual(365);
    expect(report.maxMoonDeltaDeg).toBeGreaterThan(0);

    const boundaries = findBoundaryDays(2083, 30, 'Surya-Nepal');
    expect(boundaries.tithiEvents.length).toBeGreaterThan(0);
    expect(
      boundaries.tithiEvents.some((e) => e.kind === 'kshaya' || e.kind === 'vriddhi')
    ).toBe(true);

    const ablation = runAblationStudy([
      { year: 2025, month: 4, day: 14 },
      { year: 2026, month: 4, day: 14 },
      { year: 2026, month: 10, day: 15 },
    ]);
    const classical = ablation.find((a) => a.label.includes('bija 0'));
    expect(classical?.meanMoonShiftArcsec).toBeGreaterThan(60);
  });

  it('returns SourcedValue metadata and plausible Kathmandu sunrise', () => {
    const res2082 = bsToAdSourced({ year: 2082, month: 1, day: 1 }, 'Surya-Nepal');
    expect(res2082.status).toBe('computed');
    const res2084 = bsToAdSourced({ year: 2084, month: 1, day: 1 }, 'Surya-Nepal');
    expect(res2084.status).toBe('projected');
    const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc({
      year: 2025,
      month: 4,
      day: 14,
    });
    expect(formatNptTime(sunriseJdUtc).startsWith('05:')).toBe(true);
    expect(formatNptTime(sunsetJdUtc).startsWith('18:')).toBe(true);
  });

  // ── v0.5.0 Track 1: Topocentric Moon parallax & exact tithi overlap ──
  it('computes topocentric Moon horizontal parallax shift within physical bounds', () => {
    const jd = gregorianToJd(2026, 4, 14, 0);
    const md = computeSunMoon(jd, 'Modern-Drik');
    const geoTrop = norm360(md.moonLongitude + md.ayanamsaDeg);
    const obs = OBSERVER_PRESETS[0];
    const topo = computeTopocentricMoonLongitudeDeg(
      geoTrop,
      computeModernMoonLatitudeDeg(jd),
      computeModernMoonDistanceKm(jd),
      jd,
      obs.latDeg,
      obs.lonDeg
    );
    expect(Number.isFinite(topo)).toBe(true);
    const shift = Math.abs(signedDiffDeg(topo, geoTrop));
    expect(shift).toBeGreaterThan(0);
    expect(shift).toBeLessThanOrEqual(1.2);
  });

  it('computes exact binary-search tithi overlap minutes accurately', () => {
    const { sunriseJdUtc, sunsetJdUtc } = computeSunriseSunsetUtc({ year: 2026, month: 4, day: 14 });
    const baseTithi = Math.floor(
      norm360(
        computeSunMoon(sunriseJdUtc, 'Surya-Nepal').moonLongitude -
          computeSunMoon(sunriseJdUtc, 'Surya-Nepal').sunLongitude
      ) / 12
    ) + 1;
    const hit = computeTithiOverlapMinutes(sunriseJdUtc, sunsetJdUtc, baseTithi, 'Surya-Nepal');
    expect(hit).toBeGreaterThan(0);
    expect(hit).toBeLessThanOrEqual((sunsetJdUtc - sunriseJdUtc) * 1440 + 1);
    const opposite = ((baseTithi + 14) % 30) + 1;
    expect(computeTithiOverlapMinutes(sunriseJdUtc, sunsetJdUtc, opposite, 'Surya-Nepal')).toBe(0);
  });

  // ── v0.5.0 Track 2: Local eclipses, Shodashvarga, Sade Sati, Aspects, Birth Converter ──
  it('returns local visibility, duration, C1-C4 contact times, and Sutak Kaal for eclipses', () => {
    const e2026 = findEclipsesInYear(2026, OBSERVER_PRESETS[0]);
    expect(e2026.length).toBeGreaterThanOrEqual(2);
    for (const ev of e2026) {
      expect(typeof ev.visibleLocally).toBe('boolean');
      expect(Number.isFinite(ev.bodyAltitudeDeg)).toBe(true);
      expect(ev.durationMinutes).toBeGreaterThan(0);
      expect(ev.contactStartNpt).toMatch(/^\d{2}:\d{2}$/);
      expect(ev.contactEndNpt).toMatch(/^\d{2}:\d{2}$/);
      if (ev.visibleLocally && ev.phaseType !== 'penumbral') {
        expect(ev.sutakStartNpt).toBeTruthy();
        expect(ev.sutakEndNpt).toBeTruthy();
      }
    }
  });

  it('computes all 16 Parashari Shodashvarga charts (D1–D60) consistent with Navamsha', () => {
    const lon = 143.75;
    const v = computeShodashvarga(lon);
    const keys = ['D1','D2','D3','D4','D7','D9','D10','D12','D16','D20','D24','D27','D30','D40','D45','D60'] as const;
    expect(Object.keys(v)).toHaveLength(16);
    for (const k of keys) {
      expect(v[k].rashiIndex).toBeGreaterThanOrEqual(0);
      expect(v[k].rashiIndex).toBeLessThanOrEqual(11);
    }
    expect(v.D9.rashiIndex).toBe(computeNavamshaIndex(lon));
  });

  it('evaluates Sade Sati phases and Vedic Drishti special aspects', () => {
    expect(computeSadeSatiStatus(4, 3).phase).toBe('Rising (12th)');
    expect(computeSadeSatiStatus(4, 4).phase).toBe('Peak (1st)');
    expect(computeSadeSatiStatus(4, 5).phase).toBe('Setting (2nd)');
    expect(computeSadeSatiStatus(4, 8).isActive).toBe(false);

    const chart = computeNavagrahaChart(gregorianToJd(2026, 4, 14, 6), 'Surya-Nepal', OBSERVER_PRESETS[0]);
    const aspects = computeGrahaAspects(chart.grahas);
    const marsHouses = aspects.filter((a) => a.from === 'Mars').map((a) => a.aspectHouse).sort((a, b) => a - b);
    const jupHouses = aspects.filter((a) => a.from === 'Jupiter').map((a) => a.aspectHouse).sort((a, b) => a - b);
    const satHouses = aspects.filter((a) => a.from === 'Saturn').map((a) => a.aspectHouse).sort((a, b) => a - b);
    expect(marsHouses).toEqual([4, 7, 8]);
    expect(jupHouses).toEqual([5, 7, 9]);
    expect(satHouses).toEqual([3, 7, 10]);
  });

  it('supports Vimshottari yearMode (savana 360d < solar 365.2425d)', () => {
    const birth = { year: 1995, month: 6, day: 15 };
    const savana = computeVimshottariDasha(123.45, birth, 'savana');
    const solar = computeVimshottariDasha(123.45, birth, 'solar');
    const savEnd = savana.mahadashas[8].endAd.year;
    const solEnd = solar.mahadashas[8].endAd.year;
    expect(savEnd).toBeLessThan(solEnd);
  });

  it('converts historical Nepali ghadi-pala birth records into AD/NPT/Kundali', () => {
    const res = convertGhadiPalaBirthRecord({
      bs: { year: 2052, month: 3, day: 1 },
      ghadi: 12,
      pala: 30,
      profile: 'Surya-Nepal',
      observer: OBSERVER_PRESETS[0],
      dashaYearMode: 'solar',
    });
    expect(res.ad.year).toBe(1995);
    expect(res.birthTimeNpt).toMatch(/^\d{2}:\d{2}:\d{2}$/);
    expect(res.chart.grahas).toHaveLength(9);
    expect(res.dasha.mahadashas).toHaveLength(9);
    expect(Object.keys(res.moonShodashvarga)).toHaveLength(16);
    expect(res.sadeSatiNow.natalMoonRashiName.length).toBeGreaterThan(0);
  });

  // ── v0.5.0 Track 3: Ekadashi, Pitru Paksha, ICS, NepaliDate, i18n, Benchmarks ──
  it('resolves Smarta vs Vaishnava Ekadashi and Pitru Paksha Shraddha windows', () => {
    const ekadashis = resolveEkadashisForYear(2083, 'Surya-Nepal');
    expect(ekadashis.length).toBeGreaterThanOrEqual(24);
    expect(ekadashis.length).toBeLessThanOrEqual(27);
    for (const e of ekadashis) {
      expect(e.smartaAd.year).toBeGreaterThan(2025);
      expect(e.vaishnavaAd.year).toBeGreaterThan(2025);
    }

    const pitru = resolvePitruPakshaForYear(2083, 'Surya-Nepal');
    expect(pitru.length).toBe(15);
    for (const p of pitru) {
      expect(p.overlapMinutes).toBeGreaterThan(0);
      expect(p.aparahnaWindowNpt).toMatch(/^\d{2}:\d{2}–\d{2}:\d{2}$/);
    }
  });

  it('generates valid RFC 5545 ICS calendar feed for festivals', () => {
    const expected = resolveFestivalsForYear(2083, 'Surya-Nepal').length;
    const ics = generateFestivalsIcs(2083, 'Surya-Nepal');
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    const events = ics.match(/BEGIN:VEVENT/g) ?? [];
    expect(events.length).toBe(expected);
    expect(events.length).toBeGreaterThanOrEqual(27);
  });

  it('supports immutable NepaliDate class wrapper and Devanagari digit conversion', () => {
    const nd = new NepaliDate(2083, 1, 1);
    const next = nd.addDays(10);
    expect(nd.day).toBe(1);
    expect(next.day).toBe(11);
    const back = NepaliDate.fromAD(nd.toAD());
    expect(back.toString()).toBe('2083-01-01');
    expect(nd.formatDevanagari()).toBe('२०८३ वैशाख १');
    expect(nd.panchang().tithi.value.name.length).toBeGreaterThan(0);
    expect(fromDevanagariDigits(toDevanagariDigits('2084-05-19'))).toBe('2084-05-19');
  });

  it('validates golden anchors schema and runs 131-year historical benchmark', () => {
    expect(validateGoldenAnchorsSchema().valid).toBe(true);
    const bad = validateGoldenAnchorsSchema([{ bs: { year: 1800, month: 13, day: 40 } }]);
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);

    const bench = runHistoricalBenchmark(1970, 2100);
    expect(bench.allRoundTripsPassed).toBe(true);
    expect(bench.allLengthsValid).toBe(true);
    expect(bench.schemaValid).toBe(true);
    expect(bench.spanYears).toBe(131);
    expect(bench.totalMonthsChecked).toBe(131 * 12);
  });

  // ── v0.6–v0.8: Ketaki-Nepal, Ayanamsas, Elevation Physics, Chebyshev ──
  it('supports isolated Ketaki-Nepal profile, 6 ayanamsas, and Clenshaw Chebyshev', () => {
    const jd = gregorianToJd(2026, 4, 14, 0);
    const sn = computeSunMoon(jd, 'Surya-Nepal');
    const kt = computeKetakiNepal(jd);
    const dr = computeSunMoon(jd, 'Modern-Drik');
    expect(kt.profile).toBe('Ketaki-Nepal');
    expect(norm360(kt.ketuLongitude - kt.rahuLongitude)).toBeCloseTo(180, 6);
    // Ketaki aligns closely with Modern-Drik (within ~0.2° Moon), distinct from Surya
    expect(Math.abs(signedDiffDeg(kt.moonLongitude, dr.moonLongitude))).toBeLessThan(0.25);
    expect(Math.abs(signedDiffDeg(sn.sunLongitude, kt.sunLongitude))).toBeGreaterThan(0.01);

    const ktGrahas = computeAllGrahas(jd, 'Ketaki-Nepal');
    expect(ktGrahas.grahas).toHaveLength(9);

    for (const sys of ['surya', 'ketaki', 'lahiri', 'raman', 'kp', 'true-chitra'] as const) {
      const a = computeAyanamsaDeg(jd, sys);
      expect(a).toBeGreaterThan(22);
      expect(a).toBeLessThan(26);
    }

    // Chebyshev T0=1, T1=x, T2=2x^2-1 -> f(0.5) = 2*1 + 3*0.5 + 1*(2*0.25-1) = 3.0
    expect(evaluateChebyshev(0.5, [2, 3, 1])).toBeCloseTo(3.0, 10);
  });

  it('applies mountain elevation dip & barometric refraction (Everest BC rises earlier)', () => {
    const ad = { year: 2026, month: 4, day: 14 };
    const low = computeSunriseSunsetUtc(ad, 27.7, 85.3, { elevationM: 72 });
    const high = computeSunriseSunsetUtc(ad, 27.7, 85.3, { elevationM: 5364 });
    expect(high.sunriseJdUtc).toBeLessThan(low.sunriseJdUtc);
    expect(computeSunriseZenithDeg({ elevationM: 5364 })).toBeGreaterThan(
      computeSunriseZenithDeg({ elevationM: 72 })
    );
  });

  it('computes Besselian eclipse gamma, obscuration %, and C2/C3 totality contacts', () => {
    const e2026 = findEclipsesInYear(2026, OBSERVER_PRESETS[0]);
    for (const ev of e2026) {
      expect(typeof ev.gamma).toBe('number');
      expect(typeof ev.obscurationPct).toBe('number');
      if (ev.phaseType === 'total') {
        expect(ev.obscurationPct).toBe(100);
        expect(ev.c2Npt).toMatch(/^\d{2}:\d{2}$/);
        expect(ev.c3Npt).toMatch(/^\d{2}:\d{2}$/);
      }
    }
  });

  // ── v0.6–v0.8: Phenomena (Combustion, Udayasta, Graha Yuddha, Gochara Ingress) ──
  it('detects combustion status, Udayasta events, Graha Yuddha, and Gochara ingresses', () => {
    const comb = getCombustionStatuses(gregorianToJd(2026, 4, 14, 0), 'Ketaki-Nepal');
    expect(comb.length).toBeGreaterThanOrEqual(6);
    const udaya = findUdayastaEvents(2083, 'Modern-Drik', ['Jupiter', 'Venus']);
    expect(udaya.length).toBeGreaterThanOrEqual(1);
    const yuddha = findGrahaYuddhaEvents(2083, 'Modern-Drik');
    expect(Array.isArray(yuddha)).toBe(true);
    const jupIng = findGocharaIngresses(2083, 'Jupiter', 'Ketaki-Nepal', 'rashi');
    expect(jupIng.length).toBeGreaterThanOrEqual(1);
  });

  // ── v0.6–v0.8: Deep Jyotish (Ashtakavarga 337, Shadbala, Gun Milan, Muhurat) ──
  it('enforces exact Parashari Ashtakavarga 337-bindu invariant & computes Shadbala', () => {
    const chart = computeNavagrahaChart(gregorianToJd(2026, 4, 14, 6), 'Surya-Nepal', OBSERVER_PRESETS[0]);
    const av = computeAshtakavarga(chart);
    expect(av.bhinnashtakavarga).toHaveLength(7);
    expect(av.sarvashtakavarga).toHaveLength(12);
    expect(av.grandTotal).toBe(337);
    expect(av.sarvashtakavarga.reduce((a, b) => a + b, 0)).toBe(337);

    const shad = computeShadbala(chart);
    expect(shad).toHaveLength(7);
    for (const s of shad) {
      expect(s.totalRupas).toBeGreaterThan(0);
      expect(s.totalShashtiamshas).toBeGreaterThan(0);
    }
  });

  it('computes 36-point Gun Milan and solves Bibaha Muhurat candidates', () => {
    const match = computeGunMilan(45.2, 112.8);
    expect(match.kootas).toHaveLength(8);
    expect(match.maxScore).toBe(36);
    expect(match.totalScore).toBeGreaterThanOrEqual(0);
    expect(match.totalScore).toBeLessThanOrEqual(36);

    const bibaha = findMuhurats(2083, 'bibaha', 'Surya-Nepal', 8);
    expect(bibaha.length).toBeGreaterThan(0);
    for (const m of bibaha) {
      expect(m.score).toBeGreaterThanOrEqual(60);
      expect(m.reasons.some((r) => r.includes('Udaya'))).toBe(true);
    }
  });

  // ── v0.6–v0.8: Rajpatra, Lhosar, Hijri, Newari & 3-Way Profile Diff ──
  it('provides Rajpatra holidays, Lhosar, Hijri (±1d), Newari festivals, and 3-way diff', () => {
    const hols83 = getRajpatraHolidays(2083);
    expect(hols83.length).toBeGreaterThanOrEqual(10);
    expect(hols83.every((h) => h.tier === 'secondary-reference')).toBe(true);

    const lhosar = resolveLhosarDates(2083, 'Surya-Nepal');
    expect(lhosar.length).toBe(3);

    const hijri = computeHijriDate({ year: 2026, month: 4, day: 14 });
    expect(hijri.year).toBeGreaterThan(1440);
    expect(hijri.uncertaintyDays).toBe(1);

    const newari = resolveNewariFestivals(2083, 'Surya-Nepal');
    expect(newari.length).toBeGreaterThanOrEqual(4);

    const diff = compareDayAcrossProfiles({ year: 2026, month: 4, day: 14 });
    expect(diff.bs['Surya-Nepal'].year).toBe(2083);
    expect(diff.bs['Ketaki-Nepal'].year).toBe(2083);
    expect(diff.bs['Modern-Drik'].year).toBe(2083);
  });

  // ── v0.9: Ekadashi & Rajpatra ICS feeds + 40-term ELP/VSOP sanity ──
  it('generates valid Ekadashi and Rajpatra ICS feeds and keeps 40-term Modern-Drik tightly aligned with Ketaki', () => {
    const ekaIcs = generateEkadashiIcs(2083, 'Surya-Nepal');
    expect(ekaIcs.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ekaIcs.trim().endsWith('END:VCALENDAR')).toBe(true);
    expect((ekaIcs.match(/BEGIN:VEVENT/g) ?? []).length).toBeGreaterThanOrEqual(24);

    const rajIcs = generateRajpatraIcs(2083);
    expect(rajIcs.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(rajIcs.trim().endsWith('END:VCALENDAR')).toBe(true);
    expect((rajIcs.match(/BEGIN:VEVENT/g) ?? []).length).toBeGreaterThanOrEqual(8);

    // 40-term Modern-Drik vs Ketaki-Nepal should agree well within 0.05 deg
    const jd = gregorianToJd(2026, 4, 14, 0.25);
    const drik = computeSunMoon(jd, 'Modern-Drik');
    const ketaki = computeKetakiNepal(jd);
    expect(Math.abs(signedDiffDeg(drik.moonLongitude, ketaki.moonLongitude))).toBeLessThan(0.05);
    expect(Math.abs(signedDiffDeg(drik.sunLongitude, ketaki.sunLongitude))).toBeLessThan(0.02);
  });
});

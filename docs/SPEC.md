# nMiti Core — Specification (`v0.9.0`)

## Calendar Profiles & Time Scales

nMiti strictly isolates three astronomical profiles (never silently blended):

| Profile | Ephemeris & Ayanamsa | Time Scale | Lunar Node |
|---------|----------------------|------------|------------|
| `Surya-Nepal` | Classical Surya Siddhanta (configurable lunar apogee bija, default `-4`) | Ujjain / classical solar mean | Classical mean node |
| `Ketaki-Nepal` | 40-term Meeus/ELP-2000/82 + Ketaki ayanamsa (`23.857083°` at J2000.0) | TT (`UTC + ΔT`, NASA Espenak & Meeus) | True oscillating node |
| `Modern-Drik` | 40-term Meeus/ELP-2000/82 + Chitrapaksha/Lahiri (`23.853056°` at J2000.0) | TT (`UTC + ΔT`, NASA Espenak & Meeus) | Mean node |

`estimateDeltaTSeconds(year)` and `utcJdToTtJd(jdUtc)` live in `src/astronomy.ts` as the single source of truth (re-exported by `src/ephemeris.ts`).

## Sunrise, Elevation & Polar Handling

- `computeSunriseSunsetUtc` supports observer elevation and atmospheric refraction (ISA barometric pressure/temperature + horizon dip `-0.0347°·√h`), propagated through Panchang, Festivals, Ekadashis, and Pitru Paksha.
- High-latitude dates explicitly classify `polarState: 'normal' | 'polar-day' | 'polar-night'` before clamping `cosH`, preventing `NaN`/`Infinity` divisions in Choghadiya and Hora calculations in `src/saait.ts`.

## BS ↔ AD Conversion

Bikram Sambat (BS) is a sidereal solar calendar based on the Surya Siddhanta.

### Range

- **BS:** 1901-01-01 to 2199-12-30
- **AD:** 1844-04-11 to 2143-04-15
- **Total days:** 109,212

### Month Structure

BS months have variable lengths (29–32 days). Month lengths are NOT derivable
arithmetically — they follow astronomical rules (Sankranti moments).

### Conversion Strategy

| Approach | Use Case |
|----------|----------|
| Reference tables + solver | Historical/current range (unverified placeholders remain labeled `computed` until primary PDFs are checked) |
| Astronomical computation | Future projections (`bsYear >= 2084` labeled `projected`) |
| Hybrid | Label every value with explicit profile, rule, source, and confidence |

## Metadata Contract

Every sourced value carries:

```typescript
interface SourcedValue<T> {
  value: T;
  status: 'official' | 'computed' | 'projected';
  profile: 'Surya-Nepal' | 'Ketaki-Nepal' | 'Modern-Drik';
  rule: string;       // Citation of the rule used
  source: string;     // Source document/reference
  confidence: number; // 0.0 - 1.0
}
```

## Golden Tests & Verification Status

Target verification benchmarks (pending primary-source PDF review `HYA-649`):

1. Official Nepal Panchanga Nirnayak Samiti almanac (2082, 2083 BS)
2. Known BS ↔ AD date pairs (currently unverified placeholders in `tests/golden/anchors.json`)
3. Tithi end times (±1 minute tolerance)

## Current Scope (`v0.9.0`) vs Remaining `v1.0` Gates

**Implemented at `computed` / `projected` tier:**
- BS ↔ AD conversion, five-limb Panchang, Nepal Sambat derivation (year rollover at Kachhala Thwa Pratipada), Amanta New-Moon bracketing for Newari & Lhosar dates
- Declarative festival, Ekadashi (Smarta/Vaishnava), Pitru Paksha, Janma Tithi/Shraddha planner, Custom Days & Festivals engine, and eclipse engine (cached global syzygy solves + interactive contact-phase visibility map & SVG export)
- Global Saait engine across 77 Nepal districts & 210+ cities with shareable offline SVG/PNG cards and `.ics` export
- Nepali Cina / Kundali calculations (Lagna, Navagraha, Vimshottari Dasha, Ashtakavarga, Shadbala, Gun Milan)
- Unified RFC 4180 CSV + RFC 5545 `.ics` + JSON + SVG exporters
- 100% air-gapped subpath-safe offline PWA with zero external font requests, modular UI components, build-time hashed Service Worker cache, and Content Security Policy

**Not yet complete for `v1.0`:**
- Primary-source NPNS 2082–2083 PDF verification (`HYA-649`)
- Qualified Jyotishi review (`HYA-664`) & BS 2084 blind check (`HYA-661`)
- Playwright E2E suite & optional REST API server

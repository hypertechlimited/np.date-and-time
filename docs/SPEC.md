# nMiti Core — Specification

## Calendar Rule

**Profile:** Surya-Nepal-1.0
**Data Version:** 2082-83-official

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
| Lookup tables | Official range (verified against almanac) |
| Astronomical computation | Future projections |
| Hybrid | Label each value with source |

## Metadata Contract

Every date value must carry:

```typescript
interface SourcedValue<T> {
  value: T;
  status: 'official' | 'computed' | 'projected';
  profile: 'Surya-Nepal' | 'Modern-Drik';
  rule: string;      // Citation of the rule used
  source: string;    // Source document/reference
  confidence: number; // 0.0 - 1.0
}
```

## Golden Tests

Tests must pass against:

1. Official Nepal Panchanga Nirnayak Samiti almanac (2082, 2083 BS)
2. Known BS ↔ AD date pairs
3. Tithi end times (±1 minute tolerance)

## Non-Goals (M0)

- No Jyotish/kundali calculations
- No festival rules engine
- No web UI
- No API server

# nMiti 2.0 — Design & Architecture

## Design Principles

### 1. Separation of Computed and Official

```
┌─────────────────────────────────────┐
│         Value Storage               │
├─────────────────────────────────────┤
│ official: { value, source, date }   │  ← Shown first to users
│ computed: { value, algorithm }      │  ← Kept for reference
│ projected: { value, method }        │  ← Future predictions
└─────────────────────────────────────┘
```

### 2. Metadata Contract

Every value carries:

```typescript
interface SourcedValue<T> {
  value: T;
  status: 'official' | 'computed' | 'projected';
  profile: 'Surya-Nepal' | 'Modern-Drik';
  rule: string;       // Citation of calculation rule
  source: string;     // Source document/reference
  confidence: number; // 0.0 - 1.0
}
```

### 3. Festival Rules as Data

```
festival-rules/
├── dashain-2082.json     # Data file, not code
├── tihar-2082.json
└── schema.json           # Validation schema
```

### 4. Profile Isolation

```
 Surya-Nepal Profile          Modern-Drik Profile
 ──────────────────          ────────────────────
 Traditional calculation      Astronomical calculation
 Official almanac basis       Swiss Ephemeris basis
 NEVER mixed silently         Always labeled
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    nMiti Core Engine                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   BS ↔ AD    │  │   Panchang   │  │   Festival   │      │
│  │  Conversion  │  │  Calculator  │  │    Rules     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │             │
│         └──────────────────┴──────────────────┘             │
│                            │                                 │
│                  ┌─────────────────┐                        │
│                  │  Data Layer     │                        │
│                  │  - Lookup tables │                        │
│                  │  - Golden tests  │                        │
│                  │  - Source docs   │                        │
│                  └─────────────────┘                        │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## Data Flow

```
Input (AD or BS date)
        │
        ▼
┌─────────────────┐
│  Validation     │
└─────────────────┘
        │
        ▼
┌─────────────────┐         ┌──────────────────┐
│  Lookup Table   │◄────────│  Official Data   │
│  (verified)     │         │  (almanac PDFs)  │
└─────────────────┘         └──────────────────┘
        │
        ▼ (if not in table)
┌─────────────────┐
│  Computation    │◄────────┐
│  (astronomical) │         │
└─────────────────┘         │
        │                   │
        ▼                   │
┌─────────────────────────────────┐
│  SourcedValue<T>                │
│  - value                        │
│  - status: official/computed    │
│  - profile: Surya-Nepal/Drik    │
│  - rule: citation               │
│  - source: reference            │
│  - confidence: 0.0-1.0          │
└─────────────────────────────────┘
```

---

## Repository Structure

```
np.date-and-time/
├── src/
│   ├── index.ts              # Public API exports
│   ├── types.ts              # Shared type definitions
│   ├── conversion.ts         # BS ↔ AD conversion
│   ├── panchang/             # (M2) Panchang calculations
│   ├── festivals/            # (M2) Festival rules engine
│   └── jyotish/              # (M4) Jyotish calculations
├── tests/
│   ├── golden/               # Golden test dataset
│   └── unit/                 # Unit tests
├── data/
│   ├── almanac/              # Official almanac data
│   ├── festivals/            # Festival rules (JSON)
│   └── holidays/             # Holiday lists
├── docs/
│   ├── VISION.md             # Project vision
│   ├── ROADMAP.md            # Milestones
│   ├── DESIGN.md             # This file
│   ├── SPEC.md               # Algorithm specification
│   └── LINEAR.md             # Linear sync reference
├── .github/
│   └── workflows/
│       ├── ci.yml            # CI pipeline
│       └── deploy.yml        # GitHub Pages deploy
└── package.json
```

---

## Testing Strategy

### Golden Tests

Tests verify against official almanac data:

```typescript
// Golden anchor structure
const GOLDEN_ANCHORS = [
  {
    bs: { year: 2082, month: 1, day: 1 },
    ad: { year: 2025, month: 4, day: 14 },
    note: 'Nepali New Year 2082',
    source: 'NPNS Almanac 2082, p.1'
  }
];
```

### Test Levels

| Level | Purpose |
|-------|---------|
| Unit | Individual function correctness |
| Golden | Match official almanac values |
| Integration | End-to-end conversion flow |
| Blind | Independent verification |

---

*From Linear Project P-HYA-29*

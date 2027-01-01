# nMiti 2.0 — Verified Nepali Calendar, Panchang and Jyotish

> **"Miti" (میتी) means "date" in Nepali.** nMiti = Nepal + Miti = Nepal's Date.

A fresh start: **official-Nepal calendar and panchang engine where every answer shows its rule, source and confidence.** Jyotish follows once the calendar is proven.

---

## Project Links

| | |
|---|---|
| **Linear Project** | [P-HYA-29 — nMiti 2.0](https://linear.app/hyamuji/project/nmiti-20-verified-nepali-calendar-panchang-and-jyotish-c4bdb196398c) |
| **Team** | HyaMuji |
| **Repository** | hypertechlimited/np.date-and-time |
| **Status** | M0 Proof — In Progress |

---

## Vision

Build a Nepali calendar and panchang that **matches the official almanac** and **shows how each answer was reached**. Every value carries its provenance: status, profile, rule, and source.

### The Problem

> *"Bikram Sambat is lunisolar. Month lengths are not fixed — a month that ran 31 days last year may run 32 this year, and which months those are varies year to year in a pattern that is not derivable arithmetically."*

Nepal runs on **Bikram Sambat (BS)**, a sidereal solar calendar based on the **Surya Siddhanta**. Unlike Gregorian, BS ↔ AD conversion has **no simple formula**. Existing solutions either:
- Use lookup tables (limited range, need yearly updates)
- Use astronomical computation (may not match official almanac)
- Lack verification against primary sources

### Our Approach

**Hybrid verification:** Official lookup tables for verified range + astronomical computation for projections. Every value labeled with its source.

---

## Milestones

| Milestone | Target | Exit Criteria | Status |
|-----------|--------|---------------|--------|
| **M0 Proof** | 15 Feb 2027 | PDFs read, rules cited, blind test published, licences clear | 🔄 7% |
| **M1 Engine** | TBD | BS conversion and tithi with golden tests in CI | ⏳ 0% |
| **M2 Panchang** | TBD | Five limbs, lunar months, festival rules tested | ⏳ 0% |
| **M3 Product** | TBD | API and web app live, real user tested | ⏳ 0% |
| **M4 Jyotish** | TBD | Verified lagna and graha calculations | ⏳ 0% |

---

## Prototype Verification Results

From research (R17), tested against official 2082-83 almanac:

| Check | Result |
|-------|--------|
| Printed tithi, nakshatra, yoga, karana end times | 367 checked, all within 1 min |
| Month starts, BS 1975–2083 | 1,291 of 1,308 matched |
| Festival dates 2082–83 | 49 of 49 after 3 corrections |
| BS 2084 forecast | Not scored yet — first real test |

---

## Design Principles

1. **Computed vs. Official separated** — store both, show official first
2. **Every value carries metadata** — status, profile, rule, source, confidence
3. **Festival rules are data, not code** — update without redeploy
4. **Never mix profiles silently** — Surya-Nepal vs. Modern always labeled
5. **Verification before features** — M0 Proof before production code

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript (ES2022) |
| **Build** | Vite |
| **Testing** | Vitest |
| **Linting** | ESLint + typescript-eslint |
| **Deployment** | GitHub Pages (static) |
| **CI/CD** | GitHub Actions |

---

## Documentation

| Document | Description |
|----------|-------------|
| [VISION.md](docs/VISION.md) | Full project vision and goals |
| [ROADMAP.md](docs/ROADMAP.md) | Milestones and timeline |
| [DESIGN.md](docs/DESIGN.md) | Architecture and design principles |
| [SPEC.md](docs/SPEC.md) | Calendar algorithm specification |
| [LINEAR.md](docs/LINEAR.md) | Linear sync index |
| [LINEAR_ISSUES.md](docs/LINEAR_ISSUES.md) | All 19 Linear issues (full mirror) |
| [LINEAR_RESOURCES.md](docs/LINEAR_RESOURCES.md) | All 8 Linear documents (full mirror) |

---

## Development

```bash
npm install          # Install dependencies
npm run dev          # Start dev server
npm run build        # Build for production
npm run test         # Run tests
npm run lint         # Run ESLint
npm run typecheck    # Type check
npm run check        # Run all checks
```

### Pre-Push Hook

A git pre-push hook runs typecheck, lint, and tests automatically before every push.

---

## License

MIT — See [LICENSE](LICENSE).

> [!NOTE]
> Legal review deferred per project owner decision (2027-01-01). Do not publish almanac-derived data until cleared.

---

*Last synced from Linear: 2027-01-01*

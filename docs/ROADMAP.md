# nMiti 2.0 — Roadmap

## Milestone Overview

| # | Milestone | Target | Status | Progress |
|---|-----------|--------|--------|----------|
| M0 | Proof | 15 Feb 2027 | 🔄 In Progress | 55% |
| M1 | Engine | v0.9.0 | 🔄 Computed (awaiting official goldens) | 85% |
| M2 | Panchang & Festivals | v0.9.0 | 🔄 Computed (awaiting Jyotishi review) | 80% |
| M3 | Product | v0.9.0 | 🔄 Offline PWA live (REST API planned) | 75% |
| M4 | Jyotish | v0.9.0 | 🔄 Computed (awaiting review) | 70% |

---

## M0 — Proof (Verification Gates)

**Exit Criteria:** Official PDFs read by us, rules cited, blind test published, licences clear.

### Tasks

| Issue | Task | Status |
|-------|------|--------|
| HYA-663 | Freeze: commit nmiti-core 0.1.0 to Git | ✅ Done |
| HYA-649 | Data: build primary-source test set from NPNS 2082–2083 PDFs | 🔄 In Progress (anchors unverified) |
| HYA-664 | Reviewer: find qualified Jyotishi | ⏳ Backlog |
| HYA-661 | Check 2084 forecast against approved patro | ⏳ Backlog |
| HYA-652 | Legal: licenses (skipped per owner) | ⏭️ Canceled |
| HYA-662 | Legal: Samiti order (skipped per owner) | ⏭️ Canceled |

### Deliverables

- [x] Repository scaffold (TypeScript + Vite + Vitest + ESLint)
- [x] CI/CD pipeline (GitHub Actions)
- [x] GitHub Pages deployment workflow (subpath-safe PWA)
- [x] Pre-push git hooks
- [x] Zero-dependency TT/ΔT ephemeris & adversarial edge-case test suite
- [ ] Golden test dataset verified from official NPNS 2082–2083 PDFs
- [ ] Domain reviewer (Jyotishi) sign-off
- [ ] Blind BS 2084 test publication

---

## M1 — Engine (`v0.9.0` Computed)

**Exit Criteria:** BS conversion and tithi package with golden tests in CI.

- [x] BS ↔ AD conversion (1901–2199 BS range) with explicit provenance
- [x] Isolated profiles: `Surya-Nepal`, `Ketaki-Nepal`, and `Modern-Drik` on unified TT/ΔT
- [x] Shared lunar/solar solver (40-term Meeus/ELP-2000/82 + mean/true node separation)
- [x] Single-source `estimateDeltaTSeconds` and `utcJdToTtJd` time-scale helpers
- [x] Elevation-aware sunrise/sunset with polar-day/polar-night guards
- [x] Zero third-party runtime dependencies
- [ ] Official NPNS golden verification (`HYA-649`)

---

## M2 — Panchang & Festivals (`v0.9.0` Computed)

**Exit Criteria:** Five limbs, lunar months and festival rules tested against official data.

- [x] Tithi, Nakshatra, Yoga, Karana, Vara (five limbs) with elevation propagation
- [x] Lunar months (Amanta/Purnimanta) and Nepal Sambat rollover derivation
- [x] Declarative festival, Ekadashi (Smarta/Vaishnava), and Pitru Paksha resolvers
- [x] Solar/lunar eclipse engine with cached syzygy solves
- [x] Global Saait engine across 77 Nepal districts & 210+ cities with `.ics` export
- [ ] Official holiday lists & verified NPNS PDF cross-checks
- [ ] Jyotishi rule sign-off (`HYA-664`)

---

## M3 — Product (`v0.9.0` Offline PWA)

**Exit Criteria:** API and web app live, tested with real users.

- [x] Offline-first installable PWA (Today, Month, Convert, Festivals, Global Saait, Cina)
- [x] Subpath-safe Service Worker with build-time SHA-256 cache busting & CSP header
- [x] Passphrase-encrypted offline backups (PBKDF2-SHA256 + AES-GCM-256)
- [x] Nepali / English bilingual interface
- [ ] Modular TypeScript UI migration from vanilla `public/app.js`
- [ ] Self-hosted fonts for 100% air-gapped typography
- [ ] Automated Playwright E2E tests across mobile/tablet/desktop viewports
- [ ] Optional REST API (`api.nmiti.dev`)

---

## M4 — Jyotish (`v0.9.0` Computed)

**Exit Criteria:** Lagna and graha calculations verified; interpretation labelled.

- [x] Janma Kundali / Nepali Cina (North/South charts, Avakahada Chakra)
- [x] Lagna (ascendant) and 9-body Navagraha positions
- [x] Vimshottari Dasha, Ashtakavarga, Shadbala, Gun Milan, transit forecasts
- [x] Computed status and rule provenance clearly surfaced
- [ ] Qualified Jyotishi verification (`HYA-664`)

---

## Remaining Gates to `v1.0`

1. Verify `tests/golden/anchors.json` against primary-source NPNS 2082–2083 PDFs (`HYA-649`)
2. Complete qualified Jyotishi review of Panchang, festival, Saait, and Cina outputs (`HYA-664`)
3. Score blind BS 2084 forecast against approved Samiti patro (`HYA-661`)
4. Modularize UI layer & add cross-viewport Playwright E2E coverage

---

*From Linear Project P-HYA-29*

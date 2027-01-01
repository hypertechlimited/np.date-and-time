# nMiti 2.0 — Roadmap

## Milestone Overview

| # | Milestone | Target | Status | Progress |
|---|-----------|--------|--------|----------|
| M0 | Proof | 15 Feb 2027 | 🔄 In Progress | 7% |
| M1 | Engine | TBD | ⏳ Not Started | 0% |
| M2 | Panchang & Festivals | TBD | ⏳ Not Started | 0% |
| M3 | Product | TBD | ⏳ Not Started | 0% |
| M4 | Jyotish | TBD | ⏳ Not Started | 0% |

---

## M0 — Proof (Current)

**Exit Criteria:** Official PDFs read by us, rules cited, blind test published, licences clear.

### Tasks

| Issue | Task | Status |
|-------|------|--------|
| HYA-663 | Freeze: commit nmiti-core 0.1.0 to Git | ✅ Done |
| HYA-649 | Data: build primary-source test set from almanac PDFs | 🔄 In Progress |
| HYA-664 | Reviewer: find qualified Jyotishi | ⏳ Backlog |
| HYA-661 | Check 2084 forecast against approved patro | ⏳ Backlog |
| HYA-652 | Legal: licenses (skipped per owner) | ⏭️ Canceled |
| HYA-662 | Legal: Samiti order (skipped per owner) | ⏭️ Canceled |

### Deliverables

- [x] Repository scaffold (TypeScript + Vite + Vitest)
- [x] CI/CD pipeline (GitHub Actions)
- [x] GitHub Pages deployment workflow
- [x] ESLint configuration
- [x] Pre-push git hooks
- [ ] Golden test dataset from official almanac
- [ ] Domain reviewer sign-off
- [ ] Blind test publication

---

## M1 — Engine

**Exit Criteria:** BS conversion and tithi package with golden tests in CI.

### Planned Features

- BS ↔ AD conversion (1901–2199 BS range)
- Tithi calculation (sunrise-based)
- Month length determination
- Golden test suite in CI
- Zero third-party runtime dependencies

### Key Issue

- HYA-651: Ship official-Nepal (Surya Siddhanta) sun, moon, tithi as core profile
- HYA-654: Core package with golden tests

---

## M2 — Panchang & Festivals

**Exit Criteria:** Five limbs, lunar months and festival rules tested against official data.

### Planned Features

- Tithi, Nakshatra, Yoga, Karana, Vara (five limbs)
- Lunar months (amanta/purnimanta)
- Festival rules as data
- Official holiday lists
- Saait dates (auspicious days)

---

## M3 — Product

**Exit Criteria:** API and web app live, tested with real users.

### Planned Features

- REST API (api.nmiti.dev)
- Web app (Today, Month, Convert, Festivals)
- Offline-first (PWA)
- Nepali language support
- Real user testing

---

## M4 — Jyotish

**Exit Criteria:** Lagna and graha calculations verified; interpretation labelled.

### Planned Features

- Janma Kundali (birth chart)
- Lagna (ascendant) calculation
- Graha (planet) positions
- Dasha systems
- Interpretation clearly labeled

---

## Expansion Roadmap (Post-M4)

1. Official saait dates and public holidays
2. Janma tithi and shraddha reminders
3. Widgets, calendar subscription, change alerts
4. Nepal Sambat and community calendars
5. Kundali and advanced Jyotish

---

*From Linear Project P-HYA-29*

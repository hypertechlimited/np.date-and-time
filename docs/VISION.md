# nMiti 2.0 — Vision

## The North Star

> A Nepali calendar and panchang that **matches the official almanac** and **shows how each answer was reached**.

Jyotish (Vedic astrology) follows once the calendar is proven.

---

## Why This Exists

Nepal has dozens of calendar apps and websites, but none provide:

1. **Verifiable accuracy** — proof that calculations match the official almanac
2. **Transparent provenance** — every value shows its rule, source, and confidence
3. **Official-first approach** — Nepal's calendar authority (Panchanga Nirnayak Samiti) is the source of truth

### The Gap

| Existing Solutions | Limitation |
|-------------------|------------|
| Hamro Patro, etc. | Black-box, no source attribution |
| Generic BS libraries | May not match Nepal's official calendar |
| Astronomical engines | Compute differently from official almanac |

### Our Differentiator

**Proof-carrying calculations.** Every date, tithi, and festival shows:
- **Status:** official / computed / projected
- **Profile:** Surya-Nepal / Modern-Drik
- **Rule:** The exact calculation rule used
- **Source:** Citation to official document
- **Confidence:** 0.0 – 1.0

---

## Guiding Principles

### 1. Verification Before Features

No production code until M0 Proof is complete:
- Official almanac PDFs read directly (not third-party OCR)
- Golden test dataset built from primary sources
- Blind test published
- Domain reviewer signed off

### 2. Official First, Computed Second

When official and computed values differ:
- Official value is stored and displayed first
- Computed value is kept for reference
- Difference is documented, not hidden

### 3. Data, Not Code

Festival rules, holiday lists, and calendar data are **data files**, not hardcoded logic. Update data without redeploying code.

### 4. Profile Transparency

Surya-Nepal (traditional) and Modern-Drik (astronomical) profiles are **never mixed silently**. Every value declares its profile.

---

## Future Vision (M4+)

After the calendar is proven:

1. **Jyotish Engine** — Kundali, lagna, graha positions
2. **Interpretation Layer** — labeled as interpretation, not fact
3. **API Platform** — REST API for developers
4. **MCP Server** — AI agent integration
5. **Multi-language** — English, Nepali (Devanagari)

---

## Success Metrics

| Metric | Target |
|--------|--------|
| BS ↔ AD accuracy vs official | 100% |
| Tithi end-time precision | ±1 minute |
| Values with source attribution | 100% |
| Test coverage | >95% |
| Official PDF sources read directly | All |

---

*From Linear Project P-HYA-29*

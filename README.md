# nMiti Core

> **"Miti" (میتी) means "date" in Nepali.** Nepal-accurate Bikram Sambat calendar and panchang engine.

## Status

🚧 **M0 Proof phase** — Repository scaffold only. No production code yet.

## Vision

A verified Nepali calendar and panchang engine where **every answer shows its rule, source, and confidence**.

## Project

- **Linear:** [nMiti 2.0 — P-HYA-29](https://linear.app/hyamuji/project/nmiti-20-verified-nepali-calendar-panchang-and-jyotish-c4bdb196398c)
- **Milestone:** M0 Proof (target: 15 Feb 2027)

## Milestones

| Milestone | Exit Criteria | Status |
|-----------|---------------|--------|
| M0 Proof | PDFs read, rules cited, blind test published, licences clear | 🔄 In Progress |
| M1 Engine | BS conversion + tithi with golden tests in CI | ⏳ Pending |
| M2 Panchang | Five limbs, lunar months, festival rules | ⏳ Pending |
| M3 Product | API + web app live | ⏳ Pending |
| M4 Jyotish | Verified lagna and graha | ⏳ Pending |

## Design Principles

1. **Computed vs. Official separated** — store both, show official first
2. **Every value carries metadata** — status, profile, rule, source
3. **Festival rules are data, not code** — update without redeploy
4. **Never mix profiles silently** — Surya-Nepal vs. Modern always labeled
5. **Verification before features** — M0 Proof before production code

## Tech Stack

- **Language:** TypeScript (ES2022)
- **Build:** Vite
- **Testing:** Vitest
- **Deployment:** GitHub Pages (static)

## Development

```bash
npm install
npm run dev      # Start dev server
npm run build    # Build for production
npm run test     # Run tests
npm run typecheck # Type check
```

## License

MIT — See [LICENSE](LICENSE) for details.

> [!WARNING]
> Legal review pending (HYA-652, HYA-662). Do not publish almanac-derived data until cleared.

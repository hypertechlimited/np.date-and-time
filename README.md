# nMiti — Offline Bikram Sambat Calendar, Panchang & Kundali

An offline-first Bikram Sambat (BS) calendar, Panchang, Global Saait world map, and Nepali Cina / Kundali engine with zero third-party runtime dependencies.

## Features

- **Bikram Sambat ↔ Gregorian conversion** across BS 1901–2199 with explicit rule, profile, and source provenance.
- **Five-limb Panchang** (Vara, Tithi, Nakshatra, Yoga, Karana) with Nepal Sambat, elevation-aware sunrise/polar guards, and isolated astronomical profiles (`Surya-Nepal`, `Ketaki-Nepal`, `Modern-Drik` on unified TT/ΔT).
- **Global Saait & offline world map** covering all 77 Nepal districts and 210+ global cities, interactive eclipse contact-phase path scrubber (`C1–Max–C4` + SVG export), custom offline location pins, chime alerts, and timed `.ics`/`.csv` exports.
- **Custom Days & Festivals builder** letting users create BS annual, Dharmasindhu Lunar Tithi (Sunrise/Aparahna), AD annual, or one-time personal/community days integrated with Month, Today, Encrypted Backup, and `.ics`/`.csv` feeds.
- **Nepali Cina / Kundali workbench** with North/South chart views, Avakahada Chakra, Vimshottari Dasha, Ashtakavarga, Shadbala, Gun Milan, and daily/weekly/monthly transit forecasts.
- **100% air-gapped installable PWA** with zero external fonts, relative manifest/Service Worker scope, build-time SHA-256 cache busting, CSP header, network-first navigation caching, and passphrase-encrypted offline backups (PBKDF2-SHA256 + AES-GCM-256).

> **Accuracy status (`v0.9.0`):** Outputs are transparently tagged `computed` or `projected` (for BS 2084+). Primary-source verification against NPNS 2082–2083 PDFs (`HYA-649`) and Jyotishi review (`HYA-664`) remain open before `v1.0`.

## Development

```bash
npm install             # Install dev dependencies
npm run dev             # Start local dev server on port 3000
npm run typecheck       # TypeScript strict check
npm run lint            # ESLint check
npm run test            # Run full Vitest suite (core, golden, Saait, Cina, PWA, adversarial)
npm run verify:ephemeris # Inspect cross-profile solar/lunar/ayanamsa residuals
npm run build           # Build production bundle to dist/ (hashes dist/sw.js cache version)
npm run check           # Run typecheck, lint, test, and build together
```

## Documentation

- [VISION.md](docs/VISION.md) — Project vision and goals
- [ROADMAP.md](docs/ROADMAP.md) — Planned milestones
- [DESIGN.md](docs/DESIGN.md) — Architecture and design principles
- [SPEC.md](docs/SPEC.md) — Calendar algorithm specification

## License

MIT — See [LICENSE](LICENSE).

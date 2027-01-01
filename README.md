# nMiti — Offline Bikram Sambat Calendar, Panchang & Kundali

An offline-first Bikram Sambat (BS) calendar, Panchang, Global Saait world map, and Nepali Cina / Kundali engine with zero third-party runtime dependencies.

## Features

- **Bikram Sambat ↔ Gregorian conversion** across BS 1901–2199 with explicit rule, profile, and source provenance.
- **Five-limb Panchang** (Vara, Tithi, Nakshatra, Yoga, Karana) with Nepal Sambat and isolated astronomical profiles (`Surya-Nepal`, `Ketaki-Nepal`, `Modern-Drik`).
- **Global Saait & offline world map** covering all 77 Nepal districts and 210+ global cities, custom offline location pins, chime alerts, and timed `.ics` exports.
- **Nepali Cina / Kundali workbench** with North/South chart views, Avakahada Chakra, Vimshottari Dasha, Ashtakavarga, Shadbala, Gun Milan, and daily/weekly/monthly transit forecasts.
- **Installable PWA** with Web App Manifest, maskable icons, iOS/Android/desktop install guidance, network-first navigation caching, and passphrase-encrypted offline backups (PBKDF2-SHA256 + AES-GCM-256).

## Development

```bash
npm install          # Install dev dependencies
npm run dev          # Start local dev server on port 3000
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint check
npm run test         # Run full Vitest suite (core, golden, Saait, Cina, PWA, hardening)
npm run build        # Build production bundle to dist/
npm run check        # Run typecheck, lint, test, and build together
```

## Documentation

- [VISION.md](docs/VISION.md) — Project vision and goals
- [ROADMAP.md](docs/ROADMAP.md) — Planned milestones
- [DESIGN.md](docs/DESIGN.md) — Architecture and design principles
- [SPEC.md](docs/SPEC.md) — Calendar algorithm specification

## License

MIT — See [LICENSE](LICENSE).

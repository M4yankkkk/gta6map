# Vice City CTF — Interactive Campaign Atlas (Frontend MVP)

A MapLibre GL JS + PMTiles interactive campaign atlas for **Vice City CTF (Operation Sundown)** featuring six sequential chapters, region-based fog of war, mission markers, a searchable mission directory, and dedicated mission flag-submission pages.

> **Current Mode:** Simulated Demo Competition (`MockCompetitionAdapter`). No production backend, CTFd authentication, or real flags are included.

## Features Implemented

- **Local PMTiles Basemap (`public/maps/atlas-v1/`):**
  - Renders `tiles/day.pmtiles` (raster JPEG pyramid `z8–z17`, 256×256 tiles) via `pmtiles://` protocol with HTTP byte-range reads.
  - Supports **Night** (tactical dark-ops filter) and **Day** styles (`styles/night.json`, `styles/day.json`), restoring all custom layers, fog masks, and selection state on switch.
  - Zero third-party runtime tile or font CDNs: local SDF glyphs (`Lato` SIL OFL 1.1) and local 1x/2x tactical sprites (`sprites/atlas*.png`).
- **Six Sequential Chapters & Precomputed Fog of War:**
  - `I` Small Beginnings (`Lento Bay`, `0 RP`)
  - `II` Breaking In (`Coral Keys`, `300 RP`)
  - `III` Dirty Business (`Garrison Port`, `750 RP`)
  - `IV` Off the Grid (`Cypress Marsh & Hinterland`, `1,500 RP`)
  - `V` Vice & Power (`Neon Coast`, `2,300 RP`)
  - `VI` One Last Score (`Crown Point & Vice Core`, `3,200 RP`)
  - Seamless non-overlapping territory polygons (`geojson/territories.geojson`) and precomputed locked-world fog masks (`geojson/fog-masks.json`) validated with Turf.js.
- **29 Mock Missions & Dedicated Mission Route (`/missions/:missionId`):**
  - Covers all 7 categories (`web`, `crypto`, `forensics`, `rev`, `pwn`, `osint`, `misc`).
  - Clicking a marker opens a compact Mission Preview (floating card on desktop, bottom sheet on mobile) with **View Mission** navigation.
  - Submitting `DEMO{solve}` or `DEMO{<missionId>}` awards RP once, blocks duplicate/concurrent awards, unlocks eligible chapters sequentially, and persists progress in `localStorage` (`vice-city-ctf.demo-progress.v1`).
  - Direct URLs to future-chapter missions show a generic unavailable state without leaking locked details.
- **Accessibility & Fallbacks:**
  - Full keyboard-accessible Mission Directory (`Missions` button), `Escape` handling, `aria-live` status announcements, `prefers-reduced-motion` support, and a no-WebGL fallback.
  - Dev-only tools (`DevToolsPanel`) are shown only when `import.meta.env.DEV` or `VITE_DEMO_TOOLS=true`, and omitted from standard production builds.

## Local Setup

```sh
npm install
npm run atlas:validate   # Validate PMTiles header, fog masks, and 29 mission coordinates
npm run dev              # Start Vite dev server at http://localhost:5173
```

### Demo Flag

In simulated demo mode, submit **`DEMO{solve}`** (or `DEMO{<missionId>}`, e.g. `DEMO{ch1-01}`) on any unlocked mission page.

## Verification Commands

```sh
npm test                 # Run Vitest unit & adapter tests
npm run build            # Type-check (tsc -b) and build production bundle
npm run preview          # Serve production dist/ locally
npm run test:e2e         # Run Playwright end-to-end tests
```

## Production Hosting & HTTP Byte-Range Notes

Ensure your static server (e.g., Nginx) serves `.pmtiles` with `Accept-Ranges: bytes` and returns `206 Partial Content`:

```sh
curl -I http://localhost:4173/maps/atlas-v1/tiles/day.pmtiles
curl -i -H 'Range: bytes=0-127' http://localhost:4173/maps/atlas-v1/tiles/day.pmtiles
```

## Future CTFd Integration Boundary

`src/lib/competition/ctfdAdapter.ts` defines the `CompetitionAdapter` contract for swapping out `MockCompetitionAdapter` once the CTFd plugin/theme is ready:
- Same-origin participant session + `CSRF-Token` header.
- Server-side chapter eligibility enforcement on listing, mission detail, and submissions.
- Authoritative progress snapshots for dynamic scoring.


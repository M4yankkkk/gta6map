# Vice City CTF — Map Frontend Implementation Specification

**Phase:** Frontend MVP with a simulated competition  
**Audience:** Developers / coding agents implementing the application  
**Status:** Implementation brief, not a completed application  
**Goal:** A polished, game-inspired interactive mission atlas with six sequential chapters, region-based fog of war, and a dedicated mission experience. CTFd integration follows once the frontend and map work.

---

## 1. Product vision

Build a CTF whose primary interface is an interactive world map rather than a grid of challenge cards. Participants are members of a crew progressing through six chapters of an original, GTA-inspired coastal-city campaign.

The central gameplay loop is:

```
Open atlas → Explore unlocked territory → Select mission
  → Read short briefing → Open full mission page
  → Submit flag → Earn points (RP)
  → Meet chapter threshold → Reveal new territory
  → Repeat until the final chapter
```

The map must feel like a real explorable, detailed world. It must not be a decorative background image with buttons positioned over it.

The frontend should be independently usable and demoable before CTFd exists. Use deterministic mock data and a mock competition adapter for now. Do not build a separate production authentication system, scoring engine, or admin API.

### Non-negotiable decisions

- Six chapters, unlocked sequentially through minimum cumulative points.
- Each task is called a **Mission**; each level is a **Chapter**.
- Only Chapter I's territory is initially visible; all other playable land is obscured.
- The only interactive points of interest on the atlas are CTF mission markers.
- Clicking a marker shows a concise briefing, not the complete challenge.
- A View Mission action opens a dedicated mission page.
- Completing a mission updates progress and may unlock a chapter.
- Previously unlocked regions and unfinished missions remain accessible.
- Keep map coordinates, basemap assets, mission data, and progression logic independent.
- Original identity, artwork, story, and UI; use reference sites for functionality and fidelity, not as templates to copy.

### Scope

| Build now | Defer until backend phase |
| --- | --- |
| Detailed map and tile loading | Real competition login, teams, sessions |
| Six territories and chapter masks | Live CTFd adapter and server-side authorization |
| Mission markers and preview cards | Real flag validation and scoring |
| Dedicated mission route | Admin editor with persistent database |
| Mock solve and unlock workflow | Production leaderboard and notifications |
| Local demo persistence and reset | Distributed competition infrastructure |
| Responsive layout and accessibility | Advanced analytics and live events |
| Dev-only coordinate placement utility | Per-team challenge container provisioning |

Do not implement 3D terrain, driving, GPS routing, all game collectibles, chat, a separate login, or unrelated landing pages.

## 2. Reference maps and asset acquisition

### 2.1 References

Study these to understand the desired functionality and visual detail:

- [Jean Ropke GTAVIMap](https://jeanropke.github.io/GTAVIMap/) — panning, zooming, labels, marker handling, tiled map architecture.
- [MapGenie Leonida](https://mapgenie.io/grand-theft-auto-6/maps/leonida) — marker filtering, searchable locations, map interaction.
- [GTA6Map.io](https://gta6map.io/) — legibility at different zoom levels, marker density, exploration.
- [IGN Leonida](https://www.ign.com/maps/gta-6/leonida) — information cards and location details.

The map's detail should come from its data, not from adding thousands of game collectibles. Do not reproduce their exact interfaces, scrape their tiles, hotlink proprietary assets, or reverse-engineer private endpoints.

### 2.2 Source candidates and rights gate

A renderer is not a map dataset. MapLibre cannot generate streets or buildings missing from the source.

The following repositories are worth investigating for architecture, available data formats and independently reusable assets:

| Candidate | Why investigate | Important limitation |
| --- | --- | --- |
| [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) | Documents raster tile pyramids, MapLibre styles, PMTiles releases, GeoJSON, coordinate conversion and mobile exports | Its open-data license does not grant rights to Rockstar-owned game map art or screenshots |
| [OpenGTAMap](https://opengtamap.org/) / [database](https://github.com/mKenfenheuer/opengtamap-db) | Editable geographic data, road and building geometry, export pipeline | Check licenses, provenance, completeness and accuracy; substantial geometry may be unverified |
| [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) | Documents PMTiles versioning and collected data | Author permission is required for reuse of original site code; game owners' rights remain applicable |

**Before downloading or incorporating a map asset intended for the application:**
1. Identify the actual creator and license of each item, not just the repository license.
2. Confirm that the project/team has permission to use the particular artwork, geometry and tiles.
3. Record source, version, author, license, required attribution and changes.
4. Do not treat availability, attribution, non-commercial use or a fan-project disclaimer as permission to redistribute protected game assets.
5. Use only approved assets. If permission is unavailable, build an original fictional coastal-region atlas with independently designed streets, islands, city blocks, districts and port infrastructure. Do not trace or recreate an existing game's specific map.

This is a design inspired by the genre and map interaction quality, not an exact reproduction of a game. The region names used in the discussion (Key Lento, Leonida Keys, Port Gellhorn, Grassrivers, Ambrosia, Vice City) are reference shorthand for chapter themes. The default implementable original region names are listed in Section 5. If the event team later supplies authorized maps and naming rights, swap the dataset and display names through configuration.

### 2.3 Map asset manifest

Create a versioned manifest before implementing the map UI:

```ts
interface AtlasManifest {
  id: string;
  version: string;
  attribution: string;
  projection: "web-mercator";
  bounds: [[number, number], [number, number]];
  initialCenter: [number, number]; // longitude-like, latitude-like
  minZoom: number;
  maxZoom: number;
  nativeMaxZoom: number;
  styles: { night: string; day?: string };
  districts: string;
  territories: string;
}
```

For a fictional atlas, assign a synthetic longitude/latitude coordinate space solely for MapLibre rendering, and document its transform from source world units. These coordinates are not real-world geographic locations. Use the source's documented transform if integrating a permitted dataset; do not invent bounds or mix pixel coordinates with longitude/latitude arrays.

### 2.4 Asset preparation pipeline

**Preferred:** self-host an approved PMTiles tile archive and its matching MapLibre style. PMTiles is a single archive containing tiled imagery or vector data, with browser-side range reads.

Inspect the source manifest and archive metadata first:

- Raster or vector archive?
- Tile size and XYZ/TMS convention?
- Bounds, center, maximum native zoom and projection?
- Does the style refer to external sprites, glyphs, images or tiles?
- Does the map show enough street/building detail at mission-level zoom?
- Can territory polygons and mission coordinates be aligned correctly?
- Is there a compatible original night/day variant?

For a raster dataset, use a raster source, matching tile size and raster layers. For a vector dataset, use vector sources and the appropriate source-layer names, paint and layout properties. Do not assume the source type from a filename.

If the source supplies a compatible original tile pyramid rather than a PMTiles file, use the supplied XYZ tiles initially and convert/package them only if necessary.

**Original fallback pipeline (default without permission):**

1. Design a fictional, varied coastal world: one small island, an archipelago, industrial shoreline, wetlands, an inland settlement and a dense downtown.
2. Build independently authored vector layers for water, land, beaches, green space, buildings, local roads, arterials, bridges and region outlines. Procedural generation is acceptable if geography is coherent and curated; avoid simple random repeating grids.
3. Render/test the vector style in MapLibre using local GeoJSON for a prototype. For dense final geometry, generate tiled vector data (e.g. GeoJSON → Tippecanoe MBTiles → PMTiles) or design a high-resolution raster tile pyramid and package it.
4. Style roads/buildings progressively with zoom. Render original buildings, street trees and water detail. Provide distinct district character.
5. Validate the archive metadata, alignment, image sharpness and performance. A lightweight GeoJSON fallback is useful for testing but is not the final detail-quality target.
6. Export territory boundaries separately, with stable chapter identifiers.

Illustrative vector conversion commands (tool availability and layer names must be verified; not run as part of this specification):

```sh
tippecanoe -o atlas.mbtiles -Z0 -z14 --drop-densest-as-needed original-geography.geojson
pmtiles convert atlas.mbtiles atlas.pmtiles
pmtiles show atlas.pmtiles
```

Choose zoom levels based on actual synthetic coordinate extent and visual density; the above numbers are examples, not required values. For raster imagery, generate real native tiles at the target resolution; upscaling is not additional detail.

### 2.5 Map fidelity acceptance gate

Before adding elaborate UI, open the basemap in a standalone preview and inspect at three levels:

| View | Must be visible |
| --- | --- |
| Overview | Entire coastal region, islands, water, major roads, district names |
| District | Street network, neighbourhood blocks, bridges, vegetation, landmarks |
| Mission-level close-up | Distinct building footprints, smaller streets, clear precise marker placement |

Do not claim parity with the reference websites until a real approved dataset is rendered and compared at useful zooms. The maximum native zoom must be sufficient for the chosen detail target; limit excessive overzoom. A low-resolution map, blurred screenshot, or generic gradient with fake road lines is not an acceptable final deliverable.

If the rights or quality gate fails, continue building the UI on the original fallback and explicitly document the asset limitation instead of silently using unapproved imagery.

## 3. Technology and architecture

### Recommended frontend stack

- React + Vite + TypeScript (strict mode).
- MapLibre GL JS for GPU-rendered map layers.
- PMTiles JS protocol plugin for packaged tile archives.
- Tailwind CSS for layout and original visual system.
- React Router for atlas and mission routes.
- Zustand for UI state (selected mission, map theme, filters, saved camera).
- TanStack Query for competition data and mutation lifecycle.
- Motion for restrained chapter reveal and panel transitions.
- Lucide or original licensed icons.
- Zod (optional) for validating config and data payloads.
- Vitest and React Testing Library for logic and components; Playwright for user flows.

Vite is preferred here because the atlas runs mostly in the browser and can later mount in a CTFd custom theme. If the existing event repository already uses Next.js, retain that framework and use a client-only map component; do not migrate purely for this spec.

### Separation of responsibilities

```
React application
  ├─ App shell / routes
  ├─ Atlas engine
  │   ├─ MapLibre camera + base layers
  │   ├─ Chapter visibility masks
  │   └─ Mission symbol layers
  ├─ Mission UI (preview + dedicated page)
  ├─ Chapter system (view-model + reveal transitions)
  └─ Competition adapter
       ├─ Mock adapter (NOW)
       └─ CTFd adapter (LATER)
```

MapLibre state and long-lived map instance should not be rebuilt on every React state update. Update GeoJSON data, filters and feature state imperatively. Keep interaction state separate from authoritative server data.

Install example:

```sh
npm create vite@latest vice-city-ctf -- --template react-ts
cd vice-city-ctf
npm install maplibre-gl pmtiles react-router-dom zustand @tanstack/react-query motion lucide-react zod
npm install -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom @playwright/test
```

Configure Tailwind using the version installed. Pin dependency versions in the lockfile; verify APIs against installed packages.

## 4. Map engine implementation

### 4.1 Hosting and startup

Store approved local assets under a versioned path, not directly in the React bundle:

```
public/maps/atlas-v1/
  manifest.json
  styles/night.json
  styles/day.json                 # optional
  tiles/base.pmtiles              # or separate approved day/night archives
  geojson/districts.geojson
  geojson/territories.geojson
  sprites/
  glyphs/
  ATTRIBUTION.md
```

Use versioned URLs and same-origin hosting. For large archives, serve them as static files with HTTP byte-range support (e.g. Nginx). PMTiles must not require the full archive to download before the map is visible. Check range responses against both dev and production servers:

```sh
curl -I http://localhost:8080/maps/atlas-v1/tiles/base.pmtiles
curl -i -H 'Range: bytes=0-127' http://localhost:8080/maps/atlas-v1/tiles/base.pmtiles
```

Expect a valid 206 response and correct Content-Range for the latter. If cross-origin hosting is ever required, configure CORS and expose headers as documented by Protomaps. Do not depend on a third-party tile CDN at event time. Ensure fonts, glyphs and sprites are also available locally and licensed.

Initialize PMTiles once per application lifecycle and resolve absolute archive URLs before registering style sources:

```ts
import maplibregl from "maplibre-gl";
import { Protocol } from "pmtiles";
import "maplibre-gl/dist/maplibre-gl.css";

const protocol = new Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);
```

A vector source example for a compatible archive (raster assets require a raster source):

```ts
const archive = new URL("/maps/atlas-v1/tiles/base.pmtiles", location.origin);
const source = { type: "vector" as const, url: "pmtiles://" + archive.href };
```

Use the style's authoritative source-layer names. Ensure addProtocol cleanup is coordinated with the application lifetime and all map instances. Handle React Strict Mode and hot reload safely.

### 4.2 Camera and map controls

- Restrict camera to the synthetic world bounds with maxBounds and disable repeated world copies.
- On a fresh run, frame only the Chapter I region with fitBounds.
- Keep a dark ocean/background around the map where appropriate.
- Provide accessible zoom +/- buttons, recenter to current chapter, reset bearing if rotation exists, fullscreen where supported.
- Default to top-down, north-up. Disable pitch and rotation for the MVP so territory masking remains clear.
- Smooth scroll zoom and touch pinch; no intrusive animated camera movement.
- Preserve camera position, zoom, selected mission and theme when returning from a mission.
- Recalculate camera padding on viewport/panel resizing and call map.resize() as needed.
- Reduced-motion preference: use immediate camera jumps instead of flyTo and skip reveal animation.
- Provide clear retry and fallback mission list if tiles fail or WebGL is unavailable.

### 4.3 Rendering layer order

Bottom → top:

1. Basemap water, land, terrain and tile imagery.
2. Buildings, road layers, basemap labels.
3. Optional original district outlines.
4. Fog-of-war overlay covering all locked territory, including labels.
5. Unlocked district labels and selected territory outline.
6. Mission clusters at low zoom if necessary.
7. Individual available and solved mission symbols.
8. Selected marker halo/outline.
9. HTML overlay: mission preview, chapter HUD and controls.

Never put future mission icons above a fog mask. Do not load or display their features at all in production.

### 4.4 Coordinates

Store mission positions as explicit render coordinates and a map version:

```ts
interface MapPosition {
  atlasVersion: string;
  coordinates: [number, number]; // [lng-like, lat-like]
}
```

Use stable mission IDs and territory IDs in GeoJSON feature properties. Validate that every position lies inside its chapter territory (or an explicitly designated shared area) and inside manifest bounds. Use representative landmark control points to verify the transform. When switching map versions, migrate positions using a documented conversion rather than blindly reusing them.

## 5. Chapter structure and progression

Each chapter unlocks one or more additional regions. Keep old regions playable. Names, regions and thresholds are configuration, not hard-coded rendering branches.

The proposed story arc below is original; none of these chapter titles are official GTA VI chapter titles.

| Chapter | Title | Original region (reference intent) | Example entry RP | Difficulty / narrative |
| --- | --- | --- | ---: | --- |
| I | Small Beginnings | Lento Bay (small starting island / Key Lento concept) | 0 | Establish the crew, learn mission mechanics |
| II | Breaking In | Coral Keys (archipelago) | 300 | Expand connections, easy–medium missions |
| III | Dirty Business | Garrison Port (industrial port) | 750 | Investigations and interconnected missions |
| IV | Off the Grid | Cypress Marsh & Hinterland | 1,500 | Harder missions in remote territory |
| V | Vice & Power | Neon Coast (downtown metropolis) | 2,300 | High-value, complex missions |
| VI | One Last Score | Entire atlas, final downtown district and remaining areas | 3,200 | Endgame missions and optional final operation |

Thresholds are illustrative cumulative points ONLY. Organizers must replace them with the final point distribution before launch. Every chapter must contain enough accessible points to reach the next threshold without requiring every mission; create an alternate route if someone skips a difficult category. Keep difficulty flexible.

### Example demo mission budget

Use fixture data with static mock scoring so all six chapters are demonstrable:

| Chapter | Example mission RP values | Total new RP |
| --- | --- | ---: |
| I | 100, 100, 150, 150 | 500 |
| II | 100, 150, 150, 200, 200 | 800 |
| III | 150, 200, 250, 300, 300 | 1,200 |
| IV | 200, 250, 300, 350, 400 | 1,500 |
| V | 200, 300, 350, 400, 500 | 1,750 |
| VI | 300, 400, 500, 600, 800 | 2,600 |

Fixture missions should have original titles, fictional briefs, unique coordinates and varied categories. This yields 29 missions. Balance actual thresholds against CTFd scoring, including dynamic scoring or hint deductions if the event uses either.

### Fog-of-war design

- Chapter I: Lento Bay (the small isolated starting area) is fully visible. All other playable areas are covered by near-black fog, with no future mission markers or labels. Keep the dark ocean legible if desired.
- Chapter II: reveal adjacent archipelago, including the connectors needed to make the geography feel contiguous.
- Chapter III: reveal industrial harbour.
- Chapter IV: reveal wetlands and inland regions.
- Chapter V: reveal metropolitan area.
- Chapter VI: remove all remaining locked-world fog and reveal endgame markers.
- Keep earlier areas visible forever within that competition session.

Generate a locked-cover polygon from the playable-world boundary minus the **union of unlocked territory polygons**. Include holes correctly and use reliable polygon operations (precompute masks for six known chapter stages, or use a proven geometry library). Check MultiPolygons, island holes, shared edges and boundary seams. Validate that the union of six territories covers all intended playable land.

Draw the locked coverage with a MapLibre fill layer above base-map labels. Use opacity close to 1 and a distinctive subtle edge; do not leave underlying future street labels readable. A fog polygon is a visual effect only, not an authorization mechanism.

Animate between chapter states using a brief opacity transition, replacing the old mask with the new mask without exposing other locked regions. On low-end devices, just update the mask.

### Progression rules

- Source of truth during demo: mock adapter state.
- Source of truth during production: CTFd-backed server eligibility.
- Chapter 1 is always available after the competition opens.
- A next chapter unlocks if the current chapter is reached and cumulative earned RP meets its configured threshold.
- Unlock sequentially; if a single award meets multiple thresholds, handle all eligible chapters in order and show a consolidated reveal or short sequential prompts.
- Do not relock previously unlocked territory after an ordinary refresh. If organizer-approved score corrections may reduce RP, define the server policy explicitly (recommended: persist highest unlocked chapter).
- Duplicate solves never award RP twice.
- Previously unlocked missions can still earn RP toward later chapters.
- Chapter VI completion is separate from merely unlocking Chapter VI; organizers define whether a final mission or final target is required.

### Unlock sequence

1. Receive a correct submission result.
2. Refresh the authoritative progress snapshot.
3. Identify newly unlocked chapter(s).
4. Show completion feedback and a brief chapter title reveal.
5. Remove fog from the newly available territory only.
6. Load its public mission list.
7. Fly to the new region or offer "Explore Chapter" if the player is still on the mission page.
8. Restore normal input, update HUD and allow previous missions.

Refreshes should not replay an old chapter reveal repeatedly. Persist acknowledgment per demo session, or per crew when backed by server state. If an unlock occurs while a player is on the detailed page, do not unexpectedly navigate away.

## 6. UI/UX and visual direction

An original coastal-neon mission interface: dark ocean/navy, warm highlights, clean typography, restrained pink/coral accents, map-centric design. Use original wordmark and graphics; avoid copying Rockstar logos, exact game menus or another site's proprietary UI.

### Desktop layout

```
┌───────────────────────────────────────────────────────────────────┐
│ EVENT IDENTITY     CHAPTER / RP PROGRESS       Crew   Mission List │
├───────────────────────────────────────────────────────────────────┤
│                                                                   │
│       Locked territory                           Zoom + / -       │
│       (near-black)                               Recenter         │
│                                                                   │
│                    UNLOCKED REGION                                │
│              marker       marker          ┌──────────────────┐    │
│                                           │ Mission preview  │    │
│                 selected marker           │ Title, RP, brief │    │
│                                           │ View Mission     │    │
│                                           └──────────────────┘    │
│          Map attribution                                         │
└───────────────────────────────────────────────────────────────────┘
```

Do not default to a giant MapGenie-style sidebar: this is a game campaign, not a collectible encyclopedia. The map should occupy almost the full viewport.

Top HUD:
- Event name.
- Current highest unlocked chapter, title and cumulative RP.
- Progress toward the next threshold with numerical remaining RP.
- Compact chapter indicator I–VI, with solved/available/locked distinctions.
- Mission list button for accessibility and fallback.
- Crew placeholder/name for mock mode; no fake real leaderboard.

Map controls:
- Zoom in/out, focus current chapter, optional fullscreen.
- Optional contrast/theme switch only if both basemap variants exist.
- Attribution always visible following the asset licenses.

Mobile:
- Full-screen map with compact HUD.
- Bottom sheet for preview and list, with dismiss control.
- Separate mission page with a clear Back to Map action.
- Touch targets approximately 44px; handle safe-area insets.
- Prevent overlays from blocking pinch gestures or essential controls.

### Mission markers

Show only available and solved missions within unlocked territory. Not every marker needs a label at low zoom.

| Category | Original icon concept |
| --- | --- |
| Web | Browser/globe |
| Cryptography | Key/lock |
| Forensics | Search/evidence |
| Reverse engineering | Circuit/brackets |
| Pwn | Terminal |
| OSINT | Radar/eye |
| Misc | Puzzle |

States:
- Available: bright category icon.
- Selected: halo, higher z-order, visible label.
- Solved: subdued category icon plus checkmark.
- Future chapter: no marker at all.
- Optional attempted indicator: only if actual data exists; not required now.

Color must not be the only differentiator. Use shape/icon and accessible text. Use MapLibre symbol layers backed by GeoJSON, not dozens of continuously rerendering DOM markers. For low zoom overlap, enable clustering or collision handling. Clicking a cluster zooms in; clicking an individual marker opens its preview. With ~29 missions, avoid clustering that hides the whole starter island.

### Mission preview

On click:
1. Set selected mission.
2. Focus camera at a useful zoom, keeping marker clear of preview.
3. Open compact anchored/floating card on desktop, sheet on mobile.
4. Show title, chapter, category, difficulty, RP value, one- or two-sentence original briefing and completion state.
5. Offer **View Mission** and close/deselect actions.

Hover on desktop can show title and RP; hover is not required to access any information. Escape closes preview and returns focus. Clicking outside on desktop may dismiss it, but should not interfere with map drag.

### Mission list / search

Secondary overlay with available missions, not the default UI. Offer category and solved-status filters and a simple title search. Never include future mission data. Selecting a result pans to its marker and opens the preview. Provide keyboard navigation and use this list as the no-WebGL fallback.

### Full mission page

Route: /missions/:missionId

- Back to Map (restores camera and selected marker).
- Mission title, chapter/category, RP, difficulty, solve state.
- Full original briefing and challenge description.
- Attachments and hints if fixtures provide them.
- Flag field, submit action, submitting/error/incorrect/correct feedback.
- Correct result refreshes progress, marks solved, disables duplicate award, and offers return/explore.
- Invalid or unauthorized ID presents a generic unavailable state; do not reveal future challenge details.
- Use accessible status messages (aria-live) and safe Markdown rendering for descriptions. Do not render arbitrary HTML from backend challenge text unless appropriately sanitized.

## 7. Data model and frontend contracts

```ts
type ChapterId = 1 | 2 | 3 | 4 | 5 | 6;
type Category = "web" | "crypto" | "forensics" | "rev" | "pwn" | "osint" | "misc";
type Difficulty = "easy" | "medium" | "hard" | "expert";

interface Chapter {
  id: ChapterId;
  title: string;
  introduction: string;
  minRP: number;
  territoryIds: string[];
  focusBounds: [[number, number], [number, number]];
}

interface MissionSummary {
  id: string;
  ctfdChallengeId?: number;
  chapterId: ChapterId;
  territoryId: string;
  title: string;
  category: Category;
  difficulty: Difficulty;
  points: number;
  briefing: string;
  position: MapPosition;
  solved: boolean;
}

interface MissionDetail extends MissionSummary {
  description: string;
  hints: Array<{ id: string; title: string; content?: string; cost?: number }>;
  attachments: Array<{ id: string; name: string; url: string }>;
  connectionInfo?: string;
}

interface Progress {
  crewId: string;
  totalRP: number;
  highestUnlockedChapter: ChapterId;
  solvedMissionIds: string[];
  campaignComplete: boolean;
}

type SubmitResult =
  | { status: "correct"; progress: Progress }
  | { status: "incorrect" | "already_solved" | "locked" | "rate_limited"; message: string };

interface CompetitionAdapter {
  getChapters(): Promise<Chapter[]>;
  getProgress(): Promise<Progress>;
  listAvailableMissions(): Promise<MissionSummary[]>;
  getMission(id: string): Promise<MissionDetail>;
  submitFlag(id: string, submission: string): Promise<SubmitResult>;
}
```

Chapter masks and labels are configuration associated with the atlas version. In production, the list endpoint returns only authorized missions. Map features need only mission ID, display title, icon, solve state and the coordinates; do not put full briefings or challenge attachments into the GeoJSON source.

### Mock adapter for current scope

- Load 6 chapter configs and 29 original mock missions; place each inside its assigned territory.
- Start with Chapter I, 0 RP and no solves.
- Implement deterministic demo completion. Use an explicitly documented test flag (e.g. DEMO{solve}) or dev-only simulation action; it is not a real security boundary.
- Validate chapter visibility even when navigating directly to a mission URL.
- Store demo progress in localStorage using a versioned key scoped to the demo crew.
- No real flags, credentials, auth tokens or secure competition data in fixtures.
- Add a Dev Tools panel visible only in development/demo mode: reset progress, simulate correct solve, set RP, choose chapter preview and copy current map coordinates.
- Recompute eligible chapters on simulated point changes; production never trusts those values.
- Handle latency, failures and duplicate submissions in the mock adapter.
- Explicitly indicate demo mode in the developer-facing README; keep temporary debug controls out of the normal experience and production build.

### CTFd integration boundary (later)

Use a same-origin CTFd instance, theme and optional lightweight Python map plugin. The plain React build can mount within the custom theme. If keeping a separate frontend server, reverse proxy the relevant paths and maintain the participant's legitimate CTFd session.

- CTFd manages users/teams, points, solves, flags, competition windows and visibility.
- Map metadata references CTFd challenge IDs and stores only positions, region and presentation configuration.
- Custom plugin/API enforces chapter eligibility for mission listing, detail and submissions. Verify that native challenge routes and attachment access cannot bypass chapter restrictions.
- Flag submissions occur under the participant/team session with correct CSRF handling; never use a shared admin token for participant actions.
- Fetch current points and solved IDs through participant-authorized APIs. Invalidate/sync map state after solve, team updates, or relevant competition events.
- Use CTFd's existing MariaDB/MySQL and Redis deployment architecture. If custom metadata must persist, use a plugin model or a versioned config initially; avoid an unnecessary separate database.
- Do not expose future challenge IDs, titles, coordinates, hint contents, flags or attachment links just because fog masks them.
- Public basemap tiles may reveal geography to technically inclined players; fog is UX, not secrecy. Challenge authorization must be server-side.
- Dynamic scoring/hints may change totals: use official server snapshot instead of awarding points in the UI.
- Pin the CTFd version during integration and verify its actual endpoints, challenge types and permissions. The interface above is an app-level abstraction, not a claim that CTFd exposes those exact methods.

## 8. Suggested repository structure

```
vice-city-ctf/
├── public/
│   └── maps/atlas-v1/
│       ├── manifest.json
│       ├── styles/
│       ├── tiles/
│       ├── geojson/
│       ├── sprites/
│       ├── glyphs/
│       └── ATTRIBUTION.md
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── router.tsx
│   ├── pages/
│   │   ├── AtlasPage.tsx
│   │   ├── MissionPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── components/
│   │   ├── map/
│   │   │   ├── MapCanvas.tsx
│   │   │   ├── MapControls.tsx
│   │   │   ├── MissionLayers.ts
│   │   │   ├── TerritoryFog.ts
│   │   │   └── DistrictLayers.ts
│   │   ├── chapters/
│   │   │   ├── ChapterHUD.tsx
│   │   │   └── ChapterReveal.tsx
│   │   ├── missions/
│   │   │   ├── MissionPreview.tsx
│   │   │   ├── MissionList.tsx
│   │   │   └── FlagSubmission.tsx
│   │   └── shared/
│   ├── lib/
│   │   ├── map/                 # transforms, style loader, geometry validation
│   │   ├── progression/         # eligibility view model, transitions
│   │   └── competition/         # contract, mock adapter, future CTFd adapter
│   ├── data/
│   │   ├── chapters.json
│   │   ├── missions.mock.json
│   │   └── seedProgress.ts
│   ├── stores/uiStore.ts
│   ├── hooks/
│   ├── types/
│   └── styles/
├── scripts/                     # asset validation, mask generation
├── tests/
├── e2e/
├── LICENSES/
├── package.json
└── README.md
```

Use an asset download/preparation script only for approved sources. Make it reproducible with pinned source versions and checksums. Avoid committing large archives to a normal Git repository unless appropriate; document how to install approved artifacts locally. Do not add secret files.

## 9. Performance, reliability and accessibility

- Do not fetch the entire PMTiles archive into a Blob to initialize the map.
- Serve static versioned assets with immutable caching, range support and same-origin URLs.
- Fetch authorized mission summaries once per relevant progress update rather than every camera movement.
- Use layer filters/source updates and native MapLibre collision logic; no per-frame React rerenders tied to camera events.
- Throttle persisted camera updates and clean up map listeners on unmount.
- Add loading skeleton or understated status text, tile error retry, unavailable mission state and failed submission retry.
- Test keyboard use through the list, HUD and mission pages; map alone cannot be the only path.
- Follow reduced motion, visible focus and contrast needs.
- On desktop at 1366×768 and mobile at 390×844, no HUD/preview overlaps should block primary controls.
- Test WebGL on mid-range hardware; cap excessive graphics effects.
- Target perceived interactive first viewport within roughly 3 seconds on a representative campus connection and smooth interaction near 60 FPS on the team's test devices. These are targets, not measured performance guarantees.
- Profile real requests and rendering; record actual timings and bottlenecks.

## 10. Delivery milestones

### Milestone 0 — inspect and validate assets

- Review existing repo, framework and instructions.
- Identify approved map source or original fallback.
- Produce asset inventory, license manifest and measured native zoom.
- Render representative overview/district/close-up screenshots.

**Gate:** If the map fails the detail or rights gate, report that explicitly and proceed with original geometry only.

### Milestone 1 — standalone map foundation

- Setup app, PMTiles protocol and compatible style.
- Local tile hosting; verify range support.
- Correct bounds, camera, controls, mobile resizing and loading/error states.
- Add district outlines and original labels.
- Add ten temporary dummy markers to validate alignment, then replace with fixtures.

**Gate:** Basemap works independently of chapter/mission systems.

### Milestone 2 — six chapters and fog

- Define all six territory polygons and chapter configurations.
- Precompute/validate masks and display Chapter I only.
- Implement mock progress, sequential eligibility and reveal transitions.
- Add development-only reset and set-chapter testing tools.

**Gate:** Chapter stages 1–6 are visually distinct and no unlocked area is lost on progression.

### Milestone 3 — mission system

- Add mock missions and GeoJSON layers with category/solve indicators.
- Implement click/hover, preview, search/list and camera restore.
- Build full mission page and demo submission flow.
- Wire progress only through the adapter; duplicate solve safety.

**Gate:** A new user can play through all chapters from 0 RP with no backend.

### Milestone 4 — polish and quality checks

- Original typography/color styles and controlled reveal animation.
- Desktop and mobile, keyboard access, reduced motion, fallback list.
- Remove debug controls from normal build.
- Fix asset requests, geometry seams and navigation state.
- Document setup and future CTFd integration contract.

**Gate:** Production build succeeds, core end-to-end tests pass, and README documents exactly what is implemented versus mocked.

Suggested order: map quality first, progression second, mission flow third, visual polish fourth. A rough frontend estimate is 8–14 development days for a small experienced team *after* a suitable approved dataset exists; original map authoring or rights clearance may take substantially longer. Do not promise a date before the map POC.

## 11. Test matrix and acceptance checklist

### Map and territories
- [ ] Local basemap loads without third-party runtime assets.
- [ ] Archive range requests return valid partial bytes in deployed setup.
- [ ] Street and building detail passes the three-level visual review.
- [ ] Pan and zoom stay within world bounds; no repeated copy.
- [ ] Mission positions align with map and chapter territory.
- [ ] Chapter I reveals only starting island.
- [ ] Every chapter removes only its appropriate mask.
- [ ] Earlier regions remain visible and clickable.
- [ ] Chapter VI clears all remaining intended fog.
- [ ] Locked labels and markers do not appear over fog.
- [ ] Style change (if enabled) restores custom layers, icons, selected state and mask.

### Interactions
- [ ] Select marker → preview → View Mission → dedicated page works.
- [ ] Closing preview restores focus; no accidental opening during drag.
- [ ] Back to map restores camera and marker.
- [ ] Search/list shows only eligible missions.
- [ ] Available, selected and solved markers are distinguishable.
- [ ] Mobile preview and HUD do not obstruct navigation.
- [ ] Tile failure or unavailable WebGL permits use of the mission list.

### Progression
- [ ] Start at 0 RP and Chapter I.
- [ ] Incorrect submissions don't add points.
- [ ] Correct submissions award mock points once.
- [ ] Duplicate/concurrent submissions don't double-award.
- [ ] Test one point below, exactly at and above every threshold.
- [ ] Direct URL to future mission is unavailable in mock adapter.
- [ ] Multi-threshold unlock handled sequentially.
- [ ] Unlock reveal occurs only for new progress; reload does not replay it.
- [ ] Refresh keeps demo progress and available territories.
- [ ] Previously available unsolved missions remain playable.
- [ ] Chapter VI has a clear campaign completion state or explicit configured final objective.
- [ ] Dev reset returns to fresh Chapter I.

### Verification deliverables
- [ ] Source and dependency lockfile.
- [ ] Validated, licensed asset manifest (or documented original fallback).
- [ ] Working local setup instructions and demo flag.
- [ ] Screenshots of each chapter state and the mission page.
- [ ] Responsive screenshots and test results.
- [ ] CTFd adapter contract with mock/production behavior explicitly distinguished.
- [ ] No real secrets or flags in frontend source.
- [ ] No claim of map fidelity or backend readiness until tested.

## 12. Instructions for implementation agent

Use this document as the working product specification. First inspect the existing project, keep its established conventions, and implement the map foundation before building out the rest. Do not silently replace the atlas with a static low-resolution image, invent asset URLs, embed externally hosted interactive maps, or copy an existing site's interface.

Use only approved assets; if no suitable artwork is available, implement and label a visually original fictional atlas and make the basemap adapter replaceable. Do not block frontend work on CTFd. Use original demo mission content and an explicitly mock competition adapter.

Proceed in milestones, running the app and testing each step. Record known limitations (especially map detail, native zoom and asset permissions). Preserve six chapters, cumulative-point progression, chapter-based fog, mission-only markers, preview-to-detail navigation, and persistent demo progress as core requirements.

**Final frontend output:** a runnable responsive web app, not merely a static design mockup, with all six demo chapters playable and clear boundaries for later CTFd integration.

## 13. Technical references

These are implementation references, not a grant of permission to reuse third-party artwork.

- Open GTA 6 Map source/asset-format documentation: https://github.com/fbritoferreira/gta6
- OpenGTAMap: https://opengtamap.org/
- GTAVIMap usage terms and PMTiles notes: https://jeanropke.github.io/GTAVIMap/
- MapLibre GL JS: https://maplibre.org/maplibre-gl-js/docs/
- MapLibre style specification: https://maplibre.org/maplibre-style-spec/
- PMTiles MapLibre integration: https://docs.protomaps.com/pmtiles/maplibre
- PMTiles range requests and storage: https://docs.protomaps.com/pmtiles/cloud-storage
- PMTiles CLI: https://docs.protomaps.com/pmtiles/cli
- CTFd custom themes: https://docs.ctfd.io/docs/themes/overview/
- CTFd JavaScript integration: https://docs.ctfd.io/docs/themes/ctfd-js/
- CTFd plugins: https://docs.ctfd.io/docs/plugins/overview/
- CTFd deployment: https://docs.ctfd.io/docs/deployment/installation/

Source candidates and architecture were reviewed, but map archives have not been downloaded or visually benchmarked as part of this specification. This is a frontend development brief, not a completed asset audit or working application.

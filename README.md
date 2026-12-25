**English** | [Bahasa Indonesia](./README.id.md)

<p align="center">
  <img src="./docs/spora45-banner.jpg" alt="SPORA 45 — 1945–1950 Indonesian Independence Archive" width="100%" />
</p>

# SPORA 45 — Reusable 3D Artwork Archive & Curation Platform

*(Default Starter Collection: **Indonesian Independence Era Posters & Prints, 1945–1950**)*

An interactive 3D spatial artwork archive and `node:sqlite`-backed curation engine. Out of the box, it launches with the **SPORA 45** showcase—mapping 1945–1950 Indonesian Independence & National Revolution posters, wall slogans, periodicals, and historical broadsides across 10 thematic clusters using verified **Public Domain**, **CC0**, and **CC BY 4.0** archival sources—and can be fully rebranded, uploaded with custom artworks, or reset to a clean blank canvas for **any artwork, photography, printmaking, design, or sculptural collection**.

Created and curated by **Adnuri Mohamidi**, built with collaborative software engineering and archival interface design.

---

## Screenshots

| 3D Spatial Viewport (`Spheres` Mode) | Floating Photo-Mosaic (`Particles` Mode) |
| :---: | :---: |
| ![SPORA 45 3D spatial viewport in Spheres mode showing 10 interconnected clusters and 320 archival works](./docs/screenshots/spora45-desktop-viewport.jpg) | ![SPORA 45 3D spatial viewport in Particles mode displaying floating archival plates and filament links](./docs/screenshots/spora45-particles-mode.jpg) |

| Bilingual Catalog Index (320 Works) | About & Archival Colophon |
| :---: | :---: |
| ![SPORA 45 Catalog Index modal displaying searchable 1945–1950 archival works with era filters](./docs/screenshots/spora45-archive-index.jpg) | ![SPORA 45 About modal featuring the geometric brand emblem, metrics, and archival overview](./docs/screenshots/spora45-about-modal.jpg) |

---

## Key Features

- **Reusable for Any Artwork Domain:**
  - Customize the **Archive Brand Title**, bilingual EN/ID **Subtitles**, **Curator Name**, **Footer Attribution**, **About Editorial Copy**, custom **Year Span (`1000–2100`)**, **Initial Focus Year**, and custom **Timeline Milestones** directly from the Admin workspace.
  - Switch between a **Clean Blank Starter Archive** (`Start Blank Archive`) for new collections, custom **JSON Collection Export / Import**, asset-complete **Open Knowledge Format (OKF v0.3)** `.zip`/Markdown dossier bundles (`index.md`, `log.md`, `series/*.md`, `artworks/*.md`, `assets/index.md`, and bundled images in `assets/`), or **Restore 1945 Showcase** anytime.
- **Data-Driven 3D Spatial Viewport (Three.js / WebGL):**
  - Multi-part cluster nodes wrapped in a dynamically generated **18×18 texture atlas** (`createArtworkAtlas`) built live from your SQLite artworks—compositing uploaded images, external `https://` artwork URLs, and the 319 unique bundled Public Domain/CC0/CC-BY archival scans (`.webp`/`.avif`/`.jpg`/`.png`) with zero mockup tiles—and surrounded by orbiting fragments and curved transmission filaments.
  - **Dual Visualization Styles (`Spheres` | `Particles`):** Switch seamlessly in the bottom dock between solid specimen spheres and expansive **crisp floating photo-mosaic cards** with flowing filament particle streams and year-responsive swarm density, sharing a single uninterrupted WebGL scene.
  - Live topology updates automatically add, remove, or re-scale 3D clusters and refresh textures without reloading the page.
  - Real-time 3D spatial annotations comparing curatorial classification (`archive:`) against automated visual labeling (`machine:`).
  - Hardware-adaptive rendering with software-WebGL detection, studio `RoomEnvironment` reflections, and exponential damping camera glides.
- **Three Morphable Taxonomy Layouts:**
  - **Archive:** Organizes series by curatorial lineage and provenance.
  - **Machine:** Re-positions series by visual-embedding similarity to contrast human curation against computer-vision tagging.
  - **Timeline:** Arranges series chronologically across your configured year span.
- **Bilingual EN / ID Interface, Publication Calendar & Knowledge Graph:**
  - Instant header toggle switching UI labels, tooltips, timeline milestones, and curated descriptions between **English (`EN`)** and **Bahasa Indonesia (`ID`)**.
  - Interactive timeline slider, play/pause sweep, dynamic persistence bar chart in the cluster drawer, and dynamic era filter buckets in the Archive Index.
  - **Publication Calendar (`Calendar`):** Interactive Year × 12-Month matrix supporting fully optional `year` and `month` publishing metadata—browsing works by exact `Month + Year`, `Year-Only`, recurring `Month-Only`, or `Undated` classifications.
  - **Knowledge Graph (`Graph`):** Interactive force-settled pan/zoom graph connecting **Series Clusters**, **Artworks**, **Artists / Collectives**, **Origin Cities**, and **Publish Periods** with layer toggles, search jump, 1-hop neighborhood spotlighting, and direct navigation to `PlateLightbox`, 3D clusters, or the Calendar.
- **Direct Image Uploads, External URLs & Catalog Reference Cards:**
  - Upload **AVIF, WebP, PNG, JPEG, or GIF** artworks (up to 5 MB, verified by binary file signatures) directly in Admin (`data/uploads/`, served from `/uploads/*` with immutable caching), pick from or delete previously uploaded files, or paste any `https://` image URL; unillustrated catalog records render a clean typographic reference card without synthetic mockup graphics.
- **Full `node:sqlite` Backend & Complete Admin CRUD:**
  - Built-in Node.js `node:sqlite` (`data/spora98.sqlite`) storing `archive_settings`, `clusters`, `plates`, `admin_credentials`, and `admin_sessions`.
  - Authenticated **Admin** workspace with three tabs: **Artworks** (create/edit/delete with an interactive Month/Year Calendar picker + live **EDTF ISO 8601-2** token on optional `year`/`month` publish fields, standardized **Rights / License URI** presets (`PDM-1.0`, `CC0-1.0`, `CC-BY-4.0`, RightsStatements.org), optional **Origin Asset URL / Weblink** backlinks, and live upload preview), **Series** (create/edit/delete 3D clusters, scales, work counts, peak years, and filament links), and **Settings & Collection** (branding, timeline milestones with bilingual labels & context, JSON export/import, OKF v0.3 export/import, **Dublin Core + Schema.org JSON-LD / RDF-XML** export, blank starter, showcase restore).
- **Archival Metadata Standards (EDTF, Rights URIs, Dublin Core & Schema.org JSON-LD):**
  - Every cataloged work tracks an explicit machine-readable `rightsUri` (`dcterms:rights`), derives canonical **EDTF (`ISO 8601-2`)** dates from optional `year`/`month`/`dated` flags (e.g. `1945-08`, `1946~`, `XXXX-05`, `XXXX`), and exposes live **Schema.org `VisualArtwork` + `dcterms:*`** JSON-LD records alongside collection-wide **JSON-LD** and **OAI-DC RDF/XML** exports.

---

## Verified Archival Image Credits & Source Links

All **319 unique bundled archival scans** across the **320 starter plates** in `src/assets/images/` carry verified open licenses (**CC0 1.0**, **Public Domain Mark 1.0**, or **CC BY 4.0**), paired with direct canonical links to each holding institution.

Because the complete catalog table spans 320 entries, the full provenance notes, repository summaries, and source links are maintained in **[`ARCHIVAL_CREDITS.md`](./ARCHIVAL_CREDITS.md)**.

| Holding Institution / Repository | Plates | Licenses |
| :--- | ---: | :--- |
| [Nationaal Archief](./ARCHIVAL_CREDITS.md#nationaal-archief-74) | 74 (+ `NA-935-3394`) | CC0 1.0 |
| [Leiden University Libraries](./ARCHIVAL_CREDITS.md#leiden-university-libraries-91) | 91 | PDM 1.0 / CC BY 4.0 |
| [Rijksmuseum Amsterdam](./ARCHIVAL_CREDITS.md#rijksmuseum-amsterdam-63) | 63 | PDM 1.0 |
| [Imperial War Museum](./ARCHIVAL_CREDITS.md#imperial-war-museum-37--3-in-wikimedia-1945--40) | 37 (+ 3 in Wikimedia 1945) | PDM 1.0 |
| [Dutch Municipal & Academic Archives (PICRYL / Commons)](./ARCHIVAL_CREDITS.md#streekarchief-midden-holland-stadsarchief-deventer--dnpp-groningen-8) | 8 | PDM 1.0 |
| [Perpustakaan Nasional RI & Wikimedia Commons](./ARCHIVAL_CREDITS.md#perpustakaan-nasional-ri--wikimedia-commons-2) | 2 | PDM 1.0 |
| [Wikimedia Commons — "1945 Indonesia"](./ARCHIVAL_CREDITS.md#wikimedia-commons--1945-indonesia-30) | 30 | PDM 1.0 / CC0 / CC BY-SA 3.0 |
| [Delpher (KB) & Companion 1945–1950 Historical Press](./ARCHIVAL_CREDITS.md#delpher-koninklijke-bibliotheek--companion-19451950-historical-press-15) | 15 | PDM 1.0 / CC BY 4.0 |
| **Total Starter Catalog** | **320** (319 unique scans) | Open-licensed |

→ **View full plate-by-plate credits & canonical links:** [`ARCHIVAL_CREDITS.md`](./ARCHIVAL_CREDITS.md)

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Three.js, Lucide Icons
- **Backend:** Express 4, Node.js 22+ built-in `node:sqlite` (`DatabaseSync`), `tsx`
- **Media:** Uploaded `AVIF` / `WebP` / `PNG` / `JPEG` / `GIF` files (`/uploads/*`), 319 unique bundled archival scans (`WebP` / `AVIF` / `JPEG` / `PNG`), dynamic HTML5 Canvas 18×18 WebGL texture atlas, and catalog reference cards
- **Typography:** Barlow Condensed (display), Plus Jakarta Sans (body/UI), IBM Plex Mono (catalog metadata & tabular figures)

---

## Getting Started

### Prerequisites

- **Node.js 22.13+** (required for built-in `node:sqlite` and native TypeScript execution)
- **npm**

### Installation & Development

```bash
# Install dependencies
npm install

# Start the full-stack Express + Vite development server on port 3000
npm run dev
```

Open `http://localhost:3000` in your browser. On first launch, the server automatically creates and seeds `data/spora98.sqlite` with the **SPORA 45 (1945–1950)** starter showcase.

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Runs `tsx server.ts` (Express API + Vite dev middleware on port 3000) |
| `npm run build` | Builds the production frontend bundle into `dist/` |
| `npm start` | Runs `node server.ts` serving the API, `/uploads`, and production static assets |
| `npm run lint` | Runs strict TypeScript checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist/` |

---

## Environment Variables

Copy `.env.example` to `.env` if running locally with custom settings:

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (defaults to `3000`) |
| `NODE_ENV` | No | Set to `production` to serve built `dist/` static assets |
| `ADMIN_USERNAME` | No | Server-side admin username (defaults to `admin` when `ADMIN_PASSWORD` is set) |
| `ADMIN_PASSWORD` | No | Server-side admin password; always overrides any first-run claimed database credential |

### Admin Credential Setup

1. **First-Run Claim (Default when `ADMIN_PASSWORD` is unset):** Open **Admin** in the bottom control dock to create your administrator username and password once. The credential is salted and hashed via `crypto.scryptSync` and stored atomically in SQLite (`admin_credentials`), locking the setup endpoint once claimed.
2. **Environment Secret Mode (Recommended for production):** Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in your server environment / Secrets panel. Environment credentials always take precedence over any claimed database record.

### Curating Your Own Artwork Collection

1. Sign in via **Admin** in the bottom dock.
2. Open **Settings & Collection** to either **Start Blank Archive** (with your own collection title), **Export / Import JSON**, **Export / Import OKF v0.3** (`.zip` with compliant `status: stable`, `generated`/`verified` trust records, `x-spora-*` metadata, and bundled image files in `assets/`), or keep and customize the 1945 Independence showcase.
3. In **Series**, create thematic clusters (`+ New Series`), adjust 3D sphere scale (`1.0–2.4`), cataloged work counts, and linked series filaments.
4. In **Artworks**, upload local image files (`AVIF`, `WebP`, `PNG`, `JPEG`, `GIF`) or enter `https://` artwork URLs, assign each work to a series, and preview changes immediately in the 3D WebGL scene.

---

## API Reference

### Public Archive Routes

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service and `node:sqlite` health status |
| `GET` | `/api/archive` | Returns active `clusters`, `plates`, aggregate `summary`, and customizable `profile` settings |
| `GET` | `/api/plates` | Lists all cataloged artworks (supports optional `?clusterId=<id>`) |
| `GET` | `/api/plates/:id` | Fetches a single artwork entry by ID |
| `GET` | `/api/plates/:id.jsonld` | Serves a single artwork as a **Schema.org `VisualArtwork` + Dublin Core (`dcterms:`)** JSON-LD record with `EDTF` date |
| `GET` | `/api/archive/export-dublincore` | Exports the entire catalog as **Dublin Core + Schema.org JSON-LD** (`?format=jsonld`, default) or **RDF/XML** (`?format=xml`) |
| `GET` | `/uploads/:filename` | Serves uploaded artwork files stored in `data/uploads/` with immutable caching headers |

### Admin Authentication Routes

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/status` | Returns admin configuration mode (`env`, `database`, or `unclaimed`) and Bearer session status |
| `POST` | `/api/admin/setup` | One-time atomic first-run admin credential claim (disabled once claimed or if `ADMIN_PASSWORD` is set) |
| `POST` | `/api/admin/login` | Authenticates admin credentials and issues a 24-hour Bearer session token |
| `POST` | `/api/admin/logout` | Revokes the active Bearer session token in SQLite |

### Protected Admin Curation Routes

All mutating and upload-listing routes require `Authorization: Bearer <token>`:

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/uploads` | Lists previously uploaded artwork URLs in `data/uploads/` |
| `POST` | `/api/uploads` | Verifies MIME & binary magic-byte signatures, then stores an image (`AVIF`, `WebP`, `PNG`, `JPEG`, `GIF`, max 5 MB) in `data/uploads/` |
| `DELETE` | `/api/uploads/:filename` | Deletes an uploaded artwork file from `data/uploads/` after strict filename/path checks |
| `POST` | `/api/plates` | Creates a new artwork entry and updates cluster counts |
| `PUT` | `/api/plates/:id` | Updates an artwork entry's metadata, series assignment, or image URL |
| `DELETE` | `/api/plates/:id` | Deletes an artwork entry and adjusts cluster counts |
| `POST` | `/api/clusters` | Creates a new 3D series cluster with auto-computed spatial layout coordinates and persistence curve |
| `PUT` | `/api/clusters/:id` | Updates a cluster's HUD labels, summary, work count, 3D scale, filament connections, and taxonomy note |
| `DELETE` | `/api/clusters/:id` | Deletes a series cluster (cascading its artworks and cleaning dangling filament connections) |
| `PUT` | `/api/settings` | Updates archive branding, bilingual subtitles, curator attribution, About copy, year span, and timeline milestones |
| `POST` | `/api/archive/import` | Atomically replaces the archive via `mode: "blank-starter"`, `mode: "reset-showcase"`, or custom `{ profile, clusters, plates }` JSON |
| `GET` | `/api/archive/export-okf` | Downloads the active archive as an **OKF v0.3** `.zip` bundle (`index.md`, `log.md`, `series/*.md`, `artworks/*.md`, `assets/index.md`, plus bundled image files in `assets/`) |
| `POST` | `/api/archive/import-okf` | Atomically imports an **OKF v0.3** `.zip` bundle (restoring `assets/` images via signature verification) or `{ files }` Markdown+YAML collection with strict zip/path validation |

---

## Database Schema (`data/spora98.sqlite`)

Managed in `server/db.ts` with `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`:

- **`archive_settings`:** Single-row (`id = 1`) site identity, curator name, bilingual subtitles & credits, About copy, year span (`1000–2100`), default focus year, and customizable timeline milestones JSON.
- **`clusters`:** Artwork series clusters storing archival & machine labels, work counts, peak year, 3D layout coordinates (`archive`, `machine`, `timeline`), persistence curves, scale radii, and filament connections.
- **`plates`:** Individual artworks linked via `ON DELETE CASCADE` foreign key to `clusters(id)`, storing catalog codes, titles, bilingual inscriptions, years (`1000–2100`), creators, mediums, descriptions, uploaded/external image paths, and motif/accent metadata attributes.
- **`admin_credentials`:** Single-row (`id = 1`) salted `scrypt` hash for first-run claimed admin authentication.
- **`admin_sessions`:** SHA-256 hashed Bearer session tokens with automatic expiry cleanup.

---

## Project Structure

```text
.
├── Dockerfile                         # Multi-stage Node 22 Slim image (non-root, /app/data volume, healthcheck)
├── .dockerignore                      # Excludes dev artifacts, local DB data & secrets from build context
├── docs/
│   ├── spora45-banner.jpg             # SPORA 45 horizontal brand identity banner
│   ├── spora45-logo.png               # SPORA 45 square geometric registration emblem
│   └── screenshots/                   # Live rendered desktop screenshots for README
├── server.ts                          # Express server, API routes, /uploads static serving & Vite middleware
├── server/
│   ├── db.ts                          # node:sqlite schema, seeding, auto-upgrade & transactional CRUD helpers
│   ├── auth.ts                        # scrypt hashing, timing-safe auth, rate limiting & Bearer sessions
│   ├── okf.ts                         # Open Knowledge Format (OKF v0.3) Markdown/YAML + asset serializer, validator & ZIP parser
│   └── standards.ts                   # Dublin Core (dcterms), EDTF ISO 8601-2 & Schema.org JSON-LD / RDF-XML serializers
├── src/
│   ├── App.tsx                        # Root layout, live SQLite profile/data hydration & in-memory admin session
│   ├── index.css                      # Design tokens, dark color-scheme, native <dialog> & CSS utilities
│   ├── i18n/
│   │   ├── LanguageContext.tsx        # Persistent EN/ID locale context provider
│   │   └── translations.ts            # Bilingual EN/ID dictionaries & cluster localization overrides
│   ├── data/
│   │   ├── reformasiArchive.ts        # Types, default ArchiveProfile & base SPORA 45 (1945–1950) dataset
│   │   ├── expandedRijksmuseum.ts     # 44 verified PDM 1.0 Rijksmuseum Amsterdam expansion plates
│   │   ├── expandedWikimedia1945.ts   # 30 verified Wikimedia Commons "1945 Indonesia" expansion plates
│   │   ├── expandedKitlv.ts           # 28 verified CC BY 4.0 KITLV 1945–1949 expansion plates
│   │   ├── expandedNationaalArchief.ts # 36 verified CC0 1.0 Nationaal Archief 1946–1949 expansion plates
│   │   ├── expandedLeiden.ts          # 27 verified PDM 1.0 & CC BY 4.0 Leiden University Libraries expansion plates
│   │   ├── expandedIwm.ts             # 24 verified PDM 1.0 Imperial War Museum 1945–1946 expansion plates
│   │   └── expandedDelpher.ts         # 5 Delpher/KB + 10 companion 1945–1950 historical press front pages
│   ├── services/
│   │   └── archiveApi.ts              # Typed frontend API client (archive, uploads, clusters, plates, settings, import)
│   ├── utils/
│   │   └── posterGenerator.ts         # Data-driven 18×18 dynamic artwork texture atlas for Three.js
│   ├── assets/images/                 # 319 verified Public Domain, CC0 & CC BY 4.0 archival scans (1945–1950)
│   └── components/
│       ├── SporaViewport.tsx          # Interactive 3D Three.js cluster & filament viewport with live topology updates
│       ├── BottomDock.tsx             # Collapsible control dock (layout switcher, dynamic timeline scrubber, actions)
│       ├── ClusterDrawer.tsx          # Series dossier, dynamic persistence chart & artwork gallery drawer
│       ├── PlateLightbox.tsx          # Full-resolution artwork lightbox (<dialog>)
│       ├── ArchiveIndexModal.tsx      # Searchable catalog index with dynamic era filter buckets (<dialog>)
│       ├── AboutModal.tsx             # Dynamic archive colophon & curator credits (<dialog>)
│       ├── AdminModal.tsx             # Admin auth, image uploads, Series CRUD & Settings/Collection manager (<dialog>)
│       ├── NativeDialog.tsx           # Native HTML <dialog> wrapper with focus restoration
│       └── ProceduralPlateArtwork.tsx # Uploaded/external/archival scan image renderer with catalog reference fallback
├── PRODUCT.md                         # Product scope, surface modes & editorial voice spec
├── DESIGN.md                          # Machine-readable design tokens & component spec
├── README.md                          # Project documentation (English)
├── README.id.md                       # Project documentation (Bahasa Indonesia)
├── ARCHIVAL_CREDITS.md                # Full 320-plate verified archival credits & source links
├── .env.example                       # Server environment variable placeholders
└── package.json                       # Scripts and dependencies
```

---

## Capacity & Architectural Limits

| Resource | Recommended Sweet Spot | Hard Code Limit | Notes |
| :--- | :--- | :--- | :--- |
| **Series Clusters** | 10 – 40 | 60 (JSON import) | Beyond ~40–60 clusters, floating 3D HUD labels begin crowding the viewport. |
| **Images on 3D Spheres** | Up to 324 unique images | 324 atlas slots (18×18 grid) | All 324 cells of the 2160×2160 Three.js canvas atlas are dedicated to real artwork scans; extra artworks still load in full resolution in the Drawer, Index, and Lightbox. |
| **Total Cataloged Works** | 100 – 1,000 | 1,000 (JSON import); unlimited via CRUD | SQLite scales to 10,000+ rows cleanly; `/api/archive` currently returns all works unpaginated with lazy image loading and `content-visibility: auto`. |
| **Single Image Upload** | 50 KB – 500 KB (`.avif`) | 5 MB | Verified by both MIME header and binary file signature (`MAX_UPLOAD_BYTES`). |

---

## Standards & Safeguards

- **Design Craft (`PRODUCT.md` & `DESIGN.md`):** Documented token hierarchy, WCAG AA contrast across all dark obsidian surfaces, ≥40px touch targets, tabular numerals, unobstructed 3D viewport framing, and clean GPU instance buffer disposal (`InstancedMesh.dispose()`) across live cluster mutations.
- **Modern Web Platform:** Native HTML `<dialog>` modals with `.showModal()` and `@starting-style` transitions, native `inert` on collapsed controls, `100dvh` viewport sizing, standard `scrollbar-color`, `overscroll-behavior: contain`, `content-visibility: auto`, `aria-live="polite"` status announcements, and immutable caching for AVIF scans and `/uploads/*` (`Cache-Control: public, max-age=31536000, immutable`).
- **Security:** Salted `scrypt` password hashing, constant-time credential verification (`crypto.timingSafeEqual`), per-IP failed-login rate limiting, in-memory-only Bearer session tokens (never persisted in browser storage), parameterized `node:sqlite` prepared statements, strict upload MIME + binary magic-byte signature validation, path-confined `/uploads` reads/writes/deletes, and `Cache-Control: no-store` on admin auth routes.

---

## Keyboard Shortcuts & Controls

| Input | Action |
| :--- | :--- |
| **Drag / Scroll** | Orbit and zoom the 3D artwork constellation |
| **Click Sphere / Label** | Fly camera to cluster and open series dossier |
| **`H`** | Collapse or expand the bottom control dock (Cinema Mode) |
| **`Esc`** | Close active modal dialog or series inspector drawer |
| **`←` / `→`** | Navigate previous / next work inside the Artwork Lightbox |

---

## Credits & Archival Lineage

- **Creator & Curator:** Adnuri Mohamidi
- **Development:** Conceived and developed by Adnuri Mohamidi, leveraging Google AI Studio and the MiMo-V2.6-Flash model through OpenCode as AI-assisted development tools. Their contributions span code engineering, archival data reconstruction, bilingual interface development, and 3D spatial visualization.
- **Starter Collection Sources:** Nationaal Archief (`CC0 1.0`), Leiden University Libraries (NIOD serials, *Images of the Indonesian War of Independence* exhibition posters & `KITLV` holdings, `PDM 1.0` / `CC BY 4.0`), Rijksmuseum Amsterdam (`PDM 1.0`), Imperial War Museum (`PDM 1.0`), Streekarchief Midden-Holland (`PDM 1.0`), Stadsarchief Deventer (`PDM 1.0`), DNPP University of Groningen (`PDM 1.0`), Perpustakaan Nasional RI (`PDM 1.0`), and PICRYL / Wikimedia Commons (*Category:Posters in the Indonesian Revolution* & 1945–1947 Dutch Indies archives).

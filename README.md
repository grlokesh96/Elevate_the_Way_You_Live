<!--
  Elevora — README
  Interactive · Architecture-first
  Tip: click any heading in the Table of Contents to jump, and click a
  section title ( ▸ ) to expand/collapse it.
-->

<a id="top"></a>

<p align="center">
  <img src="src/app/icon.svg" alt="Elevora" width="96" />
</p>

<h1 align="center">Elevora</h1>

<p align="center"><b>Elevate the Way You Live.</b></p>

<p align="center">
  <a href="https://nextjs.org"><img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs&logoColor=white" /></a>
  <a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" /></a>
  <a href="https://www.typescriptlang.org"><img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" /></a>
  <a href="https://tailwindcss.com"><img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss&logoColor=white" /></a>
  <a href="https://threejs.org"><img alt="Three.js / R3F" src="https://img.shields.io/badge/Three.js-r3f-000000?logo=threejs&logoColor=white" /></a>
  <img alt="Demo: fictional" src="https://img.shields.io/badge/Demo-Fictional-orange" />
  <img alt="No paid services" src="https://img.shields.io/badge/Services-None%20required-success" />
</p>

> [!IMPORTANT]
> **Demonstration only.** Every residence, project, tower, floor, unit, room,
> price, dimension, image, testimonial and contact detail in this repository is
> **fictional**. Nothing on the site is a real property listing, offer or
> investment recommendation. No RERA or regulatory registration number is claimed.

---

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
  - [System overview](#system-overview)
  - [Tech stack](#tech-stack)
  - [Application structure](#application-structure)
  - [Domain model](#domain-model)
  - [3D rendering pipeline](#3d-rendering-pipeline)
  - [Authentication & data flow](#authentication--data-flow)
  - [Rust rebuild](#rust-rebuild)
- [Feature & route map](#feature--route-map)
- [Quick start](#quick-start)
- [Scripts](#scripts)
- [Testing & quality](#testing--quality)
- [Build phases](#build-phases)
- [Deployment — Rust build](#deployment--rust-build)
- [License & asset provenance](#license--asset-provenance)

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Overview

**Elevora** is a fictional luxury real-estate website for Hyderabad, India. The
repository is a complete 10-phase build:

- an **interactive 3D homepage** and a 240-home, three-tower **3D masterplan**,
- a full **property catalogue** with filtering, comparison, wishlist and EMI tools,
- **dimensioned floor plans** and a **procedural virtual interior tour**,
- **local + Supabase authentication**, a customer **dashboard**, **site-visit
  booking** and an **admin console**,
- a production-ready **Rust rebuild** of the same site as a single binary,
- and final **production hardening** for performance, accessibility, security and SEO.

It runs with **zero external services**: no API keys, no paid model or image
hosts, no database required. PostgreSQL/Supabase is optional and used only for
auth, persistence and the platform healthcheck.

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Architecture

Elevora is a Next.js App Router application with a self-contained 3D engine, a
swappable auth/data layer, and an independently runnable Rust rebuild that
mirrors the same feature set.

### System overview

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        U["Visitor"]
    end

    subgraph Next["Next.js 16 App Router"]
        P["Routes & Pages"]
        C["Components: 3D · Forms · UI"]
        S["Services: Auth · Account · Booking · Admin"]
        Z["Zustand Stores"]
    end

    subgraph Data["Data layer"]
        LS[("Browser localStorage")]
        SB[("Supabase / Postgres")]
    end

    subgraph Rust["Rust rebuild (optional, side-by-side)"]
        R["elevora-server + WASM + JSON store"]
    end

    U --> P
    P --> C
    C --> S
    S --> Z
    Z --> LS
    S -. "optional" .-> SB
    U -. "optional" .-> R
```

The same `AuthGateway` / `AccountGateway` interfaces back both the local demo
(store in `localStorage` + an HTTP-only cookie) and Supabase Auth. Public pages
read from a single source of truth (`src/data/demo-data.ts`) and from Zustand
stores that the admin console and dashboard write to.

### Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4, shadcn/ui conventions, Lucide icons, self-hosted fonts |
| 3D | Three.js, React Three Fiber, Drei |
| Motion | GSAP + ScrollTrigger, Motion, Lenis |
| Maps | MapLibre GL JS (free OpenStreetMap tiles + schematic fallback) |
| State | Zustand (wishlist, compare, explorer, floor-plan, virtual-tour) |
| Forms | React Hook Form + Zod |
| Data (optional) | Drizzle ORM + PostgreSQL / Supabase (anon key only) |
| Alt runtime | Rust (zero third-party crates) — server, core, wasm, web |

### Application structure

```text
public/
  images/                 Original, locally stored architectural imagery
  brochures/              Generated PDF brochures (15)
  floor-plans/            Generated master-plan SVGs (15)
src/
  app/                    App Router pages, API routes, global styles, SEO files
  components/
    3d/                   Procedural building, scenes, floor plans, virtual tour
    animations/           GSAP, Motion and Lenis primitives
    auth/ dashboard/ admin/ booking/ emi/
    floor-plans/          Shared 2D/3D floor-plan explorer
    forms/                Local enquiry & newsletter forms
    home/                 Homepage sections, map and dialogs
    layout/               Header, footer, logo, policy layout
    properties/           Property cards and preview dialog
    virtual-tour/         Procedural tour, mini map and customization
    ui/                   Button, dialog, form and checkbox primitives
  constants/              Brand, navigation, amenities, statuses
  data/                   15 listings, project graph, floor plans, editorial
  hooks/                  Reduced-motion & hydration-safe hooks
  lib/                    Search, validation, receipts, geometry, sync
  services/              auth · account · booking · admin (gateway impls)
  store/                  Zustand persistence
  types/                  Shared property domain types
  db/                     Drizzle schema (mirrors Supabase)
tests/                    Data, search, forms, navigation, footer, RLS, seed
supabase/                 Migrations, seed, RLS/auth tests
rust/                     Independent Rust rebuild (crates, web, fixtures)
docs/                     Performance + Rust architecture/parity/testing docs
scripts/                  Asset generation, navigation check, RLS/seed runners
ASSET-LICENSES.md         Asset provenance and licence register
```

### Domain model

The shared types in `src/types/property.ts` define `Listing`, `Project`,
`Tower`, `Floor`, `Unit` and `Room`, plus amenities, coordinates, statuses and
local receipt types. The relational model mirrors this in
`src/db/schema.ts` and the Supabase migrations.

```mermaid
erDiagram
    LISTING ||--o{ PROPERTY_IMAGE : "has images"
    LISTING ||--o{ AMENITY : "offers"
    LISTING ||--o{ ENQUIRY : "receives"
    LISTING ||--o{ BOOKING : "books"
    PROJECT ||--o{ TOWER : "contains"
    TOWER ||--o{ FLOOR : "has"
    FLOOR ||--o{ UNIT : "has"
    UNIT ||--o{ ROOM : "contains"
    PROFILE ||--o{ WISHLIST : "saves"
    PROFILE ||--o{ COMPARISON : "compares"
    PROFILE ||--o{ BOOKING : "owns"
    PROFILE ||--o{ ENQUIRY : "submits"
    PROFILE ||--o{ INTERIOR_CUSTOMIZATION : "styles"
```

The 15 listings in `src/data/demo-data.ts` are the single source of truth for
the homepage search, featured cards, `/properties` catalogue and detail pages.
IDs such as `listing-aurum-sky-1204` and `unit-aurum-sky-a-1204` are canonical
from Phase 01 and reused verbatim by the Supabase seeds. Inventory generation
lives in `src/data/inventory.ts` and is fully deterministic (no random values),
so IDs, prices and availability are stable across reloads and server/client
renders.

### 3D rendering pipeline

No downloaded models or external image URLs are required. The procedural
building system lives in `src/components/3d`:

| File | Responsibility |
| --- | --- |
| `building-specs.ts` | Shared tower layouts and unit markers |
| `elevora-building.tsx` | Reusable tower, glass, balcony and floor geometry |
| `scene-environment.tsx` | Lighting, landscape, pool and trees |
| `hero-camera-rig.tsx` | Parallax, drag and scroll camera |
| `hero-scene.tsx`, `project-scene.tsx`, `property-scene.tsx` | Three uses of the same geometry |

The same floor model (`src/data/floor-plans.ts`) drives both the 2D SVG plans
and the Three.js geometry. Heavy 3D scenes and maps are loaded with dynamic
imports, and every experience degrades to a no-WebGL static fallback.

### Authentication & data flow

```mermaid
sequenceDiagram
    autonumber
    participant V as Visitor
    participant UI as Auth UI
    participant GW as AuthGateway
    participant API as /api/auth/session
    participant LS as localStorage
    participant SB as Supabase

    V->>UI: Enter credentials
    UI->>GW: signIn(provider, creds)
    alt Local demo (no keys)
        GW->>LS: persist session + set cookie
    else Supabase (keys set)
        GW->>SB: signInWithPassword
        SB-->>GW: session token
    end
    GW->>API: set HttpOnly, SameSite=strict cookie
    API-->>V: redirect to /dashboard
    Note over V,SB: Guest tools (wishlist, compare, EMI, tour) are claimed to the profile on first sign-in
```

**Local demo mode (no keys).** Three fictional profiles (customer, second
customer, admin) share the public demo password `DemoElevora!2026`. Sessions
persist across reloads in `localStorage` and an HTTP-only-style cookie. Account
data is namespaced per profile and never mixed with Supabase data. These are
intentionally public and must never be used in production.

**Supabase mode.** Set both values in `.env` to switch:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Then apply the schema and seed:

```bash
# Supabase CLI
supabase db push
psql "$SUPABASE_DB_URL" -f supabase/seed.sql

# Or directly against a Supabase-compatible database
psql "$DATABASE_URL" -f supabase/migrations/20261221190000_elevora_auth_and_inventory.sql
psql "$DATABASE_URL" -f supabase/seed.sql
```

The browser uses only the anon key; Supabase sessions are verified server-side
with `auth.getUser(token)`. When Supabase is configured, local demo profiles are
disabled to keep real and demo accounts separate. Row Level Security protects
every user-owned table, with `is_admin()` / `current_user_role()` helpers and
role-escalation prevention.

### Rust rebuild

`rust/` is a full, independently runnable rebuild of the site as a single Rust
binary — server-rendered pages, JSON APIs, guest tools, auth, dashboard and
admin console — plus a hand-written browser bundle and an optional WebGL scene
bundle. It is **additive**: the Next.js app above is untouched and can run side
by side on another port.

```mermaid
flowchart TB
    subgraph Bin["elevora-server (single binary, ~1.7 MB)"]
        HTTP["HTTP/1.1 handler"]
        Router["Route table"]
        Widgets["Server-rendered widgets"]
        Auth["Rust auth (salted SHA-256)"]
        Store["JSON store + signed cookies"]
    end
    subgraph Assets["Static assets"]
        CSS["elevora.css"]
        JS["elevora-3d.js"]
        WASM["elevora_core.wasm"]
    end
    subgraph Crates["Workspace crates (zero 3rd-party)"]
        Core["elevora-core"]
        Server["elevora-server"]
        Wasm["elevora-wasm"]
        Web["elevora-web"]
    end
    HTTP --> Router --> Widgets
    Widgets --> Auth --> Store
    Widgets --> CSS & JS & WASM
```

```bash
cd rust
cargo test --offline                 # 87 tests (core 63, web 15, server 8, wasm 1)
cargo run --release -p elevora-server
# http://localhost:3000   (PORT, ELEVORA_ENV, ELEVORA_DATA_DIR, ELEVORA_LOG,
#                          ELEVORA_FRAME_ANCESTORS — see docs/rust/architecture.md)
```

Regenerate committed assets after editing their sources:

```bash
cd rust
node web/build-css.mjs               # web/app.css -> static/elevora.css
node web/build-js.mjs                # web/three-d.ts -> static/elevora-3d.js
bash build-wasm.sh                   # wasm + css + js in one go
```

| Document | Contents |
| --- | --- |
| `docs/rust/architecture.md` | stack, dependency policy, request lifecycle, data planes, widget contracts |
| `docs/rust/parity.md` | feature-by-feature parity matrix, intentional deltas, gaps |
| `docs/rust/testing.md` | gates, route sweep, authenticated flows, what is untested |
| `docs/rust/benchmarks.md` | measured startup, memory, latency and payload vs. the reference |
| `docs/rust/rollback.md` | how to revert, data locations, risks |

Measured on this repository: p95 **0.8 ms** vs 4.7 ms per page render, RSS
**1.3 MB** vs 148 MB, JS+CSS per page **104 KB** vs 2.4 MB, and the 3D bundle
(146 KB gzipped) loads only when a visitor opts in. PostgreSQL/Supabase is not
wired in the rebuild — the schema migrations are kept as the production contract
and the demo runs on a local JSON store.

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Feature & route map

<details>
<summary><b>Expand the full route & feature table</b></summary>

| Route | Status |
| --- | --- |
| `/` | Interactive 3D homepage, 15-listing search, featured properties, project showcase, amenities, map, gallery, FAQ and local forms |
| `/about` | Brand story and design principles |
| `/privacy-policy` | Clearly marked draft privacy policy |
| `/terms` | Clearly marked draft terms of use |
| `/projects` | Project index with search and category filtering |
| `/projects/[slug]` | Project detail pages for all 13 fictional developments |
| `/explore-3d` | Full interactive 240-home, three-tower 3D explorer |
| `/properties` | Full property catalogue with filters, sorting, views, pagination and map |
| `/properties/[slug]` | 15 dedicated property detail pages with gallery, 3D, walkthrough, EMI and brochures |
| `/floor-plans` | Six dimensioned layouts in 2D and 3D with shared room selection |
| `/virtual-tour` | Procedural 360° interior tour with per-property customization |
| `/wishlist` | Guest wishlist persisted in the browser |
| `/compare` | Side-by-side comparison of up to four properties |
| `/emi-calculator` | Reducing-balance EMI, amortization and yearly repayment |
| `/login`, `/register` | Local demo or Supabase authentication |
| `/forgot-password` | Password reset request and reset form |
| `/dashboard` | Saved properties, recent views, comparisons, visits, enquiries, interiors and EMI |
| `/dashboard/settings` | Profile, password and data management |
| `/dashboard/bookings` | Real empty booking state until Phase 09 |
| `/dashboard/enquiries` | Account-scoped enquiry history |
| `/contact` | Contact details, local enquiry and newsletter forms |
| `/schedule-visit` | Physical and virtual visit booking with Asia/Kolkata slots |
| `/admin` | Admin overview, inventory and activity metrics |
| `/admin/properties` | Property CRUD, images, models and floor plans |
| `/admin/projects` | Project CRUD |
| `/admin/apartments` | Apartment availability management |
| `/admin/bookings` | Booking status management |
| `/admin/enquiries` | Enquiry lead management |
| `/admin/customers` | Customer and lead profiles |
| `/admin/content` | Amenities, testimonials and site content |
| `/offline` | Offline fallback for the service worker |
| `/robots.txt`, `/sitemap.xml`, `/manifest.webmanifest` | SEO and install metadata |
| Any unknown URL | Branded 404 page with working recovery links |

All phase-scoped destinations are connected. Homepage calls to action use real
in-page destinations such as `/#properties`, `/#project-3d`, `/#amenities`,
`/#location` and `/#contact`. No visible control is a dead link.

</details>

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Quick start

**Requirements:** Node.js 20.9+ (Node 22 LTS recommended) and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. No API keys, Supabase account, paid service or
external credentials are required.

The local demo is fully static and client-side. PostgreSQL is only used by the
platform healthcheck at `GET /api/health`; copy `.env.example` to `.env` if you
want to run it locally. The project builds successfully with no `.env` file.

<details>
<summary><b>Generate listing assets (brochures & master-plan SVGs)</b></summary>

`scripts/generate-listing-assets.mjs` creates, without dependencies:

- `public/brochures/elevora-{slug}.pdf` — 15 valid downloadable brochures
- `public/floor-plans/elevora-{slug}-master-plan.svg` — 15 original schematics

Run it after changing listing slugs or titles. The generated files are committed
so the site works offline:

```bash
node scripts/generate-listing-assets.mjs
```

</details>

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:rls` | Verify cross-customer and admin authorization (local Postgres) |
| `npm run test:seed` | Apply migration and seed to a disposable database |

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Testing & quality

The suite covers data, search, forms, navigation, footer, scenes and
production readiness (`tests/`), alongside RLS and seed checks.

<details>
<summary><b>Database checks (local PostgreSQL 15)</b></summary>

```bash
npm run test:seed   # apply migration and seed to a disposable database
npm run test:rls    # verify cross-customer and admin authorization
```

`test:rls` runs against the local PostgreSQL instance with a Supabase Auth
shim. It verifies that one customer cannot read, insert, update or delete
another customer's wishlist, comparison, enquiry, booking, interior, EMI,
recently-viewed or notification rows; that profiles are isolated; and that
admins can read all rows. The seed check confirms 15 properties, 16 projects,
249 apartments, 6 floor plans, property images and zero bookings.

These checks run against local PostgreSQL 15. They do **not** exercise a real
Supabase project, Supabase Auth email delivery, OAuth providers or hosted
Supabase backups. Those remain unrun without project credentials.

</details>

<details>
<summary><b>Accessibility, performance & security (Phase 10)</b></summary>

- Skip link, semantic landmarks, visible focus, keyboard room selection,
  reduced-motion support and accessible dialogs/forms
- Branded `error.tsx` and `global-error.tsx` recovery states; branded 404
- No dead `#` links, no real messages, no fake regulatory numbers
- Service worker for offline-capable static pages with a non-blocking indicator
- `next.config.ts` security headers: `X-Frame-Options: SAMEORIGIN`,
  `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=(self), interest-cohort=()`,
  `Cross-Origin-Opener-Policy: same-origin`, `X-DNS-Prefetch-Control: on`
- Auth cookies use `httpOnly`, `sameSite: strict`, `priority: high` and `secure`
  in production; no service-role key is exposed to client code
- `optimizePackageImports` for Three.js, Drei, Motion, GSAP, Lucide and MapLibre;
  dynamic imports for heavy 3D/map experiences; `poweredByHeader` disabled

</details>

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Build phases

The 10 phases below are collapsed by default — expand any one to read the detail.

<details>
<summary><b>Phase 02 — Cinematic 3D homepage</b></summary>

- **Cinematic 3D hero:** procedural residential tower, balconies, glass, pool,
  trees, landscaped gardens, sunset environment, reflections, soft shadows,
  mouse parallax, drag orbit, scroll-driven camera movement, day/night toggle,
  pause controls, camera reset and a lightweight poster while loading.
- **No-WebGL fallback:** a clear static architectural preview and full access
  to search, forms and property details.
- **Search:** 15 fictional listings filtered by text, location, type, budget,
  bedrooms, area, construction status, possession and amenities.
- **Property cards:** image galleries, local wishlist, comparison up to three
  homes, detail previews, and procedural 3D previews.
- **Featured 3D project:** tower, floor and apartment selection, availability,
  pricing, room-by-room interiors, generated concept floor plans, and local
  site-visit receipts.
- **Amenities and location:** 12 visual amenity stories and a MapLibre map using
  free OpenStreetMap tiles, with a working schematic fallback.
- **Editorial homepage:** developments, about, philosophy, gallery, fictional
  testimonials, FAQ, local contact form, local newsletter and premium footer.
- **Motion:** GSAP/ScrollTrigger reveals and statistics, Motion transitions,
  Lenis smooth scrolling, reduced-motion support and no scroll hijacking.

</details>

<details>
<summary><b>Phase 03 — Projects & 3D masterplan</b></summary>

The `/explore-3d` route renders **Elevora Sky Gardens**, a fictional Kokapet
masterplan with three 20-storey towers and four homes per floor:

- 240 unique deterministic unit IDs (`A-01-01` through `C-20-04`, including
  the acceptance unit `A-12-03`), 80 per tower
- Green available, red sold, amber reserved and grey unavailable indicators
- 360° orbit, zoom, pan, reset, full-screen, aerial, front, side and top views
- Day/night mode, automatic rotation, tower selection and floor isolation
- Apartment details with configuration, carpet area, built-up area, facing,
  price, availability, floor plan, interior preview and local visit requests
- One selection state for the 3D scene, URL and accessible list
- Sold, reserved and unavailable homes cannot be reserved
- Instanced floor, apartment and balcony geometry plus instanced site details

The `/projects` index links to 13 working project pages. Sky Gardens has the
full inventory; other pages show their sample story and related listings
without inventing dead-end actions.

</details>

<details>
<summary><b>Phase 04 — Property catalogue & detail pages</b></summary>

The `/properties` route connects the homepage's shared listing data to a full
catalogue:

- 15 fictional listings across Gachibowli, HITEC City, Kokapet, Financial
  District, Kondapur, Madhapur, Narsingi, Tellapur, Manikonda, Jubilee Hills
  and the other demonstration micro-markets
- Grid, list and map views with the same filtered result set
- Search, advanced filters, sorting by price/newest/area, pagination,
  wishlist, local comparison, recently viewed history and clear filters
- Shareable filter URLs; browser back and refresh restore the same filters
- MapLibre map with a free-compatible schematic fallback
- Loading skeletons and designed empty states

Each `/properties/[slug]` page includes:

- Full-width gallery and property overview
- INR pricing, configuration, area and possession details
- Procedural 3D where available, room-by-room virtual walkthrough and concept
  floor plan
- Original schematic master plan
- Amenities, specifications, location map and nearby landmarks
- Construction progress and availability
- Indicative payment plan and a local EMI calculator
- Locally generated PDF brochure download
- Schedule-visit and contact-agent forms that save locally only
- WhatsApp share using a demo message with no recipient number
- Similar properties and local recently-viewed history

All contact details and agents are explicitly fictional. No RERA or regulatory
registration number is claimed. WhatsApp opens a share sheet; it does not
contact a real agent.

</details>

<details>
<summary><b>Phase 05 — Dimensioned interactive floor plans</b></summary>

The `/floor-plans` route introduces one shared room model for 2D SVG and 3D
apartment layouts:

- Six layouts: 1 BHK, 2 BHK, 3 BHK, 4 BHK, duplex and penthouse
- Room rectangles, dimensions, carpet area and built-up area are defined once
  in `src/data/floor-plans.ts`
- The SVG plan and the Three.js geometry both derive from those same foot-based
  coordinates
- Shared selection state for the layout, view, furnishing, level, room and
  zoom; the URL restores the exact state on reload
- Room selection by mouse, touch, keyboard and an accessible room list
- Zoom in/out/reset, drag pan at higher zoom, dimensions and room-area labels
- Furnished and unfurnished modes in both 2D and 3D
- Duplex and penthouse level switching
- No-WebGL fallback to the fully interactive 2D plan

**Connections from other pages:** Sky Gardens apartment panels link to the
correct plan with `unit=A-12-03`, tower, floor and layout; property pages link
with the listing ID and the correct layout type.

</details>

<details>
<summary><b>Phase 06 — Procedural virtual interior tour</b></summary>

The `/virtual-tour` route reuses the Phase 05 floor geometry to build a
procedural 360° walkthrough without panoramic photographs or external models:

- Entrance, living, dining, modular kitchen, bedrooms, bathrooms, balcony,
  utility, study, lounge and terrace spaces where present in the layout
- Room-to-room hotspots, a room selection menu, previous/next controls, a mini
  floor plan and touch gestures
- Drag/touch 360° look-around, wheel/pinch zoom, keyboard arrow look, auto-rotate,
  full-screen and smooth camera transitions
- Room information with dimensions and area derived from the same floor model
- No-WebGL fallback to the accessible room menu and mini plan

**Interior customization:** wall colours (Ivory, Beige, White, Grey, Olive
Green), flooring (Italian Marble, Wooden, Granite, Ceramic Tiles), furniture
(Modern, Contemporary, Minimalist, Luxury), lighting (Morning, Afternoon,
Sunset, Night), reset, explicit save, before/after comparison and an
**illustrative** estimated cost breakdown. Preferences are stored per property
and layout in `localStorage` under `elevora-virtual-tour-preferences`. All
textures, materials, furniture, lighting and geometry are generated in code.

</details>

<details>
<summary><b>Phase 07 — Wishlist, comparison & EMI tools</b></summary>

**Wishlist (`/wishlist`):** save/remove any of the 15 listings, clear the
complete shortlist, persist locally, start a comparison or pre-fill the EMI
calculator from a saved property.

**Comparison (`/compare`):** up to four distinct properties (a fifth is
rejected until one is removed); compare price, location, type, built-up/carpet
area, bedrooms, bathrooms, parking, amenities, price per sq ft, possession date
and construction status; highlight differing rows with a responsive,
sticky-header table; persist locally and copy a comparison link.

**EMI calculator (`/emi-calculator`):** inputs for price, down payment (₹ and
%), loan amount, interest rate and tenure; optional property selector; monthly
EMI, principal, total interest and total payment; interactive principal/interest
pie chart with tooltips; year-by-year and month-by-month amortization; CSV
download, reset, invalid-input handling and zero-interest support; standard
reducing-balance formula using unrounded values. All calculations are clearly
labelled estimates, not loan offers or financial advice.

</details>

<details>
<summary><b>Phase 08 — Authentication, dashboard & database</b></summary>

Phase 08 adds local demo authentication by default and Supabase Authentication
when configured, behind the same `AuthGateway` interface.

**Services & isolation:**

- `src/services/auth` implements `AuthGateway` for local demo and Supabase
- `src/services/account` implements `AccountGateway` for profile-owned data
- Guest wishlist, comparison, recently viewed, EMI and tour customizations are
  preserved on first sign-in; while signed in, local tool changes sync back to
  the account; signing out restores the guest state captured at sign-in
- Demo profiles cannot read each other's account records

**Database.** `supabase/migrations/20261221190000_elevora_auth_and_inventory.sql`
creates all requested tables plus `emi_calculations` and `recently_viewed`:
`profiles`, `properties`, `property_images`, `projects`, `towers`, `floors`,
`apartments`, `floor_plans`, `amenities`, `property_amenities`,
`virtual_tours`, `room_hotspots`, `wishlists`, `comparisons`, `enquiries`,
`bookings`, `interior_customizations`, `testimonials`, `notifications`. Each
gets primary keys, foreign keys, indexes, checks and updated-at triggers, with
RLS on every user-owned table, `is_admin()` / `current_user_role()` helpers, a
profile-creation trigger and role-escalation prevention. `supabase/seed.sql`
includes 15 properties, 16 projects, 249 apartments, 6 floor plans, 6 tours and
297 hotspots; bookings remain empty. The Drizzle schema in `src/db/schema.ts`
mirrors the relational model.

</details>

<details>
<summary><b>Phase 09 — Bookings, contact & administration</b></summary>

**Contact and visits:** `/contact` connects the existing local enquiry and
newsletter forms to a working contact page; `/schedule-visit` supports physical
and virtual appointments. Validation covers full name, email, mobile, property,
preferred date, slot, visitor count, visit type, message and consent. Dates use
**Asia/Kolkata**, future-only windows (1–90 days) and Sunday closure. Slot
capacity is enforced at write time (three active bookings per slot); duplicate
active bookings for the same user, property, date and slot are rejected.
Rescheduling and cancellation are available from `/dashboard/bookings`. Local
demo bookings are stored on the device; Supabase bookings are RLS-protected with
a trigger preventing overbooking under concurrent writes. No emails, SMS,
WhatsApp or calendar invitations are sent.

**Admin dashboard:** available only to admin profiles (local demo admin or a
Supabase profile with `role = 'admin'`); customers are redirected to their
normal dashboard. Includes overview cards/charts, property CRUD with image and
floor-plan management, project CRUD, apartment availability management, booking
and enquiry status management, customer profiles, and amenities/testimonials/
content management with search, filters and pagination. In local demo mode,
admin edits update the same Zustand store used by public pages, so changes
reflect immediately in that browser; Supabase mode writes to policy-protected
tables.

`supabase/migrations/20261221200000_elevora_bookings_and_admin.sql` adds booking
reference/contact/slot/visitor/type/message/rescheduling columns, a partial
unique index for duplicate active bookings, a capacity-enforcing trigger with an
advisory lock, a `get_slot_availability` security-definer function, and updated
owner/admin policies. `npm run test:rls` additionally verifies slot capacity,
duplicate rejection, cross-customer booking writes and admin override.

</details>

<details>
<summary><b>Phase 10 — Production hardening & final polish</b></summary>

- Next.js image optimization (AVIF/WebP, responsive sizes, immutable caching),
  `optimizePackageImports`, dynamic imports for heavy 3D/map, route-level
  loading states, offline service worker, `poweredByHeader` disabled
- Accessibility: skip link, semantic landmarks, visible focus, keyboard room
  selection, reduced-motion, accessible dialogs/forms, branded `error.tsx`,
  `global-error.tsx` and 404, no dead links, offline fallback
- SEO: `sitemap.xml` (public pages + 15 properties + 16 projects), `robots.txt`
  (excludes admin/dashboard/auth/API), web app manifest, canonical/OG/Twitter
  metadata, `en-IN` locale, `NEXT_PUBLIC_SITE_URL` optional
- Security headers on every route (see [Testing & quality](#testing--quality))
- `/api/health` reports service metadata and database connectivity with
  `Cache-Control: no-store`; auth cookies `httpOnly`/`sameSite: strict`/
  `priority: high`/`secure` in production
- Validation: tests for robots, sitemap, manifest, headers, image optimization,
  offline indication, admin content sync and the health endpoint

</details>

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## Deployment — Rust build

The rebuild is one static-ish binary plus two asset directories and a writable
data directory. It has **no runtime dependencies** (no Node, Python, database or
third-party crates), so a build machine needs only a Rust toolchain.

<details>
<summary><b>1. Build</b></summary>

```bash
cargo --version                 # 1.88 or newer (edition 2024)
cd rust
cargo build --release -p elevora-server
ls -l target/release/elevora-server      # ~1.7 MB, stripped
```

`cargo build` works offline (zero third-party crates). The WASM module, CSS and
JS bundles are committed, so the server host never needs `node` or the
`wasm32-unknown-unknown` target. Regenerate them only if you edit `rust/web/*`.

</details>

<details>
<summary><b>2. Ship this layout</b></summary>

```text
/opt/elevora/
  elevora-server                     # the release binary
  public/                            # cp -r public/               (images, brochures, floor plans)
  static/                            # cp -r rust/crates/elevora-web/static/   (css, js, wasm, fonts, icon)
  data/                              # ELEVORA_DATA_DIR — writable, survives deploys
```

The catalogue (15 listings, 16 projects, 240 units, 6 plans, 94 seed records)
is compiled into the binary; only images, fonts, CSS/JS and the WASM module are
read from disk. Verified from a clean directory: `binary + public/ + static/ +
data/`, started with `cd /opt/elevora && ./elevora-server`, serves every page
and asset.

**Resolution rules** when a path is not set explicitly:
1. `ELEVORA_ROOT` wins; otherwise the compile-time checkout path if it still has
   a `public/` directory, otherwise the current working directory.
2. Static assets come from `$ELEVORA_ROOT/rust/crates/elevora-web/static` in a
   checkout, or `$ELEVORA_ROOT/static` in the shipped layout.
3. Both roots are canonicalised at startup (the traversal guard compares
   canonical paths, and `../` requests return 404).

</details>

<details>
<summary><b>3. Configure</b></summary>

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Listen port, always bound to `0.0.0.0`. |
| `ELEVORA_ENV` | `production` | Label shown in `/api/health` and logs. |
| `ELEVORA_ROOT` | see above | Base for `public/`, `static/`, data. |
| `ELEVORA_PUBLIC_DIR` | `$ROOT/public` | Override the image/brochure root. |
| `ELEVORA_STATIC_DIR` | `$ROOT/static` | Override the css/js/wasm/fonts root. |
| `ELEVORA_DATA_DIR` | `$ROOT/.elevora-data` | JSON store, session secret, demo data. |
| `ELEVORA_SESSION_SECRET` | generated | Signs session cookies; 32+ random chars for multi-instance setups. |
| `ELEVORA_FRAME_ANCESTORS` | unset (strict) | `SAMEORIGIN` + `frame-ancestors 'self'` by default; an origin list, or `*` **only** for disposable previews. |
| `ELEVORA_LOG` | unset | Set to any value to print per-request timings. |
| `DATABASE_URL` | unset | Only inspected to report `configured`/`unavailable`; no connection is opened. |

The session secret is generated once into `$ELEVORA_DATA_DIR/session-secret`
(mode `0600`) if you do not set one, so logins survive restarts. Deleting that
file logs everyone out. Cookies are signed (`HttpOnly`, `Secure`,
`SameSite=strict`, 7 days) and verified before the store is consulted.

</details>

<details>
<summary><b>4. Run under systemd</b></summary>

```ini
# /etc/systemd/system/elevora.service
[Unit]
Description=Elevora (Rust rebuild)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=elevora
Group=elevora
WorkingDirectory=/opt/elevora
Environment=PORT=3000
Environment=ELEVORA_ENV=production
Environment=ELEVORA_DATA_DIR=/opt/elevora/data
Environment=ELEVORA_SESSION_SECRET=change-me-to-32-random-characters
ExecStart=/opt/elevora/elevora-server
Restart=on-failure
RestartSec=2

# Hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/elevora/data
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictSUIDSGID=true
LockPersonality=true
MemoryDenyWriteExecute=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo useradd --system --home /opt/elevora --shell /usr/sbin/nologin elevora
sudo chown -R elevora:elevora /opt/elevora
sudo systemctl enable --now elevora
sudo systemctl status elevora
```

</details>

<details>
<summary><b>5. Terminate TLS in front of it</b></summary>

The binary speaks HTTP/1.1 only (one request per connection, `Connection:
close`) and does **not** do TLS. Cookies are marked `Secure`, so serve it over
HTTPS — on plain HTTP the browser will not send the session cookie back.

**Caddy:**
```caddyfile
elevora.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

**nginx:**
```nginx
server {
    listen 443 ssl http2;
    server_name elevora.example.com;
    gzip on;
    gzip_types text/css application/javascript application/wasm image/svg+xml application/json;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

Compression matters: CSS is 70 KB raw → 10 KB gzipped, the interaction bundle is
34 KB → 8 KB, and the lazy 3D bundle is 585 KB → 146 KB. `/static/*` responses
already carry `Cache-Control: public, max-age=31536000, immutable`.

Do **not** set `ELEVORA_FRAME_ANCESTORS` in production — leaving it unset keeps
clickjacking protection (`X-Frame-Options: SAMEORIGIN`).

</details>

<details>
<summary><b>6. Docker (optional)</b></summary>

```dockerfile
# syntax=docker/dockerfile:1
FROM rust:1.88-slim AS build
WORKDIR /src
COPY rust ./rust
RUN cd rust && cargo build --release --offline -p elevora-server

FROM debian:bookworm-slim
RUN useradd --system --uid 10001 --home /app elevora
WORKDIR /app
COPY --from=build /src/rust/target/release/elevora-server ./elevora-server
COPY --from=build /src/rust/crates/elevora-web/static ./static
COPY public ./public
RUN mkdir -p /data && chown -R elevora:elevora /app /data
USER elevora
ENV PORT=3000 ELEVORA_ENV=production ELEVORA_DATA_DIR=/data
EXPOSE 3000
VOLUME ["/data"]
CMD ["/app/elevora-server"]
```

```bash
docker build -t elevora-rust .
docker run -d --name elevora -p 3000:3000 -v elevora-data:/data elevora-rust
```

Use your orchestrator's HTTP check against `/` (200). Do not use `/api/health`
as a readiness probe: it intentionally answers **503** while no database is
wired, and reports `"database": "unavailable"`.

</details>

<details>
<summary><b>7. Smoke-test a deployment</b></summary>

```bash
BASE=https://elevora.example.com
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/"                    # 200
curl -s "$BASE/api/auth/session"                                     # {"ok":true,"session":null}
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/api/health"          # 503 without a database
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/static/css/elevora.css"   # 200
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/static/wasm/elevora_core.wasm"  # 200
curl -s -o /dev/null -w '%{http_code}\n' -H 'Cookie: elevora_auth=forged' "$BASE/admin"  # 303
```

Demo accounts (password `DemoElevora!2026`): `demo.customer@elevora.example`,
`demo.admin@elevora.example`.

</details>

<details>
<summary><b>8. Operational limits (read before exposing publicly)</b></summary>

- **Single instance.** Demo accounts, bookings, enquiries and admin overrides
  live in one JSON file; sessions are signed with one secret. Two replicas would
  diverge. The file is written atomically (`tmp` + `rename`) under a mutex, but
  there is no cross-process locking.
- **Demo-grade auth.** Passwords are salted SHA-256 (the reference's scheme),
  not Argon2/bcrypt. No rate limiting, no email delivery, and reset tokens are
  printed to the server log.
- **No database.** The Postgres/Supabase path is not implemented; migrations
  stay in the repository as the production contract (see `docs/rust/parity.md`).
- **Backups.** Copy `$ELEVORA_DATA_DIR` (one JSON file + the session secret).
  Losing the secret only invalidates sessions; losing the JSON loses demo data.

</details>

<p align="right"><a href="#top">⬆ back to top</a></p>

---

## License & asset provenance

See [ASSET-LICENSES.md](./ASSET-LICENSES.md) for the complete register of
original assets, fonts, icons, libraries, and the OpenStreetMap map data
attribution. No paid or unlicensed media is used.

> This document changes website code, assets, tests and local documentation
> only. It does not add CI/CD pipelines, infrastructure configuration,
> deployment credentials or Supabase migrations.

<p align="right"><a href="#top">⬆ back to top</a></p>

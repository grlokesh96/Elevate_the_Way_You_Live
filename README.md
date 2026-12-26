# Elevora

**Elevate the Way You Live.**

Elevora is a fictional luxury real estate website for Hyderabad, India. This
repository contains Phases 01–09 plus **Phase 10 of 10**: an interactive 3D
homepage, 15 demo listings, in-page property search, local-only enquiry
receipts, a procedural featured project, amenities, a free-compatible map, the
full editorial homepage, a 240-home 3D masterplan, a complete property
catalogue, six dimensioned interactive floor-plan layouts, a procedural
virtual interior tour, guest property tools, a local/Supabase authentication
and dashboard system, site-visit booking, an admin console, and production
hardening for performance, accessibility, security and SEO.

> **Demonstration only.** Every residence, project, tower, floor, unit, room,
> price, dimension, image, testimonial and contact detail is fictional. Nothing
> on the site is a real property listing, offer or investment recommendation.

## Routes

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

All phase-scoped destinations are now connected. Phase 10 will focus on
production hardening and final polish. Homepage calls to
action use real in-page destinations such as `/#properties`, `/#project-3d`,
`/#amenities`, `/#location` and `/#contact`. No visible control is a dead link.

## Phase 03: projects and 3D masterplan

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

Inventory generation lives in `src/data/inventory.ts`. It is deterministic and
contains no random values, so IDs, prices and availability are stable across
reloads and server/client renders. Phase 04 should reuse these exact IDs.

## Phase 04: property catalogue and detail pages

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

### Generated local documents

`scripts/generate-listing-assets.mjs` creates, without dependencies:

- `public/brochures/elevora-{slug}.pdf` — 15 valid downloadable brochures
- `public/floor-plans/elevora-{slug}-master-plan.svg` — 15 original schematics

Run `node scripts/generate-listing-assets.mjs` after changing listing slugs or
titles. The generated files are committed so the site works offline.

## Phase 05: dimensioned interactive floor plans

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

### Connections from other pages

- Sky Gardens apartment panels link to the correct plan with `unit=A-12-03`,
  tower, floor and layout
- Property pages link with the listing ID and the correct layout type
- Explorer and property quick-view dialogs remain available alongside the
  dedicated studio

## Phase 06: procedural virtual interior tour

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

### Interior customization

- Wall colours: Ivory, Beige, White, Grey, Olive Green
- Flooring: Italian Marble, Wooden Flooring, Granite, Ceramic Tiles
- Furniture: Modern, Contemporary, Minimalist, Luxury
- Lighting: Morning, Afternoon, Sunset, Night
- Reset customization, explicit save, before/after comparison and an
  **illustrative** estimated cost breakdown

Preferences are stored per property and layout in `localStorage` under
`elevora-virtual-tour-preferences`. Another property or layout is unaffected.
All textures, materials, furniture, lighting and geometry are generated in
code. No ordinary flat photograph is presented as a 360° panorama.

## Phase 07: wishlist, comparison and EMI tools

The three guest tools are connected from property cards, property detail pages
and the footer:

### Wishlist (`/wishlist`)

- Save or remove any of the 15 fictional listings
- Clear the complete shortlist
- Persist choices locally and restore them after refresh
- Start a comparison or pre-fill the EMI calculator from a saved property

### Comparison (`/compare`)

- Compare up to four distinct properties
- Reject a fifth until one is removed
- Compare price, location, property type, built-up area, carpet area, bedrooms,
  bathrooms, parking, amenities, price per square foot, possession date and
  construction status
- Highlight differing rows with a responsive, sticky-header table
- Persist selections locally and copy a comparison link

### EMI calculator (`/emi-calculator`)

- Inputs for property price, down payment (₹ and %), loan amount, interest rate
  and tenure
- Optional property selector that pre-fills from any listing
- Monthly EMI, principal amount, total interest and total payment
- Interactive principal/interest pie chart with tooltips
- Year-by-year repayment breakdown and a month-by-month amortization schedule
- CSV download, reset, invalid-input handling and zero-interest support
- Standard reducing-balance formula using unrounded values; only final display
  values are formatted in Indian currency

All calculations are clearly labelled estimates, not loan offers or financial
advice. Guest choices are stored only in the browser.

## Phase 08: authentication, dashboard and database

Phase 08 adds local demo authentication by default and Supabase Authentication
when configured, behind the same `AuthGateway` interface.

### Local demo mode (no keys)

- Three fictional profiles: a customer, a second customer and an admin
- Public demo password for all three: `DemoElevora!2026`
- Register, login, logout, forgot password and password reset work without
  external services
- Sessions persist across reloads in `localStorage` and an HTTP-only-style
  server cookie set by `/api/auth/session`
- Account data is namespaced per profile and never mixed with Supabase data
- Guest selections are claimed once per browser, then preserved per profile

The login page lists the demo profiles and credentials. These are intentionally
public and must never be used in production.

### Supabase mode

Set both values in `.env` to switch to Supabase Auth:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Then apply the database schema and seed:

```bash
# Supabase CLI
supabase db push
psql "$SUPABASE_DB_URL" -f supabase/seed.sql

# Or directly with psql against a Supabase-compatible database
psql "$DATABASE_URL" -f supabase/migrations/20261221190000_elevora_auth_and_inventory.sql
psql "$DATABASE_URL" -f supabase/seed.sql
```

The browser uses only the anon key. Supabase sessions are verified server-side
with `auth.getUser(token)`; no service-role key is exposed to frontend code.
When Supabase is configured, local demo profiles are disabled to keep real and
demo accounts separate.

### Data access and isolation

- `src/services/auth` implements `AuthGateway` for local demo and Supabase
- `src/services/account` implements `AccountGateway` for profile-owned data
- Guest wishlist, comparison, recently viewed, EMI and tour customizations are
  preserved on first sign-in
- While signed in, local tool changes synchronize back to the account
- Signing out restores the guest state captured at sign-in
- Demo profiles cannot read each other's account records

### Database

`supabase/migrations/20261221190000_elevora_auth_and_inventory.sql` creates all
requested tables plus `emi_calculations` and `recently_viewed`:

- `profiles`, `properties`, `property_images`, `projects`, `towers`, `floors`,
  `apartments`, `floor_plans`, `amenities`, `property_amenities`,
  `virtual_tours`, `room_hotspots`, `wishlists`, `comparisons`, `enquiries`,
  `bookings`, `interior_customizations`, `testimonials`, `notifications`
- Primary keys, foreign keys, indexes, checks and updated-at triggers
- Row Level Security for every user-owned table
- `is_admin()` and `current_user_role()` security-definer helpers
- Profile creation trigger for new Supabase Auth users
- Role escalation prevention
- `supabase/seed.sql` includes 15 properties, 16 projects, 249 apartments,
  6 floor plans, 6 tours and 297 hotspots; bookings remain empty

The Drizzle schema in `src/db/schema.ts` mirrors the relational model. The
existing healthcheck uses the same `DATABASE_URL` connection.

### Database checks

```bash
npm run test:seed   # apply migration and seed to a disposable database
npm run test:rls    # verify cross-customer and admin authorization
```

`test:rls` runs against the local PostgreSQL instance with a Supabase Auth
shim. It verifies that one customer cannot read, insert, update or delete
another customer's wishlist, comparison, enquiry, booking, interior,
EMI, recently-viewed or notification rows; that profiles are isolated; and
that admins can read all rows. The seed check confirms 15 properties, 16
projects, 249 apartments, 6 floor plans, property images and zero bookings.

These checks run against local PostgreSQL 15. They do **not** exercise a real
Supabase project, Supabase Auth email delivery, OAuth providers or hosted
Supabase backups. Those remain unrun without project credentials.

## Phase 09: bookings, contact and administration

### Contact and visits

- `/contact` connects the existing local enquiry and newsletter forms to a
  working contact page, with fictional contact details clearly labelled
- `/schedule-visit` supports physical and virtual appointments
- Full name, email, mobile, property, preferred date, available time slot,
  visitor count, visit type, message and consent are validated
- Dates use **Asia/Kolkata**, future-only windows (1–90 days) and Sunday closure
- Slot capacity is enforced at write time (three active bookings per slot)
- Duplicate active bookings for the same user, property, date and slot are
  rejected
- Rescheduling and cancellation are available from `/dashboard/bookings`
- Booking history reflects status changes made by the admin dashboard

Local demo bookings are stored on the device and clearly state that no message
was sent. Supabase bookings are stored against the authenticated user and
protected by RLS; a database trigger prevents overbooking under concurrent
writes. No emails, SMS, WhatsApp messages or calendar invitations are sent.

### Admin dashboard

The `/admin` area is available only to admin profiles (local demo admin or a
Supabase profile with `role = 'admin'`). Customers are redirected to their
normal dashboard.

- Overview cards and charts for properties, apartment availability, bookings,
  enquiries and customers
- Property CRUD with image management, model references and floor-plan
  assignment
- Project CRUD
- Apartment availability management reflected in the public 3D explorer
- Booking status management reflected in customer history
- Enquiry lead status management
- Customer profiles with wishlist, enquiry and booking counts
- Amenities, testimonials and site content management
- Search, filters and pagination across admin tables

Admin changes in local demo mode update the same Zustand store used by public
pages, so the catalogue, project pages, explorer and homepage reflect edits
immediately in that browser. Supabase mode writes to policy-protected tables.

### Database additions

`supabase/migrations/20261221200000_elevora_bookings_and_admin.sql` adds:

- Booking reference, contact, slot, visitor, type, message and rescheduling
  columns
- A partial unique index for duplicate active bookings
- A capacity-enforcing trigger with an advisory lock
- A `get_slot_availability` security-definer function that exposes only counts
- Booking indexes and updated owner/admin policies

`npm run test:rls` now also verifies slot capacity, duplicate rejection,
cross-customer booking writes and admin override. `npm run test:seed` confirms
the Phase 09 migration applies cleanly and bookings remain empty.

## Phase 10: production hardening and final polish

Phase 10 completes the 10-phase build with performance, accessibility, SEO,
security and operational checks.

### Performance and delivery

- Next.js image optimization with AVIF/WebP, responsive device sizes and
  long-lived immutable caching for local images, brochures and floor plans
- `optimizePackageImports` for Three.js, Drei, Motion, GSAP, Lucide and MapLibre
- Dynamic imports for all heavy 3D scenes and map experiences
- Route-level loading states for admin, dashboard, explorer, floor plans and
  virtual tour
- Service worker for offline-capable static pages, images and brochures, with
  an explicit offline route and a non-blocking offline indicator
- `poweredByHeader` disabled, compression enabled and React strict mode on

### Accessibility and resilience

- Skip link, semantic landmarks, visible focus, keyboard room selection,
  reduced-motion support and accessible dialogs/forms
- Branded `error.tsx` and `global-error.tsx` recovery states with references
- Branded 404 remains in place
- No dead `#` links, no real messages, no fake regulatory numbers
- Offline fallback for uncached pages and maps; local demo data still works
- Lint passes with zero warnings, including the React Hook Form compiler check

### SEO and installability

- `sitemap.xml` includes public static pages, all 15 properties and all 16
  projects
- `robots.txt` allows the public site and excludes admin, dashboard, auth and
  API routes
- Web app manifest with Elevora branding and the original SVG icon
- Canonical metadata, Open Graph, Twitter cards, `en-IN` locale and
  format detection disabled for phone/email auto-linking
- `NEXT_PUBLIC_SITE_URL` is optional for canonical production URLs

### Security headers

`next.config.ts` applies these headers to every route:

- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(self), interest-cohort=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `X-DNS-Prefetch-Control: on`

Auth cookies use `httpOnly`, `sameSite: strict`, `priority: high` and `secure`
in production. No service-role key is exposed to client code. The `/api/health`
endpoint reports service metadata and database connectivity with
`Cache-Control: no-store`.

### Validation

Phase 10 adds tests for robots, sitemap, manifest, security headers, image
optimization, offline indication, admin content synchronization and the health
endpoint. The full suite runs alongside the RLS and seed checks.

## Run locally

Requirements: Node.js 20.9+ (Node 22 LTS recommended) and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No API keys, Supabase account, paid service or
external credentials are required.

The local demo is fully static and client-side. PostgreSQL is only used by the
platform healthcheck at `GET /api/health`; copy `.env.example` to `.env` if you
want to run it locally. The project builds successfully with no `.env` file.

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

## Phase 02 homepage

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

## Local-only forms and receipts

Enquiry, site-visit and newsletter forms are validated with React Hook Form and
Zod. Valid submissions are saved to `localStorage` and produce a local-save
receipt with a reference. Nothing is transmitted to a server, developer,
broker or third party.

Wishlist and compare selections also use local browser storage. They are not
synced to an account.

## Shared property model and stable IDs

`src/types/property.ts` defines `Listing`, `Project`, `Tower`, `Floor`, `Unit`
and `Room`, plus amenities, coordinates, statuses and local receipt types.

The 15 listings in `src/data/demo-data.ts` are the single source of truth for
the homepage search, featured cards, `/properties` catalogue and property
detail pages. IDs such as
`listing-aurum-sky-1204` and `unit-aurum-sky-a-1204` remain canonical from
Phase 01 and must be reused verbatim by future Supabase seeds.

## Reusable 3D architecture

No downloaded models or external image URLs are required. The procedural
building system lives in `src/components/3d`:

- `building-specs.ts` — shared tower layouts and unit markers
- `elevora-building.tsx` — reusable tower, glass, balcony and floor geometry
- `scene-environment.tsx` — lighting, landscape, pool and trees
- `hero-camera-rig.tsx` — parallax, drag and scroll camera
- `hero-scene.tsx`, `project-scene.tsx`, `property-scene.tsx` — three uses of
  the same building geometry

Phase 03 can import `ElevoraBuilding`, `BuildingTowerSpec` and these scene
helpers instead of rebuilding the geometry.

## Project structure

```text
public/images/               Original, locally stored architectural imagery
src/
  app/                       App Router pages and global styles
  components/
    3d/                      Procedural building, scenes, floor plans and virtual tour
    animations/              GSAP, Motion and Lenis primitives
    floor-plans/             Shared 2D/3D floor-plan explorer
    forms/                   Local enquiry and newsletter forms
    home/                    Homepage sections, map and dialogs
    layout/                  Header, footer, logo and policy layout
    properties/              Property cards and preview dialog
    ui/                      Button, dialog, form and checkbox primitives
    virtual-tour/            Procedural tour, mini map and customization
  constants/                 Brand, navigation, amenities and statuses
  data/                      15 listings, project graph and editorial content
  hooks/                     Reduced-motion and hydration-safe hooks
  lib/                       Search, validation, receipts and utilities
  store/                     Zustand wishlist and compare persistence
  types/                     Shared property domain types
tests/                       Data, search, forms, navigation and footer tests
ASSET-LICENSES.md            Asset provenance and licence register
```

## Technology

Next.js 16, React 19, strict TypeScript, Tailwind CSS 4, Three.js, React Three
Fiber, Drei, GSAP, ScrollTrigger, Motion, Lenis, MapLibre GL JS, Zustand, React
Hook Form, Zod, shadcn/ui conventions, Lucide React and self-hosted fonts.
Drizzle ORM and PostgreSQL remain available only for the healthcheck.

## Accessibility and quality

- Skip link, semantic landmarks, keyboard focus and reduced-motion support
- Mobile navigation with focus trap, Escape close and focus restoration
- Accessible dialogs, tabs, forms, error messages and live result counts
- Pause controls for 3D animation and a no-WebGL static fallback
- No paid services, external model dependencies or remote image hotlinks

## Rust rebuild

`rust/` holds a full, independently runnable rebuild of this site as a single
Rust binary — server-rendered pages, the JSON APIs, the guest tools, auth, the
dashboard and the admin console — plus a hand-written browser bundle and an
optional WebGL scene bundle. It is additive: the Next.js app above is untouched
and can run side by side on another port.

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

Documentation for the rebuild:

| Document | Contents |
| --- | --- |
| `docs/rust/architecture.md` | stack, dependency policy, request lifecycle, data planes, widget contracts |
| `docs/rust/parity.md` | feature-by-feature parity matrix, intentional deltas, gaps |
| `docs/rust/testing.md` | gates, route sweep, authenticated flows, what is untested |
| `docs/rust/benchmarks.md` | measured startup, memory, latency and payload against the reference |
| `docs/rust/rollback.md` | how to revert, data locations, risks |

Measured on this repository: p95 **0.8 ms** vs 4.7 ms per page render, RSS
**1.3 MB** vs 148 MB, JS+CSS per page **104 KB** vs 2.4 MB, and the 3D bundle
(146 KB gzipped) loads only when a visitor opts in. PostgreSQL/Supabase is not
wired in the rebuild — the schema migrations are kept as the production
contract and the demo runs on a local JSON store.

## Deploying the Rust build

The rebuild is one static-ish binary plus two asset directories and a writable
data directory. It has **no runtime dependencies** (no Node, no Python, no
database, no crates to fetch), so a build machine needs only a Rust toolchain.

### 1. Build

```bash
cargo --version                 # 1.88 or newer (edition 2024)
cd rust
cargo build --release -p elevora-server
ls -l target/release/elevora-server      # ~1.7 MB, stripped
```

`cargo build` works offline: the workspace has zero third-party crates. The
WASM module, CSS and JS bundles are committed, so the server host never needs
`node` or the `wasm32-unknown-unknown` target. Regenerate them only if you edit
`rust/web/*` (see `bash build-wasm.sh`).

### 2. Ship this layout

```
/opt/elevora/
  elevora-server                     # the release binary
  public/                            # cp -r public/               (images, brochures, floor plans)
  static/                            # cp -r rust/crates/elevora-web/static/   (css, js, wasm, fonts, icon)
  data/                              # ELEVORA_DATA_DIR — writable, survives deploys
```

The catalogue (15 listings, 16 projects, 240 units, 6 plans, 94 seed records) is
compiled into the binary; only images, fonts, CSS/JS and the WASM module are read
from disk. Verified from a clean directory: `binary + public/ + static/ + data/`,
started with `cd /opt/elevora && ./elevora-server`, serves every page and asset.

Resolution rules when a path is not set explicitly:

1. `ELEVORA_ROOT` wins; otherwise the compile-time checkout path if it still has
   a `public/` directory, otherwise the current working directory.
2. Static assets come from `$ELEVORA_ROOT/rust/crates/elevora-web/static` in a
   checkout, or `$ELEVORA_ROOT/static` in the shipped layout.
3. Both roots are canonicalised at startup (the traversal guard compares
   canonical paths, and `../` requests return 404).

### 3. Configure

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Listen port, always bound to `0.0.0.0`. |
| `ELEVORA_ENV` | `production` | Label shown in `/api/health` and logs. |
| `ELEVORA_ROOT` | see above | Base for `public/`, `static/`, data. |
| `ELEVORA_PUBLIC_DIR` | `$ROOT/public` | Override the image/brochure root. |
| `ELEVORA_STATIC_DIR` | `$ROOT/static` | Override the css/js/wasm/fonts root. |
| `ELEVORA_DATA_DIR` | `$ROOT/.elevora-data` | JSON store, session secret, demo data. |
| `ELEVORA_SESSION_SECRET` | generated | Signs session cookies; 32+ random chars for multi-instance or secret-managed setups. |
| `ELEVORA_FRAME_ANCESTORS` | unset (strict) | `SAMEORIGIN` + `frame-ancestors 'self'` by default; an origin list, or `*` **only** for disposable previews. |
| `ELEVORA_LOG` | unset | Set to any value to print per-request timings. |
| `DATABASE_URL` | unset | Only inspected to report `configured`/`unavailable`; no connection is opened. |

The session secret is generated once into `$ELEVORA_DATA_DIR/session-secret`
(mode `0600`) if you do not set one, so logins survive restarts without extra
configuration. Deleting that file logs everyone out. Cookies are signed
(`HttpOnly`, `Secure`, `SameSite=strict`, 7 days) and verified before the store
is consulted, so an edited or unsigned cookie is treated as “no session”.

### 4. Run it under systemd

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

# Hardening: the process only needs to read its assets and write its data dir.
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

### 5. Terminate TLS in front of it

The binary speaks HTTP/1.1 only (one request per connection, `Connection:
close`) and does **not** do TLS. Cookies are marked `Secure`, so serve it over
HTTPS — on plain HTTP the browser will not send the session cookie back.

Caddy (automatic certificates, gzip/zstd):

```caddyfile
elevora.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

nginx:

```nginx
server {
    listen 443 ssl http2;
    server_name elevora.example.com;
    # ssl_certificate / ssl_certificate_key ...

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

Do **not** set `ELEVORA_FRAME_ANCESTORS` in production. It exists so a hosted
preview shell can embed the app; leaving it unset keeps clickjacking protection
(`X-Frame-Options: SAMEORIGIN`).

### 6. Docker (optional)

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
ENV PORT=3000 \
    ELEVORA_ENV=production \
    ELEVORA_DATA_DIR=/data
EXPOSE 3000
VOLUME ["/data"]
CMD ["/app/elevora-server"]
```

```bash
docker build -t elevora-rust .
docker run -d --name elevora -p 3000:3000 -v elevora-data:/data elevora-rust
```

Use your orchestrator’s HTTP check against `/` (200). Do not use `/api/health`
as a readiness probe: it intentionally answers **503** while no database is
wired, and reports `"database": "unavailable"` rather than pretending.

### 7. Smoke-test a deployment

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

### 8. Operational limits (read before exposing this publicly)

- **Single instance.** Demo accounts, bookings, enquiries and admin overrides
  live in one JSON file; sessions are signed with one secret. Two replicas would
  diverge. The file is written atomically (`tmp` + `rename`) under a mutex, so a
  crash cannot half-write it, but there is no cross-process locking.
- **Demo-grade auth.** Passwords are salted SHA-256 (the reference’s scheme), not
  Argon2/bcrypt. There is no rate limiting, no email delivery, and password-reset
  tokens are printed to the server log.
- **No database.** The Postgres/Supabase path is not implemented; migrations stay
  in the repository as the production contract (see `docs/rust/parity.md`). The
  architecture document describes the intended SQLx/Leptos/Axum swap.
- **Backups.** Copy `$ELEVORA_DATA_DIR` (one JSON file + the session secret).
  Losing the secret only invalidates sessions; losing the JSON loses demo data.

## Licence and asset provenance

See [ASSET-LICENSES.md](./ASSET-LICENSES.md) for the complete register of
original assets, fonts, icons, libraries, and the OpenStreetMap map data
attribution. No paid or unlicensed media is used.

## Scope boundaries

This phase changes website code, assets, tests and local documentation only.
It does not add CI/CD pipelines, infrastructure configuration, deployment
credentials or Supabase migrations.

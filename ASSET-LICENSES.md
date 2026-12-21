# Asset & Third-Party Licences

Elevora Phase 01 and Phase 02 use original, locally stored assets and
open-source software. No stock photography, paid media, downloaded 3D models,
remote image hotlinks, API keys or paid services are required.

## Original visual assets

All raster images below were generated specifically for this project on
**21 December 2026** using the platform's `generate_image` tool. They are
original assets created for Elevora; no third-party source photograph, logo,
watermark or trademark was supplied or requested. Prompts described fictional
Hyderabad architecture and explicitly excluded text, logos and watermarks.
The properties depicted are fictional and are not photographs of real homes.

| File | Purpose | Source |
| --- | --- | --- |
| `public/images/hero-elevora.jpg` | Home hero poster and Phase 01 hero | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-aurum.jpg` | Fictional Aurum Sky Residences | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-courtyard.jpg` | Fictional Courtyard Villas | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-ivory.jpg` | Fictional Ivory Crest penthouse | Original Elevora asset, generated 2026-12-21 |
| `public/images/about-elevora.jpg` | Architectural material study | Original Elevora asset, generated 2026-12-21 |
| `public/images/residences/meridian-kokapet.jpg` | Fictional Meridian Residences | Original Elevora asset, generated 2026-12-21 |
| `public/images/residences/verde-narsingi.jpg` | Fictional Verde Villas | Original Elevora asset, generated 2026-12-21 |
| `public/images/residences/skyline-financial-district.jpg` | Fictional Skyline Crest | Original Elevora asset, generated 2026-12-21 |
| `public/images/residences/eden-shamirpet.jpg` | Fictional Eden Gardens | Original Elevora asset, generated 2026-12-21 |
| `public/images/residences/atelier-hitec-city.jpg` | Fictional Atelier Offices | Original Elevora asset, generated 2026-12-21 |
| `src/components/layout/logo.tsx` | Elevora arch-and-E logo | Original SVG drawn in code for Elevora |
| `src/app/icon.svg` | Favicon | Original SVG drawn in code for Elevora |

Images are reused as editorial illustrations in galleries and cards. Alt text
identifies fictional scenes and no image depicts an actual property for sale.

## Procedural 3D assets

All 3D geometry and materials are original code-generated assets. No Poly
Haven, ambientCG, BlenderKit, Sketchfab or other third-party model, HDR map,
texture, environment or panorama is downloaded or embedded.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/components/3d/elevora-building.tsx` | Original Elevora procedural tower, slabs, glass, balconies, fins, planters and roof | Project-owned original code |
| `src/components/3d/scene-environment.tsx` | Original procedural trees, hedges, pool, loungers, lighting and landscape | Project-owned original code |
| `src/components/3d/building-specs.ts` | Original tower layout specifications | Project-owned original code |
| Concept floor plans in `unit-dialogs.tsx` | Original SVG generated from fictional room data | Project-owned original code |
| Schematic fallback map | Original SVG road network and markers | Project-owned original code |

## Fonts

Fonts are self-hosted through npm packages, so the site makes no request to
Google Fonts or any other font CDN.

| Font | Package | Licence | Source |
| --- | --- | --- |
| Cormorant Garamond (400–700) | `@fontsource/cormorant-garamond` | SIL Open Font License 1.1 | https://github.com/google/fonts/tree/main/ofl/cormorantgaramond |
| Inter (400–600) | `@fontsource/inter` | SIL Open Font License 1.1 | https://github.com/rsms/inter |

## Icons and interface primitives

| Asset | Licence | Source |
| --- | --- | --- |
| Lucide React icons (`lucide-react`) | ISC | https://lucide.dev |
| shadcn/ui component conventions | MIT | https://ui.shadcn.com |
| Radix UI Slot, Dialog, Label and Checkbox | MIT | https://www.radix-ui.com |
| `class-variance-authority`, `clsx`, `tailwind-merge` | MIT / Apache-2.0 as published by each package | https://github.com/joe-bell/cva, https://github.com/lukeed/clsx, https://github.com/dcastil/tailwind-merge |

The shadcn/ui primitives are adapted to the Elevora palette and typography.

## 3D, animation, maps and application libraries

All packages are open source and installed locally from npm. Licence texts are
retained in each package's installed directory.

| Library | Licence | Source |
| --- | --- | --- |
| Three.js (`three`) | MIT | https://threejs.org |
| React Three Fiber (`@react-three/fiber`) | MIT | https://github.com/pmndrs/react-three-fiber |
| Drei (`@react-three/drei`) | MIT | https://github.com/pmndrs/drei |
| GSAP (`gsap`) | GSAP Standard “No Charge” Licence | https://gsap.com/standard-license |
| Motion (`motion`) | MIT | https://motion.dev |
| Lenis (`lenis`) | MIT | https://github.com/darkroomengineering/lenis |
| MapLibre GL JS (`maplibre-gl`) | BSD 3-Clause | https://maplibre.org |
| Zustand (`zustand`) | MIT | https://github.com/pmndrs/zustand |
| React Hook Form (`react-hook-form`) | MIT | https://react-hook-form.com |
| Zod (`zod`) | MIT | https://zod.dev |
| Next.js, React, Tailwind CSS | MIT | https://nextjs.org, https://react.dev, https://tailwindcss.com |

GSAP is used only in its freely available form; no Club GSAP plugins or paid
features are installed.

## Map data

The optional live map uses MapLibre GL JS with the public OpenStreetMap raster
tile service:

- **Data:** © OpenStreetMap contributors
- **Licence:** Open Data Commons Open Database License (ODbL) 1.0
- **Attribution and tile usage:** https://www.openstreetmap.org/copyright and
  https://operations.osmfoundation.org/policies/tiles/
- **Purpose:** demonstration only, with sample markers and no routing

Attribution is shown in the map control and below the map. The tile service is
free-compatible but not guaranteed; if it fails or WebGL is unavailable, the
site automatically uses the original schematic map with identical sample data.
No API key is required.

## Phase 03 masterplan assets

The Sky Gardens explorer uses additional original procedural geometry. No new
raster images or third-party models were downloaded.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/components/3d/development-masterplan.tsx` | Original Elevora instanced towers, apartments, balconies, roads, parking, clubhouse, pool, pathways, lighting and landscaping | Project-owned original code |
| `src/components/3d/explorer-scene.tsx` | Original camera presets and interactive scene composition | Project-owned original code |
| `src/components/3d/explorer-canvas.tsx` | Original poster/WebGL fallback presentation | Project-owned original code |
| `src/data/inventory.ts` | Original deterministic fictional inventory generator and availability logic | Project-owned original code |

The 3D towers reuse the Phase 02 `SceneEnvironment`, shared types,
`BuildingTowerSpec` conventions, original scene materials and procedural
landscaping approach. The masterplan adds instancing for repeated apartment,
slab, balcony, parking and lighting elements. All project pages reuse the
original locally stored images listed above.

## Phase 04 property catalogue assets

Phase 04 adds generated property documents and schematic master plans. They
are produced locally by `scripts/generate-listing-assets.mjs` from the fictional
listing data and contain no third-party content.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `public/brochures/elevora-{slug}.pdf` (15 files) | Original Elevora PDF generator, `scripts/generate-listing-assets.mjs` | Project-owned original documents; fictional demonstration content |
| `public/floor-plans/elevora-{slug}-master-plan.svg` (15 files) | Original Elevora SVG generator, `scripts/generate-listing-assets.mjs` | Project-owned original schematics; not approved or to scale |
| `src/app/properties`, `src/components/properties`, `src/lib/property-catalogue.ts`, `src/lib/emi.ts` | Original Elevora catalogue, filter, gallery, map fallback and EMI code | Project-owned original code |

The brochures are valid PDF 1.4 files generated without a third-party PDF
library. They are served directly from the local `public` directory using
native download links. The master plans are original vector drawings with
fictional titles, schematic blocks, planting, roads and water features. They
are not architectural, sanctioned or survey drawings.

## Phase 05 dimensioned floor-plan assets

All Phase 05 plans are original procedural assets generated from the
`src/data/floor-plans.ts` room model. No external drawings, CAD files, fonts,
textures or furniture models are used.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/data/floor-plans.ts` | Original dimensioned room rectangles for six layouts | Project-owned original code and data |
| `src/components/floor-plans/floor-plan-2d.tsx` | Original SVG renderer, dimensions, room labels and 2D furniture symbols | Project-owned original code |
| `src/components/3d/floor-plan-3d.tsx` | Original Three.js walls, floors, lighting and procedural furniture | Project-owned original code |
| `src/lib/floor-plan-geometry.ts` | Original shared 2D/3D coordinate derivation | Project-owned original code |
| Lucide icons in the plan UI | ISC, as listed above | https://lucide.dev |

The 2D furniture symbols are simple SVG shapes drawn in code. The 3D furniture
is procedural boxes, cylinders and materials created in Three.js. Both are
driven by the same room model and are fictional design illustrations, not
construction documents, measured surveys or approved plans.

The catalogue reuses existing original raster images. It does not add stock
photography, remote image URLs, external map imagery, fake registration
numbers or real contact details.

## Phase 06 procedural virtual tour assets

All Phase 06 imagery is generated at runtime from code. No panoramic
photograph, HDRI, external texture, 3D model or paid asset is used or implied.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/components/3d/virtual-tour-scene.tsx` | Original 360° interior camera, room shell, hotspots and transitions | Project-owned original code |
| `src/components/3d/interior-furniture.tsx` | Original procedural furniture with Modern, Contemporary, Minimalist and Luxury material variants | Project-owned original code |
| `src/components/3d/tour-lighting.tsx` | Original morning, afternoon, sunset and night lighting rigs | Project-owned original code |
| `src/lib/procedural-materials.ts` | Original canvas-generated marble, wood, granite and ceramic textures | Project-owned original code |
| `src/lib/virtual-tour-rooms.ts` | Original room graph, hotspots, labels and cost model | Project-owned original code |

The tour reuses the Phase 05 room coordinates and wall/floor geometry. It does
not present ordinary flat photographs as 360° panoramas. All customization
rates are illustrative and explicitly labelled as such.

## Phase 07 guest-tool assets

Phase 07 adds original application code and no third-party visual assets.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/components/emi/emi-calculator-panel.tsx` | Original EMI calculator, SVG pie chart and schedules | Project-owned original code |
| `src/lib/emi.ts` | Original reducing-balance, amortization and yearly repayment logic | Project-owned original code |
| `src/lib/compare.ts` | Original comparison rows and difference detection | Project-owned original code |
| `src/app/wishlist`, `src/app/compare`, `src/app/emi-calculator` | Original guest-tool pages | Project-owned original code |

The pie chart, comparison highlighting, tables and all data are generated in
code. No chart library, external dataset, lender branding or copyrighted
financial material is used. Calculations are illustrative estimates.

## Phase 08 authentication and database assets

Phase 08 adds original application code, SQL migrations, seed data and
procedural local demo profiles. No third-party visual assets, stock photos or
paid authentication service is required for local demo mode.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/services/auth/*`, `src/services/account/*` | Original local and Supabase gateway implementations | Project-owned original code |
| `supabase/migrations/*.sql` | Original schema, indexes, triggers and RLS policies | Project-owned original SQL |
| `supabase/seed.sql` | Generated from the fictional Elevora dataset | Project-owned original data |
| `src/db/schema.ts` | Original Drizzle schema mirroring the migration | Project-owned original code |
| Demo profiles | Fictional names, emails and credentials | Project-owned fictional data |

| Library | Licence | Source |
| --- | --- | --- |
| Supabase JS (`@supabase/supabase-js`) | MIT | https://github.com/supabase/supabase-js |
| Supabase SSR (`@supabase/ssr`) | MIT | https://github.com/supabase/supabase-js |

Supabase is optional. The local demo uses Web Crypto SHA-256 hashes with
per-profile salts for demonstration only; it is not presented as production
credential storage. No service-role key or privileged database credential is
exposed to frontend code.

## Phase 09 booking and admin assets

Phase 09 adds original application code, scheduling utilities, booking
workflows and admin tooling. No third-party media, charting, calendar or
messaging service is used.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `src/components/booking/*` | Original booking form and confirmation UI | Project-owned original code |
| `src/components/admin/*` | Original admin dashboard, tables, charts and CRUD interfaces | Project-owned original code |
| `src/lib/booking-schedule.ts` | Original Asia/Kolkata scheduling and slot logic | Project-owned original code |
| `src/services/booking/*` | Original local and Supabase booking gateways | Project-owned original code |
| `src/services/admin/*` | Original local and Supabase admin gateways | Project-owned original code |
| `supabase/migrations/20261221200000_elevora_bookings_and_admin.sql` | Original booking capacity, uniqueness and availability SQL | Project-owned original SQL |

Charts are drawn with SVG in `src/components/admin/admin-charts.tsx`; no chart
library is used. All booking references, customer details and appointment
slots are fictional. No real SMS, email, WhatsApp or calendar invitations are
sent.

## Phase 10 production assets

Phase 10 adds original application configuration, service-worker code and
metadata routes. No third-party assets, fonts, trackers or paid monitoring
services are introduced.

| Asset | Source | Licence / attribution |
| --- | --- | --- |
| `public/sw.js` | Original Elevora service worker | Project-owned original code |
| `src/app/sitemap.ts`, `robots.ts`, `manifest.ts` | Original metadata routes | Project-owned original code |
| `src/app/error.tsx`, `global-error.tsx`, `src/app/offline` | Original recovery UI | Project-owned original code |
| `next.config.ts` | Original security/caching configuration | Project-owned original code |

The offline cache contains only local Elevora assets. It does not cache
third-party map tiles or API requests, and it does not cache authenticated API
responses. No analytics, advertising or error-reporting service is enabled.

## Models, brochures and future assets

No GLB/glTF models, panoramas, HDR environment maps or texture maps are
included in Phases 01–10. Those directories will be introduced only if future
work requires them, with their own licence records. PDF brochures are now
included and documented above.

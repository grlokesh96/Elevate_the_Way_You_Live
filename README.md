# Elevora

**Elevate the Way You Live.**

Elevora is a fictional luxury real estate website for Hyderabad, India. This
repository contains the Phase 01 foundation plus **Phase 02 of 10**: an
interactive 3D homepage, 12 demo listings, in-page property search, local-only
enquiry receipts, a procedural featured project, amenities, a free-compatible
map, and the full editorial homepage.

> **Demonstration only.** Every residence, project, tower, floor, unit, room,
> price, dimension, image, testimonial and contact detail is fictional. Nothing
> on the site is a real property listing, offer or investment recommendation.

## Routes

| Route | Status |
| --- | --- |
| `/` | Interactive 3D homepage, 12-listing search, featured properties, project showcase, amenities, map, gallery, FAQ and local forms |
| `/about` | Brand story and design principles |
| `/privacy-policy` | Clearly marked draft privacy policy |
| `/terms` | Clearly marked draft terms of use |
| `/projects` | Project index with search and category filtering |
| `/projects/[slug]` | Project detail pages for all 13 fictional developments |
| `/explore-3d` | Full interactive 240-home, three-tower 3D explorer |
| Any unknown URL | Branded 404 page with working recovery links |

Future routes — Properties, Virtual Tour, Contact Us, Wishlist, Login and
Schedule a Visit — remain hidden until their pages work. Homepage calls to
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
- **Search:** 12 fictional listings filtered by text, location, type, budget,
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

The 12 listings in `src/data/demo-data.ts` are the single source of truth for
the homepage search, featured cards and future property routes. IDs such as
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
    3d/                      Procedural building, scenes and WebGL detection
    animations/              GSAP, Motion and Lenis primitives
    forms/                   Local enquiry and newsletter forms
    home/                    Homepage sections, map and dialogs
    layout/                  Header, footer, logo and policy layout
    properties/              Property cards and preview dialog
    ui/                      Button, dialog, form and checkbox primitives
  constants/                 Brand, navigation, amenities and statuses
  data/                      12 listings, project graph and editorial content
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

## Licence and asset provenance

See [ASSET-LICENSES.md](./ASSET-LICENSES.md) for the complete register of
original assets, fonts, icons, libraries, and the OpenStreetMap map data
attribution. No paid or unlicensed media is used.

## Scope boundaries

This phase changes website code, assets, tests and local documentation only.
It does not add CI/CD pipelines, infrastructure configuration, deployment
credentials or Supabase migrations.

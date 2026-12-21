# Elevora

**Elevate the Way You Live.**

Elevora is a fictional luxury real estate website for Hyderabad, India. This
repository contains **Phase 01 of 10**: the brand foundation, responsive
navigation shell, shared property data model, a working home page, an about
page, and clearly marked draft legal pages.

> **Demonstration only.** Every residence, project, tower, floor, unit, room,
> price, dimension, image and contact detail is fictional. Nothing on the site
> is a real property listing, offer or investment recommendation.

## Phase 01 routes

| Route | Status |
| --- | --- |
| `/` | Working home page with a fictional demonstration collection |
| `/about` | Working brand story and design principles |
| `/privacy-policy` | Clearly marked draft privacy policy |
| `/terms` | Clearly marked draft terms of use |
| Any unknown URL | Branded 404 page with working recovery links |

Future navigation destinations — Properties, Projects, Virtual Tour, Contact
Us, Wishlist, Login and Schedule a Visit — are intentionally **hidden** until
their pages work. The `View Residences` calls to action link to the working
`/#residences` section on the home page. No visible control is a dead `#` link.

## Run locally

Requirements: Node.js 20.9+ (Node 22 LTS recommended) and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No API keys, Supabase account, paid service or
external credentials are required.

The local demo is fully static. PostgreSQL is only used by the existing
platform healthcheck at `GET /api/health`; to enable it locally, copy
`.env.example` to `.env` and point `DATABASE_URL` at a local PostgreSQL
instance.

```bash
cp .env.example .env   # optional, only needed for /api/health
```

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

## Technology

- Next.js 16 App Router, React 19 and strict TypeScript
- Tailwind CSS 4 with the Elevora colour and typography tokens
- shadcn/ui conventions and Lucide React icons
- Self-hosted Cormorant Garamond and Inter fonts
- Vitest, Testing Library and jsdom for tests
- Drizzle ORM and PostgreSQL retained for the platform healthcheck

Three.js, React Three Fiber, GSAP, Lenis, Motion, Zustand, Photo Sphere Viewer,
MapLibre, Supabase, React Hook Form and Zod remain candidates for later phases
where their features are needed. They are not installed in Phase 01, keeping the
foundation lean and the local demo free of external dependencies.

## Shared property model and stable IDs

`src/types/property.ts` defines `Listing`, `Project`, `Tower`, `Floor`, `Unit`
and `Room`, plus supporting category, status, location and image types.

All entities use deterministic string IDs such as
`listing-aurum-sky-1204` and `unit-aurum-sky-a-1204`. Demo records in
`src/data/demo-data.ts` are canonical: a future `supabase/seed.sql` must reuse
these exact IDs, and Supabase queries must map rows back into the same shared
types. This keeps relationships stable when the data source changes from the
local demo to Supabase.

All demo records are marked `isDemo: true`. Prices are stored as integer Indian
Rupees (`priceInr`) and areas as square feet (`areaSqft`). Formatting helpers
live in `src/lib/utils.ts`.

## Project structure

```text
public/
  images/                 Original, locally stored architectural imagery
src/
  app/                    App Router pages, metadata, icon and global styles
    about/
    privacy-policy/
    terms/
  components/
    layout/               Header, footer, logo, containers and policy layout
    properties/           Demonstration listing presentation
    ui/                   shadcn/ui button primitive
  constants/              Brand, navigation and category definitions
  data/                   Fictional demo data and selectors
  lib/                    Shared utilities and INR/sq-ft formatting
  types/                  Shared property domain types
tests/                    Data integrity, navigation and footer tests
ASSET-LICENSES.md         Asset provenance and licence register
```

Feature folders such as `components/3d`, `features`, `hooks`, `services`,
`store`, `supabase` and `tests` will be introduced only when the phase that
needs them is implemented.

## Accessibility and quality

- Skip link, semantic landmarks and one `main` landmark per page
- Visible champagne-gold keyboard focus treatment
- Mobile menu with `aria-expanded`, `aria-controls`, Escape to close, focus
  restoration and a keyboard focus trap
- Responsive layouts and reduced-motion support
- Locally hosted fonts and images, with no third-party runtime requests
- Branded not-found handling for unknown URLs

## Licence and asset provenance

See [ASSET-LICENSES.md](./ASSET-LICENSES.md) for the full register of original
assets, fonts, icons and interface primitives. No paid or unlicensed media is
used.

## Scope boundaries

This phase changes website code, assets, tests and local documentation only.
It does not add CI/CD pipelines, infrastructure configuration, deployment
credentials or Supabase migrations.
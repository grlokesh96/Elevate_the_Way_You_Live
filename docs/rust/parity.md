# Parity report — Rust rebuild vs. the Next.js reference

Both implementations are in this repository and both run. Parity below means
**same user-visible behaviour, same copy and same design language**, verified by
the stated evidence — not a claim that the code is a line-by-line port.

Legend: ✅ parity · 🟡 partial (works, knowingly narrower) · ⛔ gap (not built)

Evidence keys: `T` = Rust unit test, `R` = router test, `C` = manual curl check
against the running binary, `F` = deterministic fixture from the reference data.

## Routes and screens

| Screen / route | Rust destination | Evidence | Status |
| --- | --- | --- | --- |
| `/` home | `pages/home.rs` | C (111 KB, h1 “Elevate the Way You Live.”), T (format/money) | ✅ |
| `/properties` + search/filter/sort/view/page | `pages/properties.rs`, `elevora-core::search` | C (query `q`/`sort`/`view`/`page` honoured), T (4 search tests), F (15 listings) | ✅ |
| `/properties/[slug]` detail | `pages/properties.rs::detail` | C (51 KB), F (`listingDetails` 15), T (inventory/price) | ✅ |
| `/projects`, `/projects/[slug]` | `pages/projects.rs` | C (40 KB / 21 KB), F (16 projects) | ✅ |
| `/explore-3d` tower/floor/unit selection | `pages/explore.rs`, `elevora-core::explorer`, `web/scene.ts` | C (`?tower=A&floor=12&unit=A-12-03`), T (`price_for`, hashing), F (21 towers, 240 units) | ✅ logic · 🟡 visuals |
| `/floor-plans` | `pages/floor_plans.rs` | C, F (6 plans incl. SVGs from `public/floor-plans`) | ✅ |
| `/virtual-tour` rooms, hotspots, preferences | `pages/virtual_tour.rs`, `web/tour.ts` | C, T (tour defaults/estimate), F (46 rooms) | ✅ logic · 🟡 visuals |
| `/emi-calculator` + schedule CSV | `pages/tools.rs`, `elevora-core::emi`, `elevora-wasm`, `/api/emi`, `/api/emi/schedule.csv` | C (JSON 200, CSV 200 14 KB), T (5 EMI tests), WASM test | ✅ |
| `/wishlist` | `pages/tools.rs::wishlist`, guest store + transfer | C (SSR after transfer), R | ✅ |
| `/compare` (cap 4) | `pages/tools.rs::compare`, `core::guest` | T (`MAX_COMPARE_ITEMS`), C | ✅ |
| `/schedule-visit` booking | `pages/misc.rs`, `core::booking`, `Store::create_booking` | C (created `ELV-B-20261226-000001`), T (capacity, Sundays, slots, duplicate) | ✅ |
| `/contact` enquiry (consent required) | `pages/misc.rs`, `Store::create_enquiry` | C, T (consent validation) | ✅ |
| `/about`, `/privacy-policy`, `/terms` | `pages/misc.rs` | C (h1 copy matched) | ✅ |
| `/login`, `/register`, `/forgot-password` | `pages/account.rs`, `core::auth` | C (303 + `HttpOnly` cookie, invalid 400), T (hash/salt/policy/token) | ✅ |
| `/dashboard`, `/dashboard/bookings`, `/dashboard/settings` | `pages/account.rs`, `Store` | C (auth-gated 303 → login, 200 after login; cancel/reschedule tested) | ✅ |
| `/admin` + 7 sub-screens + mutations | `pages/admin.rs`, `Store::*` | C (customer → 303/403; admin 200), R (403 for customer POST) | ✅ |
| `/offline`, 404, 500 | `document.rs`, `http::write_response` | C (`/offline` 200, `/nonexistent-page` 404 branded) | ✅ |
| `robots.txt`, `sitemap.xml`, `manifest.webmanifest`, `sw.js` | router | C (121 B, 4.5 KB, 370 B, 2.1 KB) | ✅ |
| Redirects (protected routes, `next=` safety) | router | R (`next` only same-origin paths) | ✅ (307→303 intentional) |

## Cross-cutting behaviour

| Concern | Evidence | Status |
| --- | --- | --- |
| Guest collections (`elevora-local-collection`, recently viewed, tour preferences) | `static/elevora.js` uses the reference keys/envelope; C via SSR after transfer | ✅ |
| Guest → account transfer, once per category | C (`{"claimed":["collection","recently-viewed"]}`), T | ✅ |
| Session authority from the server store (role cannot be forged) | R (403), T (auth) | ✅ |
| Security headers + self-only CSP | C (all six headers verified on `/login`) | ✅ |
| Branding, tokens, fonts, keyframes | same `app.css` tokens, same woff2 files | ✅ |
| Accessibility: skip link, landmarks, focus styles, `aria-*` (59 on home) | C | ✅ baseline · 🟡 not axe-audited |
| Images/brochures/floor-plan SVGs | served byte-identically from `public/` | ✅ |
| PWA offline shell | reference `sw.js` precache served and registered | ✅ |
| **3D visual fidelity** | hand-built Three.js scenes, same interaction model and status/selection semantics; materials are procedural rather than authored GLTF | 🟡 **knowingly simplified** |
| **Map** | schematic SVG schematic (dependency-free, offline-safe); MapLibre adapter not wired | 🟡 **partial — MapLibre interactions are a gap** |
| **Image optimisation** | files served as-is (no `next/image` responsive variants / AVIF) | 🟡 |
| **PostgreSQL / Supabase / RLS** | schema migrations preserved as contract; demo runs on local JSON store; `/api/health` reports `database: unavailable` (503) instead of faking a connection | ⛔ **gap** |
| Email, SMS, push notifications | none in either build; reset token logged | ✅ (no regression) |
| Infrastructure, deployment, CI | unchanged; not in scope | ✅ n/a |

## Behavioural deltas that are intentional

1. Redirects use **303 See Other** where Next used 307 for post-login navigation
   (same destination, safer for form resubmission).
2. Pages carry a small `application/json` page-data script instead of an RSC
   payload; the visual markup is unaffected.
3. Static assets have content-hashed cache busting via query strings rather than
   Next’s immutable hashed filenames.
4. `/api/health` returns 503 without a database rather than reporting a pool it
   does not have.

## Not verified in this sandbox (and why)

No browser engine is available (no Playwright/Chrome), so the following were
**not** measured: real WebGL frame rates, visual diffing against the reference,
LCP/CLS/INP, and click-through of the 3D widgets. The widget modules are
type-checked, bundled and load-tested at the HTTP level only. Treat 3D and map
visual parity as unproven rather than proven.

## How to re-check

```bash
# reference
npm ci && npm run build && PORT=3400 npm run start
# rebuild
cd rust && cargo run --release -p elevora-server     # PORT=3000
# compare any route
curl -s localhost:3400/properties | wc -c ; curl -s localhost:3000/properties | wc -c
```

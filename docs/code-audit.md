# Code audit — unwanted / dead code

Date: 2026-12-26 · Branch: `arena/c28f770b-elevate-the-way-you-live`
Method: `eslint`, `tsc --noUnusedLocals --noUnusedParameters`, full Vitest
suite, import/export graph scan, dependency & asset reference scan.
**Nothing below was deleted by this audit** (except the README change noted
in §5) — each item is a recommendation for your decision.

## Verdict: the codebase is healthy

- ✅ `npm run lint` — passes, zero warnings
- ✅ `npm test` — **104/104 tests pass** (17 files)
- ✅ No `TODO`/`FIXME`/`HACK`, no `debugger`, no `any`, no `@ts-ignore`
- ✅ Only 2 `console.error` calls, both legitimate error boundaries
- ✅ No secrets committed (demo password is intentional & public)
- ✅ No duplicate images (all hashes unique), no commented-out code blocks

The unwanted code that does exist is small and safe to remove.

---

## P1 — Safe to delete now (no behaviour change)

### 1. 39 unused imports / variables (found by `tsc` strict-unused)

`tsconfig.json` has `noUnusedLocals` **off**, which is why lint stayed green.
All 39 are dead on arrival:

| File | Unused |
| --- | --- |
| `src/app/about/page.tsx` | `SITE` |
| `src/app/properties/[slug]/property-detail-client.tsx` | `Box`, `CalendarDays`, `PROPERTY_CATEGORY_LABELS` |
| `src/components/3d/development-masterplan.tsx` | type `CameraView` |
| `src/components/3d/floor-plan-3d.tsx` | `WALL_HEIGHT`, `WALL_THICKNESS` |
| `src/components/3d/interior-furniture.tsx` | `wood`, `fabric`, `lightFabric` |
| `src/components/3d/virtual-tour-scene.tsx` | `FLOOR_PLAN_WALL_THICKNESS` (+ see §3 props) |
| `src/components/admin/admin-content.tsx` | type `AmenityId` |
| `src/components/admin/admin-properties.tsx` | `cn` |
| `src/components/explorer/explorer-client.tsx` | `SectionHeading` |
| `src/components/floor-plans/floor-plan-2d.tsx` | `Toilet` |
| `src/components/forms/enquiry-form.tsx` | `auth` |
| `src/components/home/featured-project.tsx` | `ChevronLeft` |
| `src/components/home/property-search-section.tsx` | `current` |
| `src/components/home/unit-dialogs.tsx` | `useEffect` |
| `src/components/virtual-tour/virtual-tour-experience.tsx` | type `VirtualTourPreferences` |
| `src/db/schema.ts` | `check` |
| `src/lib/explorer-selection.ts` | `isCameraView` |
| `src/services/account/supabase-account.ts` | `mapBooking` |
| `src/services/admin/local-admin.ts` | `DEMO_PROFILE_SEEDS` |
| `src/services/admin/supabase-admin.ts` | type `Booking` |
| `src/services/auth/local-auth.ts` | types `AuthResult`, `ProfileUpdateInput`, `SignInInput`, `SignUpInput` |
| `src/store/use-explorer-store.ts` | `get` |
| `scripts/generate-seed.ts` | `INVENTORY_PROJECT_ID` |
| `tests/*` (5) | `act`, `within` ×2, `vi` ×2 |

### 2. Truly dead files / components / functions (referenced nowhere)

| Item | Location |
| --- | --- |
| `listing-card.tsx` (205 B backwards-compat alias) | `src/components/properties/` |
| `GsapReveal` component | `src/components/animations/gsap-primitives.tsx:96` |
| `DialogCloseButton` component | `src/components/home/unit-dialogs.tsx:387` |
| `CloseButton` component | `src/components/admin/admin-primitives.tsx:232` |
| `applyGuestCollectionToStores` | `src/lib/account-sync.ts` |
| `formatKolkataTimestamp`, `getAmenitiesLabel`, `parseComparisonIds` | `src/lib/booking-schedule.ts`, `src/lib/compare.ts` |
| `requestGeneralEnquiry` | `src/lib/enquiry-events.ts` |
| `getTowerSelectionCount`, `cycleCameraView` | `src/lib/explorer-selection.ts`, `src/store/use-explorer-store.ts` |
| `getFloorPlanUrlState` | `src/lib/floor-plan-selection.ts` |
| `getListingPath`, `getListingTitle`, `getListingDetailBySlug` | `src/lib/property-catalogue.ts`, `src/data/listing-details.ts` |
| `getServerProfile` | `src/lib/server/auth.ts:108` |
| `formatTourRoomName`, `subscribeToLocalBookings` | `src/lib/virtual-tour-rooms.ts`, `src/services/booking/local-booking.ts` |
| `usePublicProperties/Projects/InventoryUnits/Content` (4 hooks) | `src/store/use-admin-data-store.ts` |
| `isPointInRoom`, `getRoomById` | `src/types/floor-plan.ts` |
| `DEMO_SESSION_NOTICE`, `TOOL_NAV_LINKS` | `src/constants/auth.ts`, `src/constants/site.ts` |
| `log_line` (`#[allow(dead_code)]`) | `rust/crates/elevora-server/src/main.rs:397` — delete it or wire it to `ELEVORA_LOG` |

> ⚠️ Spot-check before deleting the functions: a few may be intended public
> API for future phases. The 104-test suite will catch accidental breakage.

### 3. Unused npm dependencies

| Dependency | Evidence | Action |
| --- | --- | --- |
| `@supabase/ssr` | 0 imports (auth uses `@supabase/supabase-js` directly) | Remove |
| `dotenv` | 0 imports (Next loads `.env` natively) | Remove |
| `drizzle-kit` (dev) | No npm script uses it; `drizzle.config.json` is manual-only | Remove, or add a `db:*` script |

**Not unused** (checked): `@fontsource/*` (imported in `globals.css`),
`@types/*` (tooling), `react-dom` (peer required by Next). Keep all.

---

## P2 — Decide: bigger structural duplication

These are intentional today, but they are the largest “unwanted code”
candidates if your plans change:

1. **Two complete implementations of the same site**
   Next.js app (`src/`, ~36k lines) **and** Rust rebuild (`rust/`, ~15k lines
   Rust + 633 lines web TS). If you only deploy one, the other is pure
   overhead. *Decision needed: keep both (parity project) or drop one.*
2. **Same catalogue stored 3 times** — TypeScript data in `src/data/` is the
   source of truth, then generated into `supabase/seed.sql` (280 KB) and
   `rust/fixtures/*.json` (~700 KB). Generated-but-committed is deliberate
   (offline deploys), but the regeneration workflow is **not wired up**:
   neither `scripts/generate-seed.ts` nor `rust/fixtures/export-fixtures.ts`
   has an npm script, and `tsx` is not a devDependency. *Fix: add
   `"seed:generate"` / fixture script + `tsx`, or document `npx tsx …`.*
3. **DB layer is almost unused at runtime** — `src/db/` (incl. 523-line
   schema), `drizzle-orm`, `pg`, `drizzle.config.json` are exercised only by
   `GET /api/health`. Keep *as a whole* if Supabase/Postgres is on the
   roadmap; remove *as a whole* if not. (The many “unused” exports in
   `schema.ts` are **not** dead — they define the database tables.)
4. **Generated files committed on purpose** — 15 brochures + 15 floor-plan
   SVGs in `public/` (referenced dynamically by slug — verified alive) and
   Rust static bundles (`elevora-3d.js` 572 KB, CSS, WASM). Keep for
   offline/no-node deploys, or generate at build time to slim the repo.

## P3 — Cosmetic only (optional, low value)

- **56 exports are used only inside their own file** (the `export` keyword is
  unnecessary, the code itself is alive) — e.g. `EmiPieChart`,
  `LocalReceiptCard`, most `*Props`/`*Row` types, many lib helpers.
  Un-exporting is churn with no runtime benefit. Skip unless you want a
  strict public API.
- **Test noise:** several “wrap updates in `act()`” warnings during
  `npm test`. Not dead code — fixing means updating a few tests.

## P4 — Prevent regressions after cleanup

1. Turn on `"noUnusedLocals": true, "noUnusedParameters": true` in
   `tsconfig.json` once P1 is done — this audit’s 39 items become
   compile errors forever after.
2. Consider a dead-code check in CI (e.g. knip). Note: knip crashed in this
   sandbox (OOM parsing the generated Rust JS bundle) — configure it to
   ignore `rust/crates/elevora-web/static/**` first.
3. There is **no CI** (`.github/` absent): lint/typecheck/tests are manual.
   A small GitHub Actions workflow would lock in the cleanup.
4. Minor security nit: `drizzle.config.json` hard-codes
   `postgresql://postgres:postgres@127.0.0.1:5432/app_db`. Change to an
   env-var reference if this config is ever used beyond local dev.

## P5 — Docs

- ✅ **Done in this branch:** README “Build phases” section removed
  (−251 lines, plus its TOC entry). README: 1,000 → 748 lines.
- Stale wording: routes table says `/dashboard/bookings` is a “real empty
  booking state until Phase 09” — bookings now work; reword.
- `docs/performance/phase-01-performance-report.md` is a historical Phase-01
  snapshot — keep as archive or move under an `archive/` note.
- README “Deployment — Rust build” (~235 lines) largely duplicates
  `docs/rust/*` — optionally trim to links if you want a shorter README.

## Keep — checked and NOT unwanted

`@fontsource/*`, `@types/*`, `react-dom` · all 30 brochure/floor-plan files
(dynamic slug URLs) · `public/sw.js` (registered) · all images (unique,
referenced) · Drizzle schema tables · `components.json` (shadcn convention) ·
barrel `src/data/index.ts` (widely imported) · scripts `check-navigation.mjs`
(used by the perf report) · Supabase migrations/seed/tests (deployment
contract for the Rust build).

## Limitations of this audit

- Rust: no `cargo` toolchain in the sandbox, so `cargo test`/`clippy` were
  **not** run. Re-run `cd rust && cargo test --offline` before deleting any
  Rust item.
- Export analysis was script-based with manual spot-checks; items marked
  “dead” should still get one `grep` before deletion.

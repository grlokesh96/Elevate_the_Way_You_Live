# Testing evidence — Rust rebuild

Everything below was run in this sandbox on 2026-12-26. Reproduce with the
commands shown; nothing here depends on a network or a database.

## 1. Correctness gates

```bash
cd rust
cargo fmt --all --check                 # clean
cargo clippy --offline --all-targets    # 0 warnings
cargo test  --offline                   # 87 passed, 0 failed
```

| Suite | Tests | What it pins down |
| --- | --- | --- |
| `elevora-core` | 63 | JSON round-trip/escaping, INR + crore formatting, IST time and slot grid, booking capacity/Sundays/duplicates, password hashing + reset tokens, EMI math + schedule, inventory pricing + id hashing, explorer selection, search/filter/sort/pagination, guest caps and claims, store persistence and admin overrides, fixtures |
| `elevora-web` | 15 | HTML escaping, URL/query helpers, schematic map geometry, router (11): status codes, auth gates, 403 for customer admin POST, `next=` safety, forged/unsigned session cookies rejected |
| `elevora-server` | 8 | request-line/header parsing, 256 KiB body cap, `Content-Length` mismatch, form decoding (`+`, `%20`, repeated keys), framing policy (strict / allow-list / `*` / blank fallback) |
| `elevora-wasm` | 1 | exported scalars match the server functions (`emi_monthly`, `down_payment`, `loan_amount`, `inventory_price`) |

Fixture determinism: `rust/fixtures/manifest.json` pins SHA-256 of all 15
listings, 16 projects, 240 inventory units, 6 floor plans and 94 seed records
exported from the TypeScript reference with `rust/fixtures/export-fixtures.ts`.

## 2. Route sweep (manual, against the running binary)

All 200 unless stated; sizes from `curl -w '%{size_download}'`:

`/` 111,695 · `/properties` 63,412 · `/properties?q=gachibowli&sort=price-asc&view=list` 46,190 ·
`/properties/aurum-sky-1204-gachibowli` 51,674 · `/projects` 40,613 ·
`/projects/elevora-sky-gardens` 21,058 · `/explore-3d?tower=A&floor=12&unit=A-12-03` 106,516 ·
`/floor-plans` 38,085 · `/virtual-tour` 36,277 · `/emi-calculator` 41,293 · `/wishlist` 30,274 ·
`/compare` 29,539 · `/about` 24,365 · `/contact` 21,118 · `/privacy-policy` 20,556 ·
`/terms` 20,467 · `/schedule-visit` 28,152 · `/login` 20,300 · `/register` 20,429 ·
`/forgot-password` 18,554 · `/offline` 17,799 · `/robots.txt` 121 · `/sitemap.xml` 4,544 ·
`/manifest.webmanifest` 370 · `/sw.js` 2,136 · `/api/auth/session` 26 (`{"ok":true,"session":null}`).

Protected: `/dashboard`, `/admin`, `/dashboard/settings` → **303** to
`/login?next=…` when anonymous. `/api/health` → **503** with
`{"status":"degraded","database":"unavailable"}` (honest, no fake pool).
`/nonexistent-page` → **404** with the branded page.

Static: `/static/css/elevora.css` 70,070 `text/css` · `/static/js/elevora.js`
32,884 `text/javascript` · `/static/js/elevora-3d.js` 584,967 (lazy only) ·
`/static/wasm/elevora_core.wasm` 1,990 · `/static/fonts/inter-400.woff2` 23,664 ·
`/images/hero-elevora.jpg` 189,252 · `/brochures/elevora-aurum-sky-1204-gachibowli.pdf`
1,445 `application/pdf` · `/icon.svg` 398.

## 3. Authenticated flows (manual)

| Flow | Command sketch | Result |
| --- | --- | --- |
| Login | `POST /login` (demo customer, `next=/dashboard`) | 303 → `/dashboard`, `set-cookie: elevora_auth=…; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=strict; Priority=high` + all security headers |
| Dashboard | `GET /dashboard` with cookie | 200, account e-mail and “Upcoming visits” section rendered |
| Admin gate | `GET /admin` as customer | 303 to `/dashboard` (customer POST to an admin route → **403**, covered by router tests) |
| Session signing | `Cookie: elevora_auth=<unsigned or edited>` | 303 on `/dashboard` and `/admin`; genuine signed cookie → 200 |
| Booking | `POST /schedule-visit` | 200 + `Demonstration visit ELV-B-20261226-000001 saved`; booking visible on the dashboard |
| Guest transfer | `POST /api/guest/transfer` | `{"ok":true,"claimed":["collection","recently-viewed"]}`; `/wishlist` then renders the saved residence server-side |
| EMI API | `POST /api/emi` | `{"ok":true,"storage":"guest","calculation":{…,"monthlyEmi":197812,…}}` |
| EMI CSV | `GET /api/emi/schedule.csv?price=28500000&down=20&rate=8.5&tenure=20` | 200, `text/csv`, 14,129 B |

Reference cross-check: the Next.js app was exercised with the same 30-route
sweep; statuses match except the intentional 307→303 redirect.

## 4. What is **not** tested here

- **No browser automation** (no Playwright/Chrome in the sandbox): hydration,
  the 3D widgets, service-worker install and PWA offline behaviour are not
  click-tested. They are bundled, parsed and served, nothing more.
- **No database**: the Postgres/Supabase path is unimplemented, so RLS and
  migration behaviour are unverified by definition (see `parity.md`).
- No load test beyond 200 sequential requests per route (see `benchmarks.md`).
- No cross-browser or device testing; no visual regression baselines.

## 5. Adding tests

New behaviour belongs in the layer that owns it: domain rules in
`elevora-core` (pure functions, no I/O), route/rendering rules in
`elevora-web::router` tests, transport parsing in `elevora-server::http`.
Follow the style of the existing tests: fixture-driven, no network, no clock
dependence (`elevora_core::time::now()` is injectable and the test anchor is
`1_798_259_400`).

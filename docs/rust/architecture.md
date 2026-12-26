# Elevora Rust rebuild — architecture

Status: **increment 1–3 code complete, increment 4 partially (see `parity.md`).**
The Next.js application remains in place, runnable, and untouched, so the two
implementations can be compared and rolled back independently.

## 1. What the Rust app owns

| Concern | Reference (Next.js) | Rust rebuild |
| --- | --- | --- |
| Routing | App Router | `elevora-web::router` (path match over a parsed request) |
| HTML | React Server Components | `elevora-web::pages::*` (string builders with escaping helpers) |
| Interactivity | React client components | `static/elevora.js` (vanilla, dependency-free) + optional 3D widget bundle |
| Domain rules | `src/lib/*`, `src/data/*` | `elevora-core` (`emi`, `inventory`, `explorer`, `booking`, `guest`, `search`, `money`, `auth`) |
| Session / cookies | `src/services/auth`, Supabase SSR | `elevora-core::auth` + router; cookie `elevora_auth`, `HttpOnly`, `Secure`, `SameSite=strict`, 7 days |
| Persistence | Supabase (Postgres + RLS) or browser demo store | same browser demo store for guest data; local JSON store for demo accounts, bookings, enquiries and admin edits |
| 3D | react-three-fiber | plain Three.js widgets with an explicit mount/update/dispose contract |

One deployable binary (`elevora-server`) serves everything: pages, JSON APIs,
fonts, images, brochures and the WASM/WASM-adjacent bundles. **No Node.js
runtime is required to run the release build.**

## 2. Workspace layout

```
rust/
  Cargo.toml                 workspace: core, web, wasm, server (edition 2024)
  fixtures/                  deterministic JSON exported from the TypeScript reference
  crates/elevora-core/       pure domain, no I/O except the demo store file
  crates/elevora-web/        pages, router, document shell, static assets
    static/elevora.css       Tailwind 4 output (generated, committed)
    static/elevora.js        hand-written interaction bundle
    static/elevora-3d.js     optional Three.js bundle (lazy)
    static/wasm/…            WASM core module (generated, committed)
    static/fonts/…           Cormorant Garamond + Inter woff2
  crates/elevora-wasm/       scalar-only C ABI exports for the browser
  crates/elevora-server/     std HTTP/1.1 listener + static file serving
  web/app.css                single design source (Tailwind + brand tokens)
  web/{three-d,scene,tour}.ts 3D widget sources
  web/build-{css,js}.mjs     asset pipelines
  build-wasm.sh              one command: wasm + css + js
```

## 3. Dependency policy (important)

The sandbox has no reachable crates.io index or Rust release server, so **the
rebuild ships zero third-party crates**. That is a hard constraint of this
environment, not a design preference. Consequences:

- No Axum/Tokio: `elevora-server` implements the subset of HTTP/1.1 it needs
  (one request per connection, 256 KiB body cap, thread per connection).
- No SQLx/pg: PostgreSQL access is **not** implemented. The schema contract in
  `supabase/migrations` is preserved verbatim and documented as the production
  data plane; the demo runs on a local JSON store.
- No Leptos/Serde: HTML is built by hand (with an escaping `Html` helper and a
  JSON page-data script); JSON parsing/serialising is `elevora-core::json`.
- No wasm-bindgen: `elevora-wasm` exports plain `extern "C"` scalars and is
  instantiated with `WebAssembly.instantiate(bytes, {})`.

If crates.io becomes reachable, the intended replacements are Axum + Tokio for
the transport, SQLx for the RLS-scoped Postgres path, and Leptos for hydration;
the crate boundaries above are already shaped for that swap (`router::handle`
takes a transport-neutral `Request` and returns a `Response`).

### Unsafe code

`unsafe_code = "deny"` workspace-wide, with one audited exception: the WASM
crate allows `#[unsafe(no_mangle)]` on **scalar-only** exports. There are no
unsafe blocks, pointers, allocations or syscalls in the workspace.

`elevora-core/src/json.rs` explains the same dependency decision at the point
where a serde implementation would normally sit.

## 4. Request lifecycle

```
TcpStream → http::read_request        (method, path, query, headers, body ≤256 KiB)
          → static file?              (public/ for images/brochures, crate static/ otherwise)
          → elevate to router::Request (form pairs for urlencoded, JSON for application/json)
          → resolve_session            (cookie → store.profile; role comes from the store)
          → build Ctx                  (path, query, session, profile, overlay, wishlist, compare)
          → route                      (GET page | POST mutation | API)
          → Response                   (status, content type, headers, body)
          → http::write_response       (+ security headers on every response)
```

Security headers on all responses: `X-Frame-Options: SAMEORIGIN`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy: camera=(), microphone=()`, `Cross-Origin-Opener-Policy: same-origin`,
and a self-only CSP (`script-src 'self'`, inline styles allowed for SVG plan
geometry).

Framing is strict by default. A hosted preview renders the site inside an
iframe on another origin, which `SAMEORIGIN` forbids, so the allow-list is
configurable:

```bash
ELEVORA_FRAME_ANCESTORS="https://*.preview.example" ./elevora-server
ELEVORA_FRAME_ANCESTORS="*" ./elevora-server        # any embedding shell
```

| Value | `X-Frame-Options` | `frame-ancestors` |
| --- | --- | --- |
| unset / blank | `SAMEORIGIN` | `'self'` |
| origin list | omitted | the list |
| `*` | omitted | directive removed entirely |

`X-Frame-Options` is omitted whenever a list or `*` is used: it cannot express
a list and would override the CSP in older browsers. A preview shell is usually
not the app’s own origin — and the parent document may be a different host again
— which is why `*` exists for disposable previews. Blank values fall back to the
strict default, and the production deployment must leave this unset.

### Authorisation rules

- The session cookie is **signed** with a server secret (env
  `ELEVORA_SESSION_SECRET` or an auto-generated `$DATA/session-secret`, mode
  0600). Verification happens before the store is consulted, so an unsigned or
  edited payload is treated as “no session” — a forged `userId` never reaches
  the store. The payload stays readable; it carries no secret.
- The cookie only *names* the account; identity and role are re-read from the
  store on every request, so a stale cookie cannot escalate after a role change.
- `/admin*` renderers and mutations both re-check `UserRole::Admin`; a customer
  POSTing an admin form gets **403**, not a redirect.
- Dashboard reads are scoped by `session.user_id`; another user's booking id is
  rejected by the store.
- `next=` redirects are accepted only when they are same-origin absolute paths.

## 5. Data planes

1. **Guest plane (browser)** — `elevora-local-collection` (zustand-compatible
   `{state, version}` envelope: `wishlistIds`, `compareIds`, `emiListingId`),
   `elevora-recently-viewed`, `elevora-virtual-tour-preferences`,
   `elevora-demo-claim:<category>`. Written by `static/elevora.js`
   with the same keys and shapes as the reference so existing visitors keep
   their data.
2. **Local demo plane (server)** — `elevora-store.json` in `ELEVORA_DATA_DIR`
   (default `.elevora-data/`), written atomically (`tmp` + `rename`) under one
   mutex. Holds demo accounts (salted SHA-256), bookings, enquiries, wishlists,
   comparisons, recent views, EMI calculations, interior configurations, admin
   overrides and transfer claims.
3. **Production plane (unchanged, not wired in this sandbox)** — PostgreSQL via
   Supabase with the existing migrations as the schema contract, user requests
   under authenticated RLS. The local store's method boundaries (`Store::*`)
   mirror the operations a SQLx implementation would expose; no privileged
   shortcut exists for user data.

`GET /api/health` therefore reports `"database": "unavailable"` and HTTP 503 in
this build (identical shape to the reference in local demo mode) unless
`DATABASE_URL` is set, in which case it reports `"configured"` — it never claims
a connection it does not have.

## 6. Static assets and design source

- **One design source**: `rust/web/app.css` (brand tokens + keyframes copied
  from `src/app/globals.css`). `node rust/web/build-css.mjs` compiles it with
  Tailwind 4 while scanning `crates/elevora-web/src/**/*.rs` for class candidates.
- **Fonts** are the same Fontsource woff2 files, self-hosted from
  `static/fonts/` and preloaded in the document head.
- **Images, brochures, master-plan SVGs** are served directly from `public/`;
  nothing is duplicated and nothing is regenerated.
- **Optional 3D**: `three-d.ts` is bundled by esbuild into a single lazy
  `elevora-3d.js` (IIFE, ~585 KiB raw / well under half that gzipped). It is
  fetched only after the visitor presses “Load interactive scene”, unless the
  page asks for idle prefetch and reduced motion is off. `pagehide` disposes
  geometries, materials, controls, listeners and the WebGL context.
- **Map**: a dependency-free schematic SVG is the default and always present
  (works offline, without tiles or WebGL). The MapLibre adapter is not wired in
  this increment — see `parity.md`.

## 7. Widget contracts (JS boundaries that remain)

| Bundle | Loaded | Contract |
| --- | --- | --- |
| `static/elevora.js` | every page | progressive enhancement only; all state it writes is browser-local; no fetch on import |
| `static/elevora-3d.js` | on demand | `mountExplorer(container, model, {onSelect}) → {update, dispose}`, same for the tour; selection is *reported*, URL remains canonical |
| `static/wasm/elevora_core.wasm` | EMI page | `emi_monthly`, `emi_total_interest`, `down_payment`, `loan_amount`, `inventory_price`, `abi_version` — scalar ABI only |

Everything else (routing, filtering, pagination, availability, capacity,
duplicate rejection, EMI schedules, comparison, wishlist rendering for
signed-in users, admin screens) is server-side Rust.

## 8. Deliberate differences from the reference

- No Next.js RSC payload; pages carry a small `application/json` page-data
  script instead (used by guest collections and the 3D widgets).
- Guest-to-account transfer is a single idempotent `POST /api/guest/transfer`
  per category, claimed once per account.
- Password reset logs a **single-use token to the server log** and shows it in
  the local UI; no email is ever sent.
- The schematic map replaces MapLibre by default.
- Error pages are branded and static (`/offline`, 404, 500); the 500 page is
  rendered by the transport, not the router.

## 9. Out of scope (unchanged)

Database schema/migrations, Supabase configuration, infrastructure, CI/CD and
production deployment. No real notifications, no payment integration.

## 10. Running it

See the root `README.md` → “Rust rebuild”. Short version:

```bash
export PATH=$HOME/rt/sysroot/bin:$PATH   # this sandbox only
cd rust
cargo run --release -p elevora-server    # http://0.0.0.0:3000
```

`PORT`, `ELEVORA_ENV`, `ELEVORA_DATA_DIR`, `ELEVORA_ROOT`,
`ELEVORA_PUBLIC_DIR`, `ELEVORA_STATIC_DIR`, `ELEVORA_SESSION_SECRET`,
`ELEVORA_FRAME_ANCESTORS` and `DATABASE_URL` are honoured; `ELEVORA_LOG=1`
prints per-request timings. Deployment steps (systemd, TLS proxy, Docker,
smoke tests, limits) live in the root `README.md` → “Deploying the Rust build”.

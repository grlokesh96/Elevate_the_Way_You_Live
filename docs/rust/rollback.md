# Rollback and coexistence

The Rust rebuild is additive: no reference file was deleted, renamed or
rewritten. Reverting is a matter of not running the Rust binary.

## 1. Run the reference instead

```bash
npm ci
npm run build
PORT=3100 npm run start        # http://localhost:3100
```

The Next.js app is untouched at `e1b236a`’s content and does not import
anything from `rust/`. Its build and tests still pass:

```bash
npm run typecheck && npm run lint && npm run test && npm run build
```

## 2. Run the rebuild

```bash
cd rust
cargo run --release -p elevora-server        # PORT defaults to 3000
# assets are already committed; regenerate only after editing sources:
node web/build-css.mjs
node web/build-js.mjs
bash build-wasm.sh
```

They can run at the same time on different ports; they share only the static
images in `public/`, which are read-only in both.

## 3. Rollback levels

| Scope | Action | Effect |
| --- | --- | --- |
| Stop using the rebuild | stop the process, keep the code | reference remains the production app |
| Revert the whole PR | `git revert -m 1 <merge-sha>` (or close the PR) | deletes `rust/` and `docs/rust/`; reference unaffected |
| Drop just the generated assets | delete `rust/crates/elevora-web/static/{elevora.css,elevora.js,elevora-3d.js,wasm/}` and rebuild from `rust/web/*` | no source loss; `build-wasm.sh` restores them |
| Reset demo data | `rm -rf .elevora-data` (default `ELEVORA_DATA_DIR`) | fresh demo accounts/bookings on next start |

## 4. Data and secrets

- Demo data lives in `.elevora-data/elevora-store.json` (git-ignored). Deleting
  it is safe; it is only demo accounts, bookings, enquiries, overrides and the
  transfer ledger.
- Session cookies are signed with `ELEVORA_SESSION_SECRET`, or with a generated
  `$ELEVORA_DATA_DIR/session-secret` (mode 0600). Rotating or deleting it is the
  supported way to invalidate every session.
- Demo passwords are hashed with salted SHA-256 in that file; the seeded
  accounts use the reference demo password (`DemoElevora!2026`). This is a
  demo-grade KDF choice, acceptable for fictional accounts, **not** for real
  users.
- No credentials are read from or written to the repository. `DATABASE_URL` is
  only inspected to report `configured`/`unavailable`; it is never logged.
- `ELEVORA_FRAME_ANCESTORS` relaxes clickjacking protection for preview shells:
  an origin list, or `*` for any shell. Leave it unset outside a preview
  environment; unset means `X-Frame-Options: SAMEORIGIN` plus
  `frame-ancestors 'self'`, which is what production should run.
- Password-reset tokens are printed to the server log and stored hashed with an
  expiry. Nothing is emailed.

## 5. Known rollback risks

- If the preview host proxies only one port, switching implementations means
  changing which process is exposed — the platform change, not the code, is the
  risk.
- The service worker caches `/` and `/offline`; after switching back to the
  reference, a hard reload (or `caches.delete`) may be needed to clear the
  precache.

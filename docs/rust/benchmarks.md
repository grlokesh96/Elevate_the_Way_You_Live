# Benchmarks — production builds, measured side by side

Environment: same sandbox, loopback HTTP, `curl` client, single core of a
shared container. Reference = `next start` on the production build on :3400;
rebuild = `target/release/elevora-server` on :3300. Both warmed with 3 requests;
latency from 100 sequential requests per route; memory from
`/proc/<pid>/status` `VmRSS`. Nothing here was extrapolated.

## Results

| Metric | Next.js reference | Rust rebuild | Ratio |
| --- | --- | --- | --- |
| Startup to accepting requests | 197 ms (“Ready in”, self-reported) | **< 1 ms** (entry → `listen`, self-reported; 274 ms for the *debug* binary with a cold data dir) | ~200× |
| Resident memory, idle | 148.1 MB | **1.3 MB** | ~110× |
| Resident memory after 100 page renders | 148.1 MB | 1.3 MB | ~110× |
| `/properties` latency p50 / p95 | 2.8 ms / 4.7 ms | **0.6 ms / 0.8 ms** | ~5× |
| `/explore-3d?tower=A&floor=12&unit=A-12-03` p50 / p95 | 2.5 ms / 4.2 ms | **2.2 ms / 3.9 ms** | ~1.1× |
| `/static/css/elevora.css` p95 | — (hashed chunk) | 0.57 ms | — |
| HTML for `/properties` | 146,644 B | **63,412 B** | 2.3× smaller |
| JS + CSS referenced by `/properties` | 2,404,913 B | **104,568 B** (`elevora.css` 70,070 + `elevora.js` 34,498) | 23× smaller |
| JS+CSS after gzip | not measured per-file | CSS 10,164 B · JS 8,321 B (fonts add 46,976 B raw, cached) | — |
| 3D bundle (lazy, only where opted in) | included in the 2.4 MB | 584,967 B raw / **145,800 B gzipped** | — |
| WASM core (EMI page only) | n/a | **1,990 B raw / 1,154 B gzipped** | — |
| Binary size (stripped release) | n/a (needs Node) | 1,749,760 B | — |

The `/explore-3d` page is the one place where the rebuild is only marginally
faster: it renders 240 unit cards **and** serialises the scene payload, so the
workload is roughly comparable to the reference, which does the same.

## Interpretation

- The 23× payload reduction comes from dropping the RSC/React runtime and from
  loading the 3D bundle only on opt-in. It is the metric most likely to move
  real-user LCP on mobile, but **we did not measure LCP** (no browser).
- The memory difference is a per-instance hosting cost, not a user-facing win.
- Single-threaded, one-request-per-connection HTTP/1.1 with a thread per
  connection is fine at this scale; there is no keep-alive or HTTP/2, so
  throughput under concurrency was **not** benchmarked. Do not read these
  numbers as a concurrency claim.

## Unmeasured (explicitly)

LCP, INP, CLS, TBT, WebGL frame rate on the explorer/tour, PWA cold-start
offline timing, mobile battery/GPU cost, sustained throughput (`wrk`/`oha` not
available), TLS/handshake overhead, and CDN/caching effects — the sandbox has
no browser engine, no GPU and no network path beyond loopback.

## Reproduce

```bash
cd rust && cargo build --release -p elevora-server
PORT=3300 ELEVORA_DATA_DIR=/tmp/elevora-bench ./target/release/elevora-server &
for i in $(seq 1 100); do curl -s -o /dev/null -w '%{time_total}\n' localhost:3300/properties; done \
  | sort -n | awk '{a[NR]=$1} END {printf "p50=%.1fms p95=%.1fms\n", a[int(NR*.5)]*1000, a[int(NR*.95)]*1000}'
awk '/VmRSS/{print $2" kB"}' /proc/$(pgrep -f release/elevora-server | head -1)/status

npm run build && PORT=3400 npm run start &
for i in $(seq 1 100); do curl -s -o /dev/null -w '%{time_total}\n' localhost:3400/properties; done | sort -n | tail -5
```

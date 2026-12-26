#!/usr/bin/env node
/**
 * Bundles the two optional 3D widgets with esbuild.
 *
 * Both bundles are loaded lazily by `elevora.js` only after the visitor asks
 * for them (poster-first). React is not involved: the widgets are plain
 * Three.js modules with an explicit mount/update/dispose boundary.
 *
 * Usage: node rust/web/build-js.mjs
 */
import { build } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");

const entries = [{ in: join(here, "three-d.ts"), out: "elevora-3d.js" }];

for (const entry of entries) {
  const result = await build({
    entryPoints: [entry.in],
    outfile: join(root, "rust/crates/elevora-web/static", entry.out),
    bundle: true,
    format: "iife",
    target: "es2020",
    minify: true,
    sourcemap: false,
    legalComments: "none",
    logLevel: "warning",
  });
  if (result.errors.length > 0) process.exit(1);
  console.log(`wrote static/${entry.out}`);
}

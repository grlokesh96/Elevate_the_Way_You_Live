#!/usr/bin/env node
/**
 * Compiles `rust/web/app.css` (Tailwind 4 + brand tokens) into the stylesheet
 * served by the Rust server. Candidates are scanned from the Rust templates, so
 * there is exactly one design source for the rebuild.
 *
 * Usage: node rust/web/build-css.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const input = join(here, "app.css");
const output = join(root, "rust", "crates", "elevora-web", "static", "elevora.css");

const css = readFileSync(input, "utf8");
const result = await postcss([tailwind()]).process(css, {
  from: input,
  to: output,
});
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, result.css, "utf8");
const bytes = Buffer.byteLength(result.css);
console.log(`elevora.css written: ${bytes} bytes`);

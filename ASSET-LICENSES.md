# Asset & Third-Party Licences

Elevora Phase 01 uses original, locally stored assets and open-source software.
No stock photography, paid media, remote image hotlinks, API keys or paid services
are required.

## Original visual assets

All raster images below were generated specifically for this project on
**21 December 2026** using the platform's `generate_image` tool. They are
original assets created for Elevora; no third-party source photograph, logo,
watermark or trademark was supplied or requested. Prompts described fictional
Hyderabad architecture and explicitly excluded text, logos and watermarks.
The properties depicted are fictional and are not photographs of real homes.

| File | Purpose | Source |
| --- | --- | --- |
| `public/images/hero-elevora.jpg` | Home hero architectural scene | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-aurum.jpg` | Fictional Aurum Sky Residences | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-courtyard.jpg` | Fictional Courtyard Villas | Original Elevora asset, generated 2026-12-21 |
| `public/images/residence-ivory.jpg` | Fictional Ivory Crest penthouse | Original Elevora asset, generated 2026-12-21 |
| `public/images/about-elevora.jpg` | Architectural material study | Original Elevora asset, generated 2026-12-21 |
| `src/components/layout/logo.tsx` | Elevora arch-and-E logo | Original SVG drawn in code for Elevora |
| `src/app/icon.svg` | Favicon | Original SVG drawn in code for Elevora |

No images of real properties, people or identifiable private residences are
used. Image alt text identifies the scenes as fictional.

## Fonts

Fonts are self-hosted through npm packages, so the site makes no request to
Google Fonts or any other font CDN.

| Font | Package | Licence | Source |
| --- | --- | --- | --- |
| Cormorant Garamond (400–700) | `@fontsource/cormorant-garamond` | SIL Open Font License 1.1 | https://github.com/google/fonts/tree/main/ofl/cormorantgaramond |
| Inter (400–600) | `@fontsource/inter` | SIL Open Font License 1.1 | https://github.com/rsms/inter |

The SIL Open Font License permits use, study, modification and redistribution,
including bundling with software, subject to its reserved-font-name and
redistribution conditions. Package copies of the licence are retained in
`node_modules` after installation.

## Icons and interface primitives

| Asset | Licence | Source |
| --- | --- | --- |
| Lucide React icons (`lucide-react`) | ISC | https://lucide.dev |
| shadcn/ui component conventions | MIT | https://ui.shadcn.com |
| Radix UI Slot (`@radix-ui/react-slot`) | MIT | https://www.radix-ui.com |
| `class-variance-authority`, `clsx`, `tailwind-merge` | MIT / Apache-2.0 as published by each package | https://github.com/joe-bell/cva, https://github.com/lukeed/clsx, https://github.com/dcastil/tailwind-merge |

The shadcn/ui button primitive in `src/components/ui/button.tsx` is adapted to
the Elevora palette and typography. Icons used in Phase 01: ArrowDownRight,
ArrowRight, ArrowLeft, Menu and X.

## Models, textures, panoramas and brochures

No 3D models, HDR environments, texture maps, panoramas, floor-plan drawings or
PDF brochures are included in Phase 01. The directories for those assets
will be introduced only when the relevant feature is implemented.
# Elevora Phase 01 performance report

The original homepage retained a scroll lock after a mobile-to-desktop resize. It also left a visible gap above the header. Both issues were reproduced on main at ad82476a and resolved in the Chromium checks below. The initial homepage transferred about 37% less JavaScript in a mobile fallback audit. Performance and accessibility remain below their targets.

## Findings and changes

- Opening the mobile menu set inline body overflow. Desktop CSS hid the menu without closing it. At 1280, 1366, 1440 and 1920px the body remained locked. The new lock follows the mounted menu, leaving other dialogs' inline styles intact. Breakpoint changes, route changes, history navigation and Escape dismiss the menu.
- The announcement measured 31px in Chromium. The old fixed header kept a 33px offset even after the announcement scrolled away. Sticky positioning now follows the announcement and overlays the hero. The header hides on sustained downward movement and returns on upward movement or focus. Scroll work is batched once per frame without per-scroll React state.
- Native scrolling replaces Lenis and its perpetual animation loop. The global anchor offset is 80px. Property detail anchors retain extra space for their secondary navigation. Long labels, floor controls and form actions wrap on narrow screens.
- A static import of marker colours also loaded MapLibre on first paint. Shared colour data now lives outside the map module. The map and both homepage scenes wait for visibility and idle time before capability checks. The headline paints immediately while retaining its entrance movement.
- Hidden canvases stop rendering. Paused canvases render on demand. Camera drag, reset and scroll request updates. Ordinary wheel events scroll the page over the project, Shift plus wheel zooms, and zoom buttons remain available. Map gestures are cooperative.

## Mobile lab comparison

One matched production homepage run per revision on loopback using Next.js 16.4.6, Node 24.24.0, Chromium 158 and Lighthouse 13.9.1 mobile simulation. Both runs disabled GPU and WebGL to isolate the static preview. The final paused-camera adjustment only affects the dynamically loaded 3D code excluded from this comparison.

| Measure | Main | Phase 01 | Target |
| --- | ---: | ---: | ---: |
| Lighthouse performance | 53 | 88 | 90 |
| Accessibility | 93 | 93 | 95 |
| Best practices | 100 | 100 | 95 |
| SEO | 100 | 100 | 95 |
| LCP | 7.12 s | 1.03 s | ≤ 2.5 s |
| CLS | 0 | 0 | ≤ 0.1 |
| Total blocking time | 1,064 ms | 450 ms | ≤ 200 ms |
| JavaScript transferred | 746,243 B | 470,724 B | Lower |
| Total transferred | 1,078,097 B | 792,039 B | Lower |

The LCP element was the tagline. Transfer sizes cover initial network traffic, excluding subsequent interactive downloads. Timing varies with the host and device. No field INP, real-user Core Web Vitals or hardware FPS measurements were collected. Total blocking time is a lab metric and cannot establish INP.

## Verification

- Fresh npm ci, production build, TypeScript, ESLint, git diff whitespace checks and all 99 Vitest tests across 15 files passed. Targeted Prettier checks passed for the header, hook, browser harness and updated tests. The existing Vite config loader warning remains.
- Chromium with the static fallback passed at 320, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920 and 2560 CSS pixels. Checked announcement alignment, overflow, downward hide and upward reveal, mobile touch and Escape, resize unlock, reduced motion, anchor offset, 844 × 390 landscape navigation, route changes and back navigation.
- HTTP checks returned 200 on 17 routes including the homepage, catalogue, property detail, projects, explorer, virtual tour, floor plans, wishlist, compare, calculator, visit, contact, login, registration, dashboard, admin and offline page. These checks do not validate authenticated workflows or offline cache recovery.
- Software WebGL with reduced motion passed the width checks through 1920px. The 2560px downward header check exceeded four seconds in the full run but passed separately. With normal motion a long smooth jump to the project exceeded the 15 second probe timeout. Repeating the visibility test with instant jumps confirmed that the hero clear count stayed at 486 while the project drew, then the project count stayed at 570 while the hero resumed. These are WebGL clear calls, not FPS. Menu opening, camera reset and night mode were exercised. Review long scrolls and large viewports on hardware before release.

## Reproduction and limits

Run npm ci, npm run lint, npm run typecheck, npm test and npm run build. Start with npm run start -- -H 127.0.0.1. With Playwright 1.62.1 available in the test environment, run node scripts/check-navigation.mjs. Set CHROME_PATH to select a Chromium executable and TEST_STATIC_FALLBACK=1 to test without WebGL. The harness accepts BASE_URL for another local production port.

Safari, Firefox, real mobile devices and PostgreSQL integration scripts were not exercised. PostgreSQL command-line utilities were unavailable. No database schema, authentication or CI configuration changed. In Phase 02, profile draw calls and shadows on representative mobile hardware. Recheck performance with WebGL enabled, investigate long tasks and audit accessibility findings.

## Rollback

Close the unmerged request to leave main unchanged. After integration, revert the merge or squash commit through a reviewed branch, restore the lockfile with the source changes, run npm ci and rebuild. Recheck scrolling and menu dismissal.

## Files changed

- package-lock.json
- package.json
- scripts/check-navigation.mjs
- src/app/globals.css
- src/app/layout.tsx
- src/components/3d/hero-3d.tsx
- src/components/3d/hero-camera-rig.tsx
- src/components/3d/hero-scene.tsx
- src/components/3d/project-scene.tsx
- src/components/animations/smooth-scroll.tsx
- src/components/forms/enquiry-form.tsx
- src/components/home/featured-project.tsx
- src/components/home/location-map.tsx
- src/components/home/location-section.tsx
- src/components/layout/site-header.tsx
- src/data/home-content.ts
- src/hooks/use-visible-webgl.ts
- tests/navigation.test.tsx
- tests/visible-webgl.test.tsx
- docs/performance/phase-01-performance-report.md

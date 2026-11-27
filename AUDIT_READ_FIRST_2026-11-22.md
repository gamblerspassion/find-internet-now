# FIND INTERNET NOW — INDEPENDENT POST-RECOVERY QUALITY AUDIT
Date: 2026-11-22
Applies to: unified master reconstructed from the November 19 full national source and subsequent content, mapping and design work.

## Decision
**The source and research foundation is strong; the website is NOT yet visually signed off or production-build verified.**

No missing data backing was found for the source-approved city, provider-city, or provider-state routes. All source-approved ZIP pages are included in the single V14-style map inventory. The audit found material presentation and release-readiness gaps; the fixes listed below are now integrated into this source.

## Source coverage (independently counted from the bundled route manifest and JSON)
| Family | Approved | Validation |
| --- | ---: | --- |
| ZIP | 32,488 | 32,488/32,488 have a V14 map index record; no old map style switch |
| City | 2,481 | 2,481/2,481 backed by a city overview and local findings |
| Provider-city | 6,849 | 6,849/6,849 have corresponding local provider records and ZIP/coverage examples |
| Provider-state | 256 | 256/256 backed by state-brand reports and multi-city source evidence |
| National provider | 14 | 14 consumer brand profiles; 350 names in the provider directory are NOT 350 full profiles |
| Head-to-head comparison | 18 | 18 approved pair routes |
| Static pages | 78 | Count from source approval ledger |
| **Total** | **42,184** | **No duplicate approved paths found** |

Additional source data checks:
- **41,730** ZIPs in the V14 map inventory, each appearing once: 33,018 real ZCTA polygons, 78 approximate city centers, and 8,634 postal/context centers. All approved ZIP landing pages have a map record.
- **918/918** raw market shards; independent national data audit reports zero validation errors.
- **894** compressed V14 geographic files, **918** compressed ZIP index files, six installed SIGNAL PMTiles layer assets.
- Among the 2,481 approved cities, 1,106 have a direct ZIP-footprint contrast, 2,224 have a network comparison, and all 2,481 have source-derived local findings. These features overlap; do not add them to derive totals.
- Among 6,849 approved provider-city records, 5,204 carry explicit ZIP variation analysis, 563 contain competitor contrast, and all 6,849 have source-backed ZIP examples.
- Among 256 approved provider-state pages, all 256 contain multi-city source evidence and 251 have within-city ZIP variation evidence.
- Current SEO ledger: `SOURCE_INDEX_APPROVED_PENDING_RENDER_QA`, not a verified produced/published HTML inventory.

## Fixed in this audited master
1. **Single provider palette.** Provider, provider-city/state, and VS comparison pages now import a shared accent source. Fourteen established brands have consistent colors; the contrast-friendly dark color still powers primary buttons. This is a coordinated design palette, not independent proof of each corporation's official brand-guideline hex codes.
2. **Premium city/state merchandising.** City hero displays the first four source-qualified provider tiles, state hero the first six. Every remaining eligible provider remains reachable in an accessible expandable list. State city links and all below-fold research sections are preserved; address search is elevated ahead of the state research snippet.
3. **Consumer brand imagery.** City/state shopping tiles now pass consumer brand IDs to the existing logo resolver, avoiding cases where a raw FCC operator logo/name replaces the customer's actual provider branding.
4. **Correct CSS priority.** The premium showcase stylesheet now imports **after** Tailwind/base styles, so branded borders and component overrides are not inadvertently overridden by utility classes.
5. **State-scoped price examples.** Provider-city, provider-state, and local shopping components pass state to the source's plan lookup. Example: Kinetic's Ohio-specific $24.99 published tier is not surfaced as a published California rate. Existing historic examples are still represented as examples.
6. **Sales-first plan wording.** Repetitive or overstated local 'starting price' phrasing is changed to 'Plan examples from' without implying an address qualification.
7. **New executable audit tests.** Added ten tests for theme consistency, brand logos, all-provider access, state-scoped local pricing, current SEO route inventory, and preservation of V14/results components.

## Confirmed outstanding release and visual tasks (do not call these complete)
**P0 — Real React browser rendering.** This environment has Chromium but browser navigation is administratively blocked. The project also lacks the installed `@craco/craco`/React dependencies here, and the npm registry was unavailable. `npm run build:spa` therefore fails at `craco: not found`. A true SPA+prerender build, hydration, responsive screenshots, console/network checks and 6–10 representative page click-throughs are still necessary to certify the design.

**P0 — Real shopping/order end to end.** The source contracts and mocked order tests pass, but no real customer order → Netlify function → Google Sheet/email round trip is confirmed by this audit. Verify without inventing availability or changing the existing checkout flow.

**P1 — V14 map operational resilience.** `public/zip-map/map-widget.html` loads `maplibre-gl@5.0.1` from `unpkg.com`, a cartographic style from `tiles.openfreemap.org`, and satellite tiles from Esri. The local geographic ZIP data exists, but real maps can still be impaired if these external services fail. Test in a real browser and consider serving the fixed map library from the site's own static assets.

**P1 — Provider prices and logos.** The catalog intentionally combines provider-published November 17, 2026 examples with older October snapshots. Some providers have only older examples. Do a targeted market-accurate retail price review and validate all remote logo.dev images, with initials as fallback. Avoid treating the 350-name directory as 350 independently qualified offers.

**P1 — Editorial presentation depth and speed.** All approved local records exist, but generated pages share templates. Perform a representative desktop/mobile visual review of dense cities (NYC, Los Angeles, Houston), sparse cities, state pages (OH/CA), national providers, local provider pages, and every VS page type. Check map height, section stacking, search position and CTAs, not just text uniqueness.

**P2 — Accessibility/performance.** Keyboard navigation, screen-reader landmark structure, alt text, color contrast, Core Web Vitals, external map loads and mobile touch targets require browser/device checks. This audit improves some focus states but does not claim an accessibility certification.

## Tests executed
- Full frontend source suite: **375 / 375 passed** using `node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs`.
- Source-independent national data audit: **918/918 shards**, **41,730 ZIPs**, **0 source-data errors**.
- JSX/JS syntax of all key page families: parsed with TypeScript transpilation, no diagnostics.
- CSS source files: parsed with tinycss2, no syntax errors.
- Build attempt: blocked by absent local CRACO installation, not a successful build.
- Actual browser visual QA and real orders: **unverified**.

## Single master policy
This new audited source **supersedes** `FIN_UNIFIED_MASTER_RECOVERED_PHASE6_2026-11-22.tar.zst`. The older recovery archive remains an audit backup, not another active code branch. The audited source is the candidate master for final real-browser QA. Keep this README with the archive. Reassemble the numbered Drive archive parts in numerical order; verify the provided manifest SHA-256 before use. No new feature phase should start until the real browser and order-flow checks are complete.

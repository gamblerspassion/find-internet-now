# Find Internet Now — Manus corrective source update

Base: `Find_Internet_Now_FULL_Website_2026-11-25.tar.zst` (November 25 consolidated website). This update preserves the locked route inventory, national source data, partner order eligibility and the existing order form/Sheet destination. It does not authorize public publication or ZIP redirects. It is not a rendered-browser QA sign-off.

## Geographic correction

- Rebuilt source-backed geographic frames from the **actual bundled Census place tile archive**, original state cameras, local verified boundary assets, and actual ZCTA geometry. State-sharded route-frame files include route identity, geometry kind, bounding box and center. No synthetic municipal or neighborhood polygons are used.
- New York City: Census place `3651000`, bounds `[-74.255626, 40.496097, -73.700366, 40.917712]`, including Staten Island; not the older Manhattan-only camera. Augusta and Macon use their separately verified consolidated-government place outlines with a scope label.
- Regional pages load exact route frames before rendering, fit bounds and render the matching polygon; stale/parent/national substitutes are not presented as the requested area. Selected ZIP maps use the existing ZIP-specific renderer. The full-screen explorer uses the same route lookup for city/state/named-area selection. Separate outline sources avoid interfering with the vendor engine's hit-testing layers. Pin labels use textContent rather than HTML interpolation.
- Geographic ZIP-area context is explicitly labeled as distinct from a municipal boundary. A source point is a point, not a polygon. Missing geography displays a compact unavailable state, preserving shopping access. This is deliberate: the present archive cannot support the user's requested exact boundary on every route. Additional verified GIS acquisition and browser-rendered checks are required.

| Family | Inventory | Actual matched outline | ZIP context | Verified/source point only | Unavailable |
|---|---:|---:|---:|---:|---:|
| City | 28,698 | 24,109 | 4,330 | 0 | 259 |
| Provider-city | 6,849 | 6,731 | 118 | 0 | 0 |
| Provider-state | 256 | 256 | 0 | 0 | 0 |
| Named area | 16,223 | 10,458 (10,457 local polygons + 1 Census place) | 0 | 4,548 | 1,217 |
| Canonical ZIP | 3,645 | 3,645 | 0 | 0 | 0 |
| State/territory | 56 | 56 | 0 | 0 | 0 |
| All searchable ZIPs (overlapping inventory) | 41,730 | 33,018 ZCTAs | 0 | 8,712 | 0 |

A matched local polygon can be an association/HOA footprint, not a legally defined neighborhood; label it accordingly. These are source-asset counts, not visual QA results. Provider-city/state and ZIP totals overlap other families. The `ROUTE_GEOGRAPHIC_FRAME_AUDIT_2026-11-25.json` report lists every non-exact candidate route and validates registered local polygon identity. The archived tile extraction is reproducible using `scripts/extract-place-tile-frames.py`; `scripts/audit-geographic-frames.py` generates the route shards. Source geography is generalized map-tile geometry, not survey-grade boundaries.

## Provider profile and shopping design

- All 14 existing national provider profiles use the shared, redesigned React hero: dark FIN brand framework, provider-specific brand accents and existing logos, prominent starting prices with applicable qualifications, clear service-family navigation, search, and brand-accented plan cards. Brand colors are drawn from the existing local palette, with Verizon red refined for contrast; no claim of an independent official brand-guide review.
- Verizon explicitly separates its 11 retained advertised examples into five Fios/fiber and six fixed-wireless examples. Retail product types are separate from local FCC network evidence. Original price/plan IDs are not rewritten. Historical examples are distinguished and do not determine the hero's current starting price.
- Mobile geographic shopping uses offers-first **DOM and CSS order**, with a compact coverage-map jump link. Desktop keeps the two-column offer/map layout. Unavailable regional maps collapse into short explanatory panels.
- Comparison heading foreground made explicitly white against the dark hero. Existing Order [Provider] actions remain; the existing three-step request confirmation now makes follow-up and unplaced carrier order clear. No new upsell or order stage. Existing unchecked optional wireless/security interests are preserved.

## SEO and test configuration

- Corrected nine extensionless configuration imports to explicit `.ts` imports and wired `npm test` to the actual Node test suite (`test:ui` remains separate). Tests use locally installed TypeScript instead of a hard-coded runner global path. No new dependency lockfile is claimed: dependency installation/build was not performed. Source syntax checks parsed actual JSX/TS.
- `FIN_CURRENT_RELEASE_LEDGER_2026-11-25.json` binds the current candidate inventory, publication status, source-review decisions, provider-city sample qualification, city research and geographic report using hashes. It distinguishes 55,781 current candidates from 43,052 historical owner rows, 42,184 historical release paths and 80,736 working routes. Zero public-approved paths remain authorized.
- Current provider-city recheck: 978 weak/unverified comparison candidates, 423 with substantial independent ZIP evidence, 555 requiring further research. Existing local discovery/lookup access is preserved; new publication guard rejects an unsupported weak comparison, both in page metadata and publication-generation source. Source-review inventory with this guard is 54,474, not a release-ready total. The previous 55,029 source-review count is retained as historical locked evidence.
- Current city research audit: 26,365 exact route-matched primary research records, 2,333 candidate routes without a matching primary lead/reference in that specific shard (some may have legitimate alternate guide evidence). 6,638 repeated headline appearances, 4,087 repeated detail appearances, and 1,390 repeated headline/detail pairs beyond the first instance. The ledger enumerates affected paths. This is not a whole-page plagiarism judgment; genuine city-specific editorial review and alternate-source reconciliation remain open. No invented new local research or arbitrary publication authorization.
- National Worker test now derives its expected path count from the actual packaging manifest rather than stale fixed arithmetic; all 11,534 paths are exercised. Python integration tests distinguish historical owner inventory from current candidate inventory.

## Verification and outstanding work

Focused source tests: 18 passed / 18 (current geographic route audit, NYC bounds, provider families and price IDs, weak-sample guard, actual data Worker path contract, mobile order, JSX/TS syntax). Python integration: 8 passed / 8. Source-import scan: 313 files, no syntax errors; generated SSR template is absent until its generation step, with pre-existing undeclared-import warnings. Full Node regression on the corrected source: 605 passed, 37 failed, 642 total. Several failures are intentional differences from the old layout/SEO/copy contracts; historical archive and other failures remain unresolved. See included logs for broad historical regression output; older tests assert the superseded layout, old copy, old route counts and unavailable historical evidence. No full clean regression claim is made.

**Still required:** source-backed geographic acquisition for non-exact routes, genuine editorial improvements for unresolved city/weak-sample records, complete visual QA of the new provider profiles/maps at desktop/mobile sizes, remaining regression reconciliation and actual request/asset endpoint checks. Production build/deployment is excluded by instruction. React dependencies are not installed in this workspace; source changes are not represented as screenshots or a confirmed render.

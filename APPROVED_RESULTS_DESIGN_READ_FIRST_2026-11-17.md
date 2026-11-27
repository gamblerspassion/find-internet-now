# FIND INTERNET NOW — APPROVED RESULTS DESIGN — FULL NATIONAL SITE

**Release:** 2026-11-17 / approved desktop and mobile results-page treatment.  
**Source:** Complete Find Internet Now national website, continuing from FIN_FULL_NATIONAL_SIGNAL_RESULTS_RESTORED_2026-11-17. Not a demo or a sample-data substitute.

## Visual specification

The two user-approved images in `design-reference/` are the visual design target:

- `APPROVED_RESULTS_DESKTOP_REFERENCE.png` — tight branded provider rows, blue ORDER buttons, large SIGNAL map, clean two-column composition.
- `APPROVED_RESULTS_MOBILE_REFERENCE.png` — compact location header, local SIGNAL map, stacked branded cards with a single large ORDER button.

**These design references contain illustrative provider combinations, prices, speeds, and map colors.** The website must NOT copy them as market facts. Use real partner eligibility, current sellable plans only, network evidence, and existing SIGNAL assets.

## What changed (real React site)

- `frontend/src/pages/Zip/ZipHero.jsx`: compact heading, real SIGNAL map ahead of the cards on mobile; 51/49 desktop layout via scoped CSS; map expand; research moved out of the first screen, not removed.
- `frontend/src/components/providers/ProviderCard.jsx`: compact brand/logo, technology, reported maximum speed, live-current price if legitimately available, and one blue ORDER action for orderable options. No Map/Compare/Why-this-provider subactions. FCC-only networks remain accessible separately, not misrepresented as carrier-approved offers.
- `frontend/src/components/providers/ProviderList.jsx`: approved partner/sellable offers first, more reported networks below, filters and comparison in quiet lower controls. Mobile initial 3, desktop initial 6, with expansion.
- `frontend/src/components/providers/ProviderAction.jsx`: consistent **Order [Provider]** action; internal requests go to the existing provider-preserving order-request form, Starlink uses ONLY its configured, tracked external destination.
- `frontend/src/components/providers/CommercialCandidatesPanel.jsx`: other matching ZIP partner paths shown as proper offer cards, including Starlink when its signed-off URL is present. No invented URLs or prices.
- `frontend/src/components/providers/MobileCompareTray.jsx`: comparison preserved as a secondary feature; ORDER buttons use the approved styling.
- `frontend/src/components/map/MarketMap.jsx`, `frontend/src/components/map/MapOverlays.jsx`: existing real SIGNAL G2 layers and focus retained; desktop legend expands, and map-selected ORDER action uses approved blue styling.
- `frontend/src/pages/Zip/ZipPage.jsx`: retains partner-specific name/plan when opening existing order-request flow.
- `frontend/src/components/checkout/OnlineRequestDialog.jsx`: identifies provider in title, and truthfully confirms this is order intake, not a completed carrier order.
- `frontend/src/data/providers/logoDev.mjs`: explicit logo-domain aliases for AT&T Fiber, Frontier Fiber and Verizon Fios.
- `frontend/src/index.css`: scoped `fin-results-*` desktop/mobile layout and design system, without changing homepage or lower SEO page styles.

## Preserved unchanged

- `frontend/src/pages/Zip/ZipSections.jsx` — source-backed research sections, comparison, speed, nearby ZIPs, FAQs, methodology and citations. SHA256: `89dbbdafde8d8ff88a6199c0047038fb11f1f2b625d3f895be14fe37a8337f2b`.
- `frontend/src/seo/indexEligibility.js` SHA256: `95b4b4a8bb76b2bc7c03db88efcf767a2d1adb6e70871e5b971155cd7ca66b6`.
- `frontend/src/seo/sitemap.ts` SHA256: `716b5f7937eaf7511dd1ef50eed8ec1ba46910c737ce3a5874e96b50a5deda39`.
- **918/918** market shards, **918/918** shopping-guidance shards, **918/918** editorial shards, **41,730/41,730** ZIPs in national lookup, SIGNAL tiles, original order API, other page families, SEO publication manifest.

## Source verification

The entire set of 45 `.test.mjs` test files was executed in five bounded groups. **212 tests passed; zero failed** across these runs. Logs are included in `release-evidence/`.

The edited JSX files were checked with the TypeScript JSX parser; CSS with `tinycss2`; both had zero parse errors.

**Not visually certified.** The environment cannot install this React application's dependencies because registry.npmjs.org does not resolve. Consequently no real React compiled build, live MapLibre tile requests, or browser screenshot comparison against the approved images has been completed here. No deploy occurred. The design must be visually QA'd in a dependency-enabled browser before launch.

## Browser acceptance steps

1. Install the project's pinned dependencies in `frontend/` and run the actual React site; configure existing MapLibre/SIGNAL data endpoints. Do not switch to placeholder maps.
2. Inspect `/zip/90210`, `/zip/10001`, `/zip/45240`, `/zip/30301` at **1440×900**, **1280×800** and **390×844**. Compare the FIRST SCREEN to both approved reference images.
3. Check actual local camera, genuine ZIP boundary (when available), real multicolor published coverage layers, nearby geography, zoom, recenter, legend, provider selection and tile errors. Never fabricate missing overlays.
4. Check nonwrapping logos/names, compact card heights, first ORDER button visibility, featured placement, mobile expansion and absence of competing card buttons.
5. Confirm an internal provider order action preserves provider, ZIP/address draft, optional selected plan, and writes to the existing Google Sheet. Confirm Starlink uses the configured tracked checkout link only.
6. Inspect the *entire* rendered page below the hero; all ZIP intelligence, comparisons, speeds, FAQs, sources, and methodology must remain present and index controls unchanged.

This archive contains the complete working-source project. Use it as the next website development base; do not reapply older partial patches over it.

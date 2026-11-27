# Find Internet Now — City-first map and single-program implementation

**Date:** November 23, 2026  
**Artifact:** Overlay patch for the authoritative Find Internet Now master source, not a replacement website or deployed production build.  
**Apply to:** Nov23 FCC-evidence-integrated audited website master (or the Nov22 audited master after applying the Nov23 FCC-evidence integration).

## Source-derived facts and decisions

- The locked V1 URL budget is **40,480 proposed canonical content pages**, including **26,702 city/locality pages** and **6,563 retained differentiated ZIP/local pages**. These are targets, not 40,480 production-verified pages.
- The city/ZIP map review finds **22,177** official Census city-outline identifiers, **49** pre-existing ZIP-context polygons, and **4,476** cities newly supplied with source-associated ZCTA identifier lists. The map must label the last two **"Associated ZIP areas · not city limits"** rather than claiming they are municipality outlines.
- All **26,702** proposed city pages have an identified map camera path: **15,705 original city camera entries** and **10,997 ZIP-derived fallback camera entries**. They are source-level assets and have not yet been visually checked across all 26,702 routes.
- **24,057** proposed single-ZIP to city canonical navigations are staged in **812** prefix shards. Routing is **disabled** until the city release, server-side permanent redirects, and tests are ready.
- The commercial program index supports **12 programs**, including wired, T-Mobile Fiber, T-Mobile Home Internet, AT&T Internet Air and Starlink. One ZIP and one program are fully valid for city shopping.
- The original city publication rule rejected one-ZIP cities. The new `cityEligibility` no longer requires two ZIPs, and never requires two provider programs. Its editorial gate still requires a real source-backed local finding and review.
- The original two-ZIP threshold for **separately indexed provider-in-a-city articles** remains in `providerCityEligibility`. It never controls whether the provider/plan can appear on the primary **city shopping page**. A two-provider comparison tool remains hidden when there is only one provider, which is appropriate and does not hide the provider.

## Exactly what the map does

### State page
- Satellite SIGNAL map remains.
- Click a ZIP pin/area: use `/zip/{zip}` while the release switch is off; after V1 launch, use the canonical city URL for a consolidated ZIP, or retain `/zip/{zip}` for a differentiated local area.
- The switch lives at `public/data/seo/city-first-map-navigation-release.json` and is **false** by default.

### City page with a Census place polygon
- Display the existing mint/glowing Census place outline, locally focused camera, and underlying ZIP markers. No new map tile engine.
- Clicking a ZIP **associated with the current city** zooms that ZIP within the current city page, showing a “Viewing ZIP” indicator and “All city areas” reset; it does not navigate back to the same city URL.
- Clicking a ZIP from another city uses canonical routing, gated by the V1 release switch.

### City page without a Census place polygon
- Use an existing approved ZIP-context polygon where present; otherwise draw the real associated ZCTA shapes from the existing `signal-zcta` vector layer using the new `city-zcta-ids/{state}.json` shards.
- The map legend says **"Associated ZIP area(s) · not city limits"**, so an approximate postal catchment cannot masquerade as municipal boundaries.
- Use the 10,997 ZIP-derived city cameras when original city cameras are missing; preserve map controls and satellite style.

### Distinct local ZIP page
- Preserve the approved V14 `ResidentialZipMap` with actual ZIP outline, independent URL, provider cards, and original ZIP research. The map patch does not remove those pages.

## How one provider gets onto the page

1. `loaders.city` already loads `getPartnerCityEvidence(state, slug)` from the commercial program inventory.
2. `selectCityPartnerPrograms` intersects candidate ZIPs with city ZIPs and returns each existing commercial program in established rank order. **No two-ZIP or two-provider gate** is applied.
3. `CityPartnerOffers` appears on the city page as the primary shopping module. A program appears even if `cityBrands` editorial data contains zero provider articles.
4. Program-specific plan examples are selected by **programId** (so AT&T Fiber and AT&T Internet Air cannot share plans). Historical prices are filtered out; when current plan figures are missing, show a program CTA without inventing prices.
5. T-Mobile Fiber retains its existing catalog brand ID `metronet`; T-Mobile Home Internet retains `tmobile`. Their brand naming and programs stay separate.
6. Starlink retains its tracked external CTA. One Starlink program can lead a city.
7. Restricted Xfinity outside the Ohio/Indiana sales scope remains excluded; all upstream territory-scoping rules are preserved.
8. The previous FCC/editorial `localBrands` section is retained as supplemental research/provider navigation, not a requirement for showing an actual commercial program.

## Actual changed files and assets

- `src/seo/indexEligibility.js` — no arbitrary city two-ZIP rule; source-backed one-program city exception.
- `src/content/cityPartnerPrograms.mjs` — one city-program selector, multiple technology products can share a parent brand safely.
- `src/components/providers/CityPartnerOffers.jsx` — partner program cards and request/Starlink CTAs.
- `src/pages/Area/AreaPages.jsx` — primary city commercial offers, per-program request plan selection, same-city map ZIP selection and zoom.
- `src/components/map/RegionalMap.jsx`, `src/components/map/MapCanvas.jsx` — selected-ZIP focus and canonical map navigation.
- `src/components/map/region/resolveRegionOutline.mjs`, `src/components/map/engine/signalEngine.js` — truthful Census place/ZCTA outline fallback.
- `src/content/cityFirstMapRouting.mjs`, `public/data/seo/city-first-map-navigation-release.json` and **812** prefix shards — disabled canonical ZIP-to-city navigation stage.
- `public/signal/assets/region-ids/city-zcta-ids/` — **51** state files, describing **4,476** missing municipality-outline routes using source-associated ZCTAs.
- `workers/fin-site-data/index.js` — server data allowlist for new public map navigation shards.
- `scripts/build-city-first-zip-map-routes.py` and `scripts/build-city-zcta-map-context.py` — reproducible asset generators.
- `scripts/preview-city-first-editorial.mjs` — writes an editorial candidate preview; optional `--apply` writes **PENDING_RENDER_QA**, not published QUALITY_CANDIDATE status.
- `research_inputs/city-first/` — the locked URL and ZIP migration registers used to generate these assets.
- Added and updated regression tests.

## Verification

- Source-level suite: **385 passed / 387 tests**. The two failures both require `public/signal/assets/provider-cells/by-prefix` which is **absent from the Nov22 audited source**. Verified the exact two tests also fail on the untouched Nov22 source, with 3/5 other baseline map tests passing. They are **pre-existing asset gaps**, not a new map-code regression.
- New tests verify one-ZIP/one-provider city eligibility, single Starlink, T-Mobile Fiber vs Home Internet, AT&T Fiber vs Internet Air, Xfinity scope, 4,476 ZCTA fallback routes, ZIP navigation disabled/enabled, and Forest Park (OH) as a real source record.
- `npm run build:spa` attempted, but **CRACO is not installed** in the checked-out source. A compiled production build, real browser rendering, deployed redirects, and live ordering have **not** been verified.
- All new ZIP-to-city maps are **staged and disabled**. No existing ZIP routes were deleted and no production sitemap or SEO manifest was silently modified.

## Release sequence (required, not optional)

1. Overlay the patch on the audited master that already contains the Nov23 FCC evidence integration.
2. Restore the missing original `provider-cells/by-prefix` SIGNAL asset directory from the canonical map delivery before claiming full map coverage. Confirm the original two failing tests pass.
3. Install pinned frontend Node dependencies, run full tests and `npm run build:spa` / SSR & prerender tasks.
4. Use the editorial preview to assess city pages. Publish only content-approved city routes with source-backed city insights, then generate a new SEO release manifest and actual site prerenders. Do not flip the city eligibility flag globally without content review.
5. Confirm every proposed 24,057 ZIP destination is live and has appropriate city content. Configure server-side 301/308 redirects, update sitemaps and internal links, and only **then** change the map navigation release switch to true.
6. Perform real browser QA for single-ZIP/single-program cities (Forest Park is useful), multi-ZIP cities, states, retained local ZIP pages, outline fallback, map clicks/zoom/reset, mobile layout, and provider order flow.

**No new national city list is needed. This patch connects the already-selected city-first architecture with the actual map and single-program shopping code.**

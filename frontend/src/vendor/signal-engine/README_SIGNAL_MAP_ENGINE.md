# Internet 4 ALL × SIGNAL — National map and shopping data engine (November 1, 2026)

**Stage: developer-complete local source/data integration; NOT signed off for production deployment.** This release implements the map/data work in the existing Astro website rather than introducing a separate prototype. Nothing was deployed to live internet-4-all.com, Netlify, Cloudflare R2 or GitHub.

## What is present

- One `src/components/SignalMapHero.astro`, inserted into the original **home, state, city, ZIP and neighborhood** templates. Existing routes, site layout, below-hero content and serious-buyer `/check-availability` page are kept.
- MapLibre GL JS 5.6.2 port of the persisted G211/G212 map, camera/flight logic, H3 coverage technologies, layers, official ZIP outlines and stage selector. Uses **the same V19 dark Esri satellite styling** as the G2.12 stage. The public U.S. shade is built from official Census state/territory outlines and served locally (no live geopolitical boundary fetch).
- **41,721** compiled market records, sharded into **918** `public/signal/data/signal/markets/{first3}.json` files. UI/browser loads only the relevant prefix; no embedded 41K dataset or live BroadbandMap lookup.
- Existing 918 G211 raw FCC market lookup shards, nationwide official boundaries/cameras, **893** genuine provider-H3 selectors, and six real local PMTiles archives: state, county, place, ZCTA, r4 and r6. The separately archived national r8 PMTiles is **1.3 GB** and **not included**; set `window.SIGNAL_TILES_BASE` to an R2 endpoint with HTTP Range/CORS to use it. Provider-specific detailed real H3 cells can also be converted to exact on-demand polygons by h3-js after selecting a network, without fabricating ZIP-wide availability.
- R13 approved advertised pricing snapshots (Frontier, Kinetic, Optimum, EarthLink, Brightspeed) matched to relevant ZIPs, with a featured advertised **research option** and visible tiers when there is a source. Out-of-program reference prices are NOT promoted to accepted retail offers. No claim of household availability; all `shopping.active_order = false` until a current agreement and address qualification exist. AT&T Fiber is not featured as an active offer.
- Real provider logos from the original website public assets; original `/check-availability?zip=...` flow preserved for address validation. **No change to Apps Script, order collection, payouts or SEO URLs.**

## How to run (inside existing Astro website)

The full package contains the modified existing Astro project; this is NOT a standalone replacement website. Install dependencies as in your original project, then:

```bash
cd zipper-internet4all-website
npm install
npm run dev
```

Use your existing routes (`/`, `/internet-providers/ohio`, a city route, `/internet-providers/zip/45246`, a neighborhood route). Static map data is under `public/signal`. Live imagery loads from Esri World Imagery. The interactive engine is MapLibre GL JS 5.6.2; no Mapbox token or API is used. Browser needs network access to the Esri imagery endpoint and the pinned MapLibre/PMTiles libraries.

`public/signal/config.js` controls the standard MapLibre v8-style Esri raster basemap and the PMTiles overlay origins. No Mapbox Studio style or Static Images API is involved. MapLibre does not automatically understand `.pmtiles` archive URLs: the bundle loads the Protomaps PMTiles client, calls `maplibregl.addProtocol('pmtiles', protocol.tile)` once, and sources use `pmtiles://` URL schemes. To serve the separately generated national high-resolution r8 tile, publish all seven PMTiles archives on a range-capable R2/CDN origin and configure `window.SIGNAL_TILES_BASE = 'https://your-tiles-origin'` before `config.js` loads.

The map client reads:

- `/signal/data/signal/markets/452.json` → ZIP 45246 product/coverage/research facts, advertised approved catalog where source matched; no live availability claim.
- `/signal/assets/markets/by-prefix/452.json` → FCC network observations and ZIP reporting fields.
- `/signal/assets/official-cameras/by-prefix/452.json` and `/signal/assets/boundaries/by-prefix/452.json` → official geometry/camera.
- `/signal/assets/provider-cells/by-prefix/452.json` → precise FCC-sourced H3 network cell IDs.
- `/signal/assets/tiles/*.pmtiles` → streamed viewport-only vector overlay data; hosting **must support 206 Partial Content**, `Accept-Ranges: bytes`, and access-control headers when served cross-origin.

Always keep partner agreement/rate files, private research SQLite and raw 26M observations outside the public directory. Static assets are intentionally substantial; place large tile/data products behind a versioned CDN instead of inflating every HTML page.

## Acceptance already checked (local)

`MAP_ENGINE_QA.json`: **25 passed / 0 failed** static/data/route integrity checks. Specific checks: 41,721 ZIPs, 918 JSON prefix files, 893 selectors, 33,712 official bbox references, source-safe approved price fields, no activated order route, all 5 Astro source files, all 6 local PMTiles header signatures, and correct Ohio vs Canada US exterior mask.

Additional inherited G2/G212 JavaScript Node test suites pass for camera behavior, PMTiles metadata, network H3 geometry, native order policy and layer logic. Browser-like market-client loader exercised five U.S. ZIPs with cache reuse and no external service. The preview uses an Esri export URL consistent with the V19 satellite layer; tests validate preview race handling. MapLibre flight testing prevents the previous unsupported Mapbox-only preload option from triggering duplicate camera movement.

## Remaining **production blockers** — do not misrepresent as passed

1. **MapLibre/Esri imagery**: the original V19 satellite raster-style rendering and matching Esri static-preview path require visual browser verification. There is no Mapbox requirement. Live browser connection is blocked in this execution environment. A Chromium localhost attempt was blocked by administrator, so no trustworthy real imagery screenshots/performance numbers can be supplied.
2. **High-detail national vector imagery**: r8 source exists in Drive (~1.3 GB), but is not deployed to a publicly Range/CORS-compatible R2 URL. Source-only per-provider H3 polygon fallback is present; public nationwide r8 cover tiles are not certified here.
3. **Commerce publication**: advertised prices are from a dated approved catalog snapshot, not freshly reauthorized offers; current partner channels/territory approvals and valid order routes must be configured from owner documents before any order button is enabled. A real Apps Script order, confirmation email and payment flow were not submitted.
4. **Astro production/build and mobile proof**: source integration and Node syntax/static tests passed; actual `npm run build`, real-device Safari/Android rendering, screenshots, zero-white-frame checks and LCP/INP/CLS must run in an unrestricted environment with project dependencies. No public website changes were made.
5. **Municipal and neighborhood geometry**: official place PMTiles are included, but the G2 controller's city camera currently uses the documented union of *associated ZCTA* bounds, not a certified exact municipal polygon; neighborhood uses its reference ZIP when no independently supported polygon exists. That is correctly labeled, not presented as exact place coverage.

**Next launch gate**: verify the MapLibre/Esri V19 live map and cold static preview, serve all 7 PMTiles (including r8) on R2 with Range/CORS, run `npm run build`, test 5 real routes with mobile Safari/Chromium, authorize actual offers, execute a non-production end-to-end order/rollback. The rest of the R47 60 research applications/SEO page-body compiler is deliberately deferred as requested.


## November 1 correction: MapLibre, not Mapbox
The old release accidentally imported the Mapbox GL SDK from an outdated master-plan requirement. This corrected release uses the user-approved V19 MapLibre 5.6.2 SDK and PMTiles protocol adapter with existing Esri imagery, no Mapbox token, no Studio style, no Static Images API. Original FCC data, ZIP selection and checkout routes remain unchanged. This runtime has been syntax/unit tested; external browser visual parity remains unverified.

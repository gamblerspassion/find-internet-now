> **Current V5 update (2026-11-15):** 20 V11 jurisdictions are integrated. The site contains **19,302** speed-enriched ZIP markets, compared with **11,687** in V4. The remaining 36 jurisdictions are not yet locally merged; see `SPEED_DATA_INTEGRATION.md` for the approved merge script, on-demand R2 adapter and QA. Historical V1/V2 counts below are retained only to explain the older stage.

# DATA_INTEGRATION.md — Find Internet Now frontend

This frontend is a presentation layer for the **existing** national data engine (ZIP3 market
shards, research findings, provider records) and the **existing SIGNAL G2 MapLibre GL JS 5.6.2
engine**. It doesn't add a new FCC database, a new geographic engine or new research math.

```
frontend/src
├── types/                 market.ts map.ts provider.ts research.ts speed.ts offer.ts
├── config/                site.ts (env), technologies.ts, mapTheme.ts, states.ts
├── data/                  ← no React in here
│   ├── client/            http.ts (fetch + gzip + de-dupe), resourceCache.ts (SSR/hydration cache)
│   ├── schemas/guards.ts  shard validation, ZIP padding
│   ├── adapters/          marketAdapter, lookupAdapter, researchAdapter, researchIndexAdapter,
│   │                      geoAdapter, signalGeoAdapter, offerAdapter, shoppingAdapter
│   ├── providers/         providerRegistry.ts
│   ├── fixtures/README.md (fixtures themselves are in public/data/)
│   ├── routeLoaders.js    route → data loader (shared by prerender + client)
│   └── index.ts           the public data API
├── vendor/signal-engine/  EXISTING SIGNAL engine source, copied unmodified (+ README/QA/astro reference)
├── components/map/engine/ signalEngine.js (adapter), registry.js, shared.js, maplibreEngine.js (fallback)
├── components/…           map, search, providers, comparison, research, charts, layout
├── pages/…                Home, Zip, Area (state/city), Provider, Compare, Research, Explore, Static
├── seo/                   Seo.jsx (head + JSON-LD), sitemap.ts
├── ssr/entry-server.jsx   prerender entry
└── styles/tokens.css      design tokens (Tailwind maps to them in tailwind.config.js)
scripts/prerender.mjs      static generation (SSG)
```

## 1. Where the base URLs are configured

All configuration comes from env vars (see `frontend/.env.example`; none of them are secrets):

| Variable | Purpose |
|---|---|
| `REACT_APP_DATA_MODE` | `fixtures` or `production` |
| `REACT_APP_MARKET_DATA_BASE_URL` | Root of the market release (R2 / CDN / API). Fixtures: `/data` |
| `REACT_APP_MARKET_SHARD_PATTERN` | Shard path, default `markets/{prefix}.json` (`.json.gz` supported) |
| `REACT_APP_GEO_DATA_BASE_URL` | Root of generic geometry (`layers.json`, boundaries) |
| `REACT_APP_GEO_BOUNDARY_PATTERN` | e.g. `boundaries/zcta/{geoId}.geojson`. If it's empty, no boundary is fetched |
| `REACT_APP_SIGNAL_ASSETS_BASE` | Existing SIGNAL `public/signal/assets/` origin (markets/by-prefix, provider-cells, official-cameras) |
| `REACT_APP_SIGNAL_TILES_BASE` | Range/CORS PMTiles origin (state, county, place, zcta, h3_r4, h3_r6[, h3_r8]) |
| `REACT_APP_SIGNAL_ENABLE_R8` | `true` once the 1.3 GB r8 archive is on R2 |
| `REACT_APP_SIGNAL_DEFAULT_LENS` | SIGNAL lens: `night`, `fiber`, `cable`, `broadband` or `off` |
| `REACT_APP_MAP_ENGINE` | `signal` (default, existing engine) or `basic` (plain MapLibre fallback) |
| `REACT_APP_MAP_STYLE` / `REACT_APP_MAP_STYLE_URL` | `light` + a vector style URL (default OpenFreeMap Positron), or `v19-night` for the original Esri satellite style |
| `REACT_APP_COMMERCIAL_BASE_URL` | Commercial offer feed root |
| `REACT_APP_FEATURED_PROVIDER_ID` | Forces the featured provider. It only applies where that provider is both reported and shoppable |
| `REACT_APP_AVAILABILITY_ENDPOINT` | Address qualification POST endpoint. If it's empty, results are reported as "pending" |
| `REACT_APP_GEOCODER_ENDPOINT` | Future address autocomplete |
| `REACT_APP_SITE_URL` | Canonical origin for metadata and the sitemap |

## 2. Connecting the ZIP3 market shards

`data/adapters/marketAdapter.ts → getMarketByZip(zip)`:
1. Validates a 5-digit **string**. Leading zeros are kept: `04945 → 049`.
2. Builds `{BASE}/markets/{prefix}.json` from the configured pattern.
3. Loads that one shard (de-duplicated and cached per prefix). It never loads the national set.
4. Reads `shard.markets[zip]`.
5. Normalizes the record into `MarketViewModel` and keeps the untouched record in `.source`.
6. Caches the result and returns a `LoadState`: `success | partial (missing: [...]) | not_found | error`.

Compressed shards: set the pattern to `markets/{prefix}.json.gz`. If the CDN does not send
`Content-Encoding: gzip`, the client inflates the file with `DecompressionStream`.

## 3. How market JSON is normalized

| Source field | View model | Notes |
|---|---|---|
| `zip, area_label, state, geo_basis, network_data_status, source_periods` | same, camelCased | periods may be strings or `{label}` |
| `hero.center / bbox / zoom / city / headline / subhead` | `camera`, `city`, `headline` | used for the map camera only |
| `networks[]` | `ReportedNetwork[]` | `provider_id, provider_name, technology` (FCC code or name), `max_down_mbps, max_up_mbps, coverage_pct, location_count` |
| `speed_summary[]` | `SpeedSummaryRow[]` | by technology |
| `findings[]` | `ResearchFinding[]` | `finding_id, type, question, headline, explanation, measurements[{key,label,value,unit,compare_value,provider_id,zip,emphasis}], chart_type, source_period, evidence_refs, geo_context` |
| `official_border_peers[]` | `BorderPeer[]` | `zip, area_label, state, network_count, wired_network_count, fiber_pct, max_down_mbps` |
| `research.{summary, methodology, sources, faqs, buying_guidance}` | `MarketResearch` | |
| `seo.{title, description, canonical_path, h1}` | `MarketSeo` | if a field is missing, a template value is used |
| `qa.{status, warnings}` | `qa` | warnings are shown under Sources |

If your field names differ, change **only** `normalizeNetwork / normalizeSpeed / normalizePeer /
normalizeFinding` (in `marketAdapter.ts` and `researchAdapter.ts`). The UI consumes view models only.

**Research → chart mapping** (`researchAdapter.ts`). `type` picks a default chart; `chart_type` overrides it:
`network_competition→bar_h`, `speed_comparison→speed_ladder`, `geographic_difference→delta`,
`alternatives→list`, `concentration→share`, `head_to_head→versus` (`geo_context.label = "a|b"`),
`highlight→stat`. A section renders only when the record supplies findings of that kind. Nothing is invented.

Other indexes:
- `lookup/locations.json` holds `{zips:[{zip, area_label, city, state, center}]}` and powers search, state, city and the sitemap.
- `overviews/states/{ST}.json` and `overviews/cities/{ST}/{slug}.json` are optional precomputed overviews. Without them, the overview is built from up to 24 ZIP markets.
- `providers/registry.json` holds identity only.
- `research/index.json` holds articles.

## 4. Map: the existing SIGNAL engine and geographic layers

`vendor/signal-engine/` holds the uploaded SIGNAL source, **unmodified**: `SignalG2Map`, the flight
director, provider zones, night coverage, clients, `config.js`, CSS, the QA files and a reference copy
of the Astro hero. `components/map/engine/signalEngine.js` is a thin adapter. It wraps `SignalG2Map`
in the FIN `MapController` contract (`types/map.ts`):

| MapController | SIGNAL call |
|---|---|
| `flyTo(camera)` | `SignalG2Map.focus({center, bounds, zoom, boundary, purpose})` (SIGNAL flight director) |
| `setBoundary(b)` | `SignalG2Map.setBoundary(feature)` |
| `setCoverageLayers(layers, sel)` | a single fiber/cable filter maps to `setLayerMode(lens)`; an `h3` layer maps to `showProviderCoverage({market, networkId, verifiedCells})`; generic GeoJSON/PMTiles layers are drawn by `shared.js` |
| ZCTA click | SIGNAL `onZipClick` navigates to `/zip/{zip}` |
| `destroy()` | `SignalG2Map.destroy()` |

SIGNAL keeps ownership of PMTiles protocol registration, the Census/ZCTA/H3 PMTiles overlays (pass
`REACT_APP_SIGNAL_TILES_BASE`), lenses, camera flights and verified H3 provider zones. The adapter
only adds a light restyle on top: the basemap and the `signal-selected-*` paint. Set
`REACT_APP_MAP_STYLE=v19-night` to get the original Esri satellite look back. To swap in a newer
engine build at runtime, call `window.FIN.setMapEngine(engine)`.

**SIGNAL modules in use:**
- `SignalG2Map` is the map itself, with `SignalFlightDirector`, `SignalNightCoverage` lenses, `SignalProviderZones` and the `SignalV19SatelliteStyle` basemap.
- `SignalG2Controller` handles ZIP, state, city and home focus once `REACT_APP_SIGNAL_ASSETS_BASE` is set. That brings in `SignalMarketClient`, `SignalContextClient`, `SignalGeometryClient`, `SignalCameraClient` and `SignalCustomerPresentation`.
- `SignalG2Offers.selectMarketOffers` and `SignalOrderBridge.resolveOrderHref` gate commercial offers (see §6).

The FIN map UI exposes the engine's features through `components/map/SignalLensPanel.jsx`:
- **Basemap** switches between Map (light vector) and Satellite (the original SIGNAL V19 Esri imagery).
- **Geographic lens** offers Auto, Night, Fiber, Cable, Broadband and Base only. These are SIGNAL `setLayerMode` lenses, and Auto follows the technology filter chips.
- **USA home** flies back through SIGNAL `home()`.
- An attribution line credits SIGNAL G2 · MapLibre 5.6.2 · Esri / OSM · FCC · Census.

Without the SIGNAL assets and tiles (the code-only package doesn't include them), the lenses switch state
but have no PMTiles to draw. The panel says so ("Coverage PMTiles not connected").

Geometry stays separate from statistics. That's `data/adapters/geoAdapter.ts`:
- `getMapGeometry(geoId)`: ZCTA boundary from `REACT_APP_GEO_BOUNDARY_PATTERN`.
- `getProviderCoverageLayer(providerId, geoId, name)` looks in this order:
  1. layers registered at runtime (`window.FIN.registerCoverageLayer(layer)`)
  2. SIGNAL assets (`signalGeoAdapter.ts`): `markets/by-prefix/{p}.json` (`signal-market-delivery-v1`) plus `provider-cells/by-prefix/{p}.json` (`signal-provider-h3-cells-v1`). This produces a `kind:"h3"` layer, which SIGNAL validates and renders with `verifiedCellZone`.
  3. the generic manifest `{GEO}/layers.json`: `{layers:[{id, provider_id, technology, kind:"geojson"|"pmtiles"|"vector", url, source_layer, geo_ids, source_period}]}`.
- If none of these has a layer, it returns `available:false`. The legend and provider card then say the detailed layer is unavailable, and the overlay stays off.

**Never fabricate.** Percentages are never converted to polygons. SIGNAL's `zipAggregateZone`
also deliberately paints nothing.

## 5. Provider selection ↔ map sync

There is one `SelectionProvider` per market (`hooks/useSelection.js`):
`{zip, providerId, technologies[], selectedFeatureId, compare:{enabled,a,b,view}, speedMetric}`.

The provider cards, the technology chips on the panel and the map, compare mode, the legend, the
active-network card and the availability dialog all read and write this one state. `MarketMap`
passes it to `MapCanvas`, which calls `setCoverageLayers(layers, selection)` on every change. A map
feature click calls `selectFeature(featureId, providerId)`.

## 6. Commercial offers (separate from reported networks)

`offerAdapter.getMarketOffers(zip)` reads `{COMMERCIAL}/offers/{zip}.json`:
`{offers:[{provider_id, sellable, featured, cta_label, disclaimer, plans:[{plan_id, name, technology, download_mbps, upload_mbps, price_monthly, promo_terms, verified_at, is_demo}]}]}`.

`shoppingAdapter.buildProviderOptions` joins offers onto reported networks:
- A reported network without an offer shows as **"Reported only"**.
- A provider can be featured only if it is reported here **and** sellable.

The adapter also accepts the **existing SIGNAL catalog format**: `{catalog:[…], active_agreements:{…}}`.
That format is filtered by SIGNAL's own `selectMarketOffers(catalog, zip, agreements, state)`, and each
order link is built with `resolveOrderHref()`, so only approved hosts and routes appear. Never put
compensation or partner terms in this public payload. Ideally, generate the per-ZIP files server-side.

## 7. Address qualification

`checkAddressAvailability({line1, unit, zip, providerId})` POSTs to `REACT_APP_AVAILABILITY_ENDPOINT`
and expects an `AvailabilityResult`: `qualified | not_qualified | pending | error`. With no endpoint
configured, it returns `pending / not_connected` and says the address was **not** checked. The
dialog keeps the "Geographic estimate · not a qualification" panel visually separate. To keep the
existing `/check-availability?zip=` flow (the SIGNAL `addressCheckUrl` / Apps Script modal), set
`REACT_APP_ADDRESS_CHECK_URL`. The dialog then links there. When an offer carries a SIGNAL-approved
order route, the dialog also shows "Continue to the provider's order check".

Provider logos: set `logo_url` in `providers/registry.json`. The original site's logo files weren't in
the code-only package, so brand-colour monograms are shown until they are supplied.

## 8. SSR / prerendering (working now)

`yarn build` runs `craco build` and then `node scripts/prerender.mjs`:
1. esbuild bundles `src/ssr/entry-server.jsx` for Node. MapLibre stays client-only.
2. `collectPaths()` lists the routes from lookup, providers and research (published ZIPs only).
3. For each path, the matching route loader runs, the page is rendered with `react-dom/server` plus `StaticRouter`, and title, description, canonical, OG and robots tags are injected. JSON-LD (BreadcrumbList, FAQPage, Article, WebSite) is written inline. The data is embedded as `window.__FIN_PRELOAD__`, and the page is written to `build/<path>/index.html`.
4. `sitemap.xml` and `robots.txt` are written.

The client calls `hydrateRoot` when preloaded HTML is present, and the map mounts after hydration.
Headings, comparison tables, findings, FAQs, citations and internal links are all in the static HTML.

**Scaling to 30k+ pages:** the same script works against the real release. Point
`REACT_APP_MARKET_DATA_BASE_URL` to the R2 origin (http fetch) or to a local copy of the shards, and
make sure `lookup/locations.json` lists every published ZIP. For incremental builds, either shard
`collectPaths()` by prefix (for example run one job per ZIP3), or serve `render(url)` from a Cloudflare
Worker / Node function with CDN caching. Host `build/` on any static host that maps `/path/` to
`/path/index.html`, with a fallback to `/index.html` for client-only routes.

## 9. Demonstration-only features

- Everything in `public/data/` is a **fixture** (`_fixture: true`, with a visible "Demo data" badge). Provider names are real; every number is demo data. There are no prices, no promotions and no coverage geometry.
- No coverage geometry is bundled, so overlays stay inactive until SIGNAL assets or tiles are configured.
- Address qualification and geocoding aren't connected: results show as "pending".
- The homepage platform figures (41,730 ZIP markets / 918 shards) are static copy taken from the brief.
- Contact, Privacy and Terms pages are placeholders. No legal company information was invented.

---

## 2026-11-15 — Actual V1.2 National Data Integration (verified local source package)

The old fixture-first documentation above described the Emergent export **before integration**. The current source package now contains:

- **918 original V1.2 market JSON shards** under `frontend/public/data/markets/`, representing **41,730 ZIP records**; the JSON facts were copied unchanged.
- National search lookup under `frontend/public/data/lookup/locations.json` (41,730 ZIPs); sample pre-render market list under `lookup/prerender-zips.json` (260 ZIPs).
- FCC-derived reporting identity registry (2,773 operator IDs). A reporting identity is **not** an active sellable provider.
- Updated `marketAdapter.ts` and `researchAdapter.ts` mapping the real field names; no fictional pricing or coverage metrics.
- Real V1.2 speed records on the **189 ZIPs previously enriched**, with no manufactured speed values elsewhere.
- Empty commercial offers. Production purchasing and address qualification await approved effective-dated catalog and endpoint configuration.
- Explicit MapLibre G2 light-vector basemap default. The inherited Esri satellite basemap is still optional; this does not replace the map engine.
- 260-URL pre-render sampling by default; set `FIN_PRERENDER_MODE=all` only after validating source quality and host performance.
- Individual finding evidence references linked to FCC/Census source labels.

**Current scope boundaries:** No new national geometry/ZIP camera dataset was included; configure `REACT_APP_SIGNAL_ASSETS_BASE` and `REACT_APP_SIGNAL_TILES_BASE` with the already-built, separately stored geographic assets. This source is not live or visually/browser-verified here. Full `npm install`/`npm run build` was not completed in this environment. Consult `../INTEGRATION_README.md` and `../INTEGRATION_QA.json` for the current handoff.

# Find Internet Now — Current Product Source, Brick 4 (November 15, 2026)

**Continue from this Brick 4 source. Do not revert to V5, Brick 2 or Brick 3.**

## Actual customer-facing changes

1. **City maps:** Restored local map positions for 4,430 additional cities from actual SIGNAL ZIP camera source files. The other 8,150 cities without a credible source position use a wider state map instead of a made-up point or reset to the U.S. view.
2. **ZIP map focus:** A postal ZIP can use the recovered camera even if the map's older network-market file is absent. Shopping information still comes from the national site market database.
3. **Coverage view:** When a provider reports multiple technologies (e.g. Spectrum cable and fiber), the map now selects a supported technology-specific H3 coverage layer instead of rejecting all overlays. Selecting a fiber/cable map filter uses the corresponding verified network when present. A chosen provider's layer is restored after location flight.
4. **Keywords:** Recomputed 10,856 archived phrases. Fixed 739 false local targets (e.g. "near me" routed to Maine; T-Mobile routed to Mobile). 3,182 in-scope buyer terms have real existing page/search destinations, 482 need separate research. Of the matches, 787 appropriately lead to national location search. This is historical targeting, not live Google data or indexed-page counts.
5. **Content:** Existing national Research60 content remains integrated: 32,911 source-backed ZIP lead findings and 7,172 additional local provider-city explanations are retained unchanged. No template spinner or automatic mass-publication has been added.
6. **Route audit:** Preserved the original 80,736 national routes. Improved the full audit runtime by reusing known provider footprints, not recomputing large national sets for every city.

## Deliverable files

- `FIND_INTERNET_NOW_FULL_SOURCE_SIGNAL_BRICK4_2026-11-15.zip`: complete working source including the original six SIGNAL PMTiles files and all geographic data.
- `FIND_INTERNET_NOW_SOURCE_BRICK4_NO_LARGE_MAP_ASSETS.zip`: identical current application code and national data, excluding only the large `frontend/public/signal/assets/` directory. Combine it with the full Brick 3 source map assets and Brick 4 city-camera delta for Drive workflows.
- `SIGNAL_CITY_CAMERA_BRICK4_DELTA.zip`: 55 per-state camera fallback assets. Extract over the same `find-internet-now/` root after applying the latest code source.
- `SIGNAL_MAP_KEYWORDS_BRICK4_QA.json`: exact source counts, code changes and limitations.
- Latest keyword-to-page map: `frontend/reports/keyword-content/KEYWORD_TO_REAL_PAGE_INVENTORY.csv`.

## Proof and limits

- 39/39 Node source tests pass; 4/4 Python keyword tests pass.
- Source inventory remains 41,730 ZIPs, 28,527 cities, 10,387 provider-city pages and 80,736 total routes.
- Six PMTiles archives have compatible headers and correct vector source-layer IDs. The archived coverage evidence contains 11,536,927 referenced H3 cells; 27,931 archived reporter/tech entries lack a matching archived summary and are not displayed as verified selections.
- The current environment cannot run a real React production build because `craco` is not installed. Do not claim browser-rendered map, Esri imagery, national SSR deployment, or retailer checkout as completed.
- The original high-resolution r8 PMTiles layer is not present in the recovered package. The existing engine uses source H3 polygon conversion when that layer is unavailable and the third-party H3 library loads.
- Current offers folder remains empty. Online service requests are **not** accepted provider orders.

## Reproduce

```bash
cd find-internet-now/frontend
python scripts/build-signal-city-fallback.py
python scripts/build-keyword-content-plan.py
python scripts/audit-signal-map-assets.py
python -m unittest discover -s tests -p 'test_*.py' -v
node --experimental-strip-types --test --test-concurrency=1 tests/*.test.mjs
node scripts/audit-all-routes.mjs
```

Do not publish national SEO pages simply because they are in the route inventory. No provider price, national network footprint or ordering claim has been invented here.

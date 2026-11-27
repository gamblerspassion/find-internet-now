# Find Internet Now — SIGNAL Map + Content + Keyword Integration (Brick 3)

This is new **working source code and recovered national map data**, not a strategy memo or a live website claim.

## What this version changes

- Restores the actual corrected SIGNAL G2 / MapLibre satellite map, official locations, geographic outlines, and six original PMTiles layers, with all 893 original provider-H3 selectors, rather than an interchangeable generic map.
- Fixes national map location focus for city/state/ZIP routes; state/map click behavior is linked to shopping.
- Uses provider-candidate source records to put documented partner options first in the existing results, without turning them into invented plans.
- Keeps ZIP editorial content from existing Research60/page-blueprints; adds source-backed provider-city local explanations.
- Compiles original historical keyword research into real page destinations; unsupported and ambiguous phrases are held for review.
- Removes the homepage's arbitrary first-16 ZIP city list and hardcoded example ZIP link.

## Source packages

- `FIND_INTERNET_NOW_FULL_SOURCE_WITH_SIGNAL_MAP_2026-11-15.zip`: complete React source and all recovered map assets in one ZIP.
- `FIND_INTERNET_NOW_SOURCE_NO_LARGE_MAP_ASSETS_2026-11-15.zip`: same code and national market data, excluding the heavyweight `/signal/assets/` directory.
- `SIGNAL_NATIONAL_MAP_ASSETS_RECOVERED_2026-11-15.zip`: complete `/signal/assets/` directory to merge into the code-only source or publish separately under its original path.

## Tests and traceable outputs

From `find-internet-now/frontend` run `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.mjs`; 32 tests passed on this source. National route and Research60 content audits are under `frontend/reports/`. Search targeting is under `frontend/reports/keyword-content/`.

## Original asset data and limitations

Recovered original corrected SIGNAL MapLibre source archive from Google Drive: `/SIGNAL_NATIONAL_MAP_ENGINE_MAPLIBRE_CORRECTED_2026-11-01.zip.part00` through `.part07`. This pack includes six local PMTiles assets, 918 camera/context/market prefix groups, 896 official boundary/camera groups, 893 provider coverage-cell prefix groups, and US mask. The separately stored national r8 PMTiles is not in this archive. Inline H3 polygons use the existing map engine's third-party h3-js loader when available.

The map uses external Esri imagery, so a working browser network and static hosting supporting PMTiles HTTP byte ranges are required. This environment lacks `craco` and cannot compile the full React app; the source and actual map-controller data tests pass, but full visual/browser acceptance is still open. Full ordering also requires an actual retailer catalog/adapter; online requests remain requests, not provider-confirmed orders.

## Preserve previous source

Brick 2 source remains unchanged. This ZIP is the forward source. It does not contain private contracts, commissions, or credential files.

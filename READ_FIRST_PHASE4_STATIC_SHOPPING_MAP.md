# Find Internet Now — Phase 4: noninteractive shopping-map integration

**November 26, 2026.** Apply this overlay to the complete 686-pass pre-build source. The earlier Phase 3 prototype does not need to be applied separately: its complete runtime catalog is included here. Do not replace the full source with this ZIP; the original `frontend/public/zip-map/geo/` shards and other national content are required. The original archive is preserved. No deployment or hosting changes were made.

## Implementation
- The actual ZIP/address hero, city/state hero, named-area hero, provider-city hero and provider-state hero mount `StaticShoppingMap` directly. These pages no longer mount the legacy interactive ZIP iframe or regional MapCanvas. The homepage artwork remains static. `/find` and `/explore` retain their existing interactive implementation for Phase 5.
- Approved Phase 2 imagery URL, raster filters, vector-road styling, label collision/suppression, mint outline, fill and pins are reused. Canvas 2D and ordinary raster image elements render the noninteractive display. No full mapping library, WebGL, iframe, zoom, pan, layer control or map-based shopping actions are needed on the shopping pages. This is a lightweight renderer, not a zero-JavaScript pre-rendered image. A future bundle/network audit must verify no interactive engine is fetched by shopping pages.
- The map follows the route identity and validated scoped ZIP selection. Existing address coordinates are temporary, verified Census-range pins; the phase 3 framing contract rejects unrelated/remote points. The selected street location can replace the ZIP pin if plausible within the available outline. Street locations with no plausible local geometry do not get fabricated pins. Map requests are independent of provider results and core HTML.
- Every supported catalog record has a real or contextual outline. Short legends distinguish the geographic boundary from local/postal/state context. The 26 weak postal records retain a state-area context rather than an inaccurate local pin. No claim of household serviceability is made by the outline.
- Catalog shards are fetched only near the viewport, use bounded caching, and are partitioned so a shopper does not receive an entire state's geometry collection. Original ZIP geometry is reused. Network errors cannot replace the provider results. The location-keyed display resets when location changes.
- Shopping controls, provider pricing, order payloads, SEO/indexability, national data and existing hosting configuration have not been modified. The old maps remain available as historical source; no shopping route imports them. Existing test assertions which required interactive shopping maps have been updated to the new approved contract. Original versions remain in the previous archive.

## Verification
- National integration audit: 86,707 records, 55,724 geographic route identities, 173,414 frames at 660×620 and 390×240; zero missing/invalid references or frame failures. All 2,557 shipping catalog shards validated through their runtime path contract. Largest shard approximately 167 KB compressed; total catalog 31.58 MB compressed, including small shard overhead, excluding already bundled original ZIP polygons.
- Focused regression: 121 passed, zero failed, zero skipped, on the reconstructed full source with the final Phase 4 patch. The complete national regression is reserved for Phase 9; do not treat this as a new full-suite count.
- TypeScript parser: 9 changed JSX/ESM source modules, zero syntax diagnostics.
- Chromium module-level test: 14 render cases (7 geographic examples × 2 viewport sizes), actual compressed outline data and actual lightweight renderer; synthetic raster and MVT network fixtures. Zero page errors; simulated external vector failure retains outline drawing. Unmocked Esri/OpenFreeMap requests timed out. The React production app was not compiled; no real-site speed, live image parity or bundle certification is claimed.
- No website build, live ordering, hosting migration or publication authorization performed. The original staging controls remain in place. Phase 5 explorer styling/coverage behavior, Phase 6 performance improvements, Phase 7 crawler verification, Phase 8 benchmarks, Phase 9 regression/live QA and Phase 10 consolidated archive remain pending. Free commercial map imagery usage/cost limits must be verified before production.

## Repeat checks from frontend directory of merged source
```
node scripts/audit-static-map-phase4.mjs
node --experimental-strip-types --test tests/static-shopping-map-phase4.test.mjs
python scripts/test-static-map-browser-modules.py .
```
The browser test requires Python Playwright, Pillow, and Chromium. It uses virtual-origin request interception because local page navigation is blocked in the current execution environment. It tests the catalog, projection and drawing modules, not the full React page. Logs and registry are under `frontend/release-evidence/phase4-static-shopping-map/`.

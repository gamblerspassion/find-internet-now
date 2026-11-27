# Find Internet Now — Full National SIGNAL Results Restoration — 2026-11-17

## Base
Continue from the complete national project source, with the November 17 homepage map right-shift and price-first changes retained. The deliverable is NOT a demo. The full project retains all raw FCC market ZIP data, all shopping-guidance/editorial shards, geographic SIGNAL assets, route/site code, and existing order flow.

## What changed (real source files)
- `frontend/src/components/map/MapCanvas.jsx`: wait until MapLibre signals ready AND the controller has been stored; reliably initiate geographic focus; show failed focus instead of suppressing errors. Expose `focusMarket` to map recenter control.
- `frontend/src/vendor/signal-engine/src/SignalG2Controller.mjs`: await ZIP/city/state map focus acceptance, propagate errors. Exact official ZIP camera and true polygon used where present; postal-only ZIPs explicitly use city/state context without invented borders.
- `frontend/src/components/map/engine/signalEngine.js`: do not swallow controller focus errors or return to a national map silently when local camera unavailable.
- `frontend/src/components/map/MarketMap.jsx`: keep SIGNAL MapCanvas, genuine color-coded coverage and selected provider syncing. Compact location label and controls, visible legend; remove the map's top-level technology filter dashboard and default provider overlay that obscured geography.
- `frontend/src/pages/Zip/ZipHero.jsx`: mobile layout now location > 260px real SIGNAL map (expandable) > provider options; desktop 52/48 map/results layout. Search and research collapsible/lower, primary CTA near first provider. No nested provider-panel scroll.
- `frontend/src/components/providers/ProviderCard.jsx`: prevent brand-name vertical stacking; recognizable logo, technology, speed, source-backed ZIP reach, safe visible advertised pricing only where nonhistorical, and one clear CTA. No Map/Compare/Why-this-provider clutter inside each card.
- `frontend/src/components/providers/ProviderList.jsx`: results and Show More before technology filter; filter collapsed, all reported networks remain reachable.
- `frontend/src/components/providers/CommercialCandidatesPanel.jsx`: featured branded Starlink card with official order handoff when the supplied candidate has that URL. Do not headline historical price examples.
- Tests updated and new tests exercise source official ZIP cameras, boundaries, asynchronous focus acceptance, failures, mobile layout and safe presentation.

## Verified
- 56 focused automated tests: 56 passed, 0 failed. Command (from `frontend`):
  `node --experimental-strip-types --test --test-concurrency=1 tests/signal-zip-first-results.test.mjs tests/signal-city-camera.test.mjs tests/signal-network-match.test.mjs tests/map-brand-palette.test.mjs tests/map-conversion-and-partner-rank.test.mjs tests/map-national-assets.test.mjs tests/mobile-shopping-layout.test.mjs tests/visual-layout-source.test.mjs tests/results-visual-conversion-contract.test.mjs tests/zip-conversion-clarity.test.mjs tests/local-shortlist-and-sales-measurement.test.mjs tests/partner-commerce.test.mjs`
- Actual packaged assets: 90210, 10001 and 45240 have official ZIP camera/boundary; 30301 has only contextual camera and NO exact ZIP polygon.
- All edited JSX/JS source files parse with the installed TypeScript compiler.
- The full national test command exceeded the evaluation runtime limit; DO NOT claim a clean complete suite for this release.

## Actual browser acceptance required (NOT YET CERTIFIED)
The React app's packages and a lockfile are not installed in this work environment, so no compiled React screenshot or live CDN/map request proof is claimed. Have Manus build the *full* project in a dependency-enabled environment, load `/zip/90210`, `/zip/10001`, `/zip/45240`, and `/zip/30301` in desktop 1440×900 and mobile 390×844. Confirm:
1. The live camera zooms to real local ZIP bounds for 90210/10001/45240 (not the entire USA), with the real ZIP polygon and readable neighborhood context. 30301 must show honest city context without a fabricated ZIP outline.
2. Real satellite tiles and valid selected-provider H3/network overlays appear when assets match; inspect console and network requests for `/signal/assets/official-cameras/...`, `/signal/assets/boundaries/...`, PMTiles range requests, and `provider-cells` requests. `404`/CORS/focus errors are not launch success.
3. Desktop map sits beside compact provider cards; mobile map is directly below location before provider cards, with zoom and expand controls.
4. Provider names never wrap letter by letter; no historical price is promoted as a current headline offer; one dominant shopping CTA; Starlink appears as a real featured partner card only when an approved candidate order URL exists.
5. Verify ordering/inquiries, city navigation and responsive rendering. If actual screenshots differ from source intent, debug them and correct the actual app, not a standalone mockup.

No production deployment was performed. The homepage static map artwork and mobile framing were not changed by this results-page work.

# Find Internet Now — full-national ZIP results presentation repair (2026-11-17)

This is the full national site source and all existing FCC/market/SIGNAL datasets, **not** a standalone visual mockup or reduced edition. Built on `FIN_FULL_NATIONAL_CENTERED_HERO_2026-11-17`.

## Actual code changes
- `frontend/src/components/providers/providerPriceSummary.mjs` — expose lowest source-backed price where available; distinguish authorized offers from October 2026 archived pricing. When no source-backed figure exists, show **Check current pricing**, never an invented figure.
- `frontend/src/components/providers/ProviderCard.jsx` — price visibly displayed on provider cards, with archival qualification/date; detailed plan tiers still expandable. Mobile local reasons are optional, not mandatory paragraph blocks.
- `frontend/src/pages/Zip/ZipHero.jsx` — first provider results appear sooner on mobile; repeated headline and explanatory copy reduced; location changer collapsed; local evidence moved to an on-demand mobile panel while retained prominently on desktop.
- `frontend/src/components/providers/ProviderList.jsx` — mobile technology filters collapsed; duplicated additional-partner panel removed.
- `frontend/src/pages/Zip/ZipPage.jsx` — directly requested providers at positions 4+ no longer hide behind a three-card mobile preview.
- `frontend/tests/results-visual-conversion-contract.test.mjs` — price qualification, first-screen and SIGNAL source contracts.

## Visual/map truth
The prior screenshot provided in chat was NOT a screenshot of the React+SIGNAL results page; it showed a decorative placeholder. The real map remains `MarketMap` → `MapCanvas` → `signalEngine` → `SignalG2Map`, configured for Esri V19 satellite imagery with FCC/Census PMTiles and provider overlays. This release does NOT claim a real-browser visual sign-off or live imagery result. Real map rendering requires a browser, loaded MapLibre dependencies, tile URLs with range support, and Esri connectivity.

## Data and pricing truth
Archived advertised plan examples (including Spectrum October 2026 examples in ZIP 45240) are not live address-qualified retail quotes. The update puts documented example prices on screen without misrepresenting them as current deals. All 41,730 ZIP markets and national datasets are retained. No changes to checkout endpoints, provider ranking or contractual territories.

## Verified source-level QA
- Full source suite: **200 passed, 0 failed** (`node --experimental-strip-types --test --test-concurrency=3 tests/*.test.mjs`).
- The full national ZIP was CRC-tested and retains the 918+918+918 data shards.
- **Not verified:** a compiled React build or actual interactive SIGNAL map in a live browser with Esri + PMTiles connectivity. Do not substitute old illustrative screenshots for site screenshots.

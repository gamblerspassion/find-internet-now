# Find Internet Now — U.S.-focused static homepage hero — 2026-11-17

**Current source:** this is the complete national site source building upon `FIN_FULL_NATIONAL_RESULTS_PRICE_FIRST_2026-11-17`, including all original market, shopping, and editorial data and the real SIGNAL coverage map on local-results pages. No demo-only replacement and no homepage result-service logic changes.

## Changes to real website code
- `frontend/src/pages/Home/HomeHero.jsx`: Desktop map artwork is right-aligned at 80vw, centered vertically, with a narrower responsive search panel so California/Texas/western regions no longer sit behind it. The national map remains decorative while search routes to local results. The mobile map is 260px tall and uses a U.S.-centered crop.
- `frontend/public/images/national-network-hero.webp`: new complete contiguous-U.S. image, with vibrant illustrative coverage-like lines confined to the U.S. and darker desaturated Canada/Mexico.
- `frontend/public/images/national-network-hero-mobile.webp`: separate responsive crop from the same artwork, allowing full U.S. extent with breathing room at top and bottom.
- `frontend/tests/home-coverage-first.test.mjs` and `frontend/tests/mobile-shopping-layout.test.mjs`: assertions updated to the actual new layout and mobile artwork height.

**Important:** The network art is illustrative. It is NOT a factual serviceability map, network inventory, claim of provider footprint, or address-qualified result. `Illustrative network visualization` disclosure stays visible. The independent real SIGNAL map engine on ZIP and coverage pages is unchanged.

## Verified
- 200 automated tests passed, 0 failed (`node --experimental-strip-types --test --test-concurrency=3 tests/*.test.mjs`).
- Browser-rendered source-based desktop and mobile visual previews provided separately, including a 1280px desktop layout check.
- React production build and live interactive SIGNAL data/CDN QA are not yet certified; no production deployment.

## Packaging
The Drive release carries the FULL national source ZIP divided into sequential parts due to connector size limits. Concatenate all `.partNN` files numerically before extracting. The preview HTML and PNG images are review materials only and do not replace the full source ZIP.

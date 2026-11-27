# Find Internet Now — Full National Site + Static Homepage Map Artwork

**This is a complete full-national website source release.** It updates the preceding `FIN_FULL_NATIONAL_SHOPPING_UX_2026-11-17` source; no national data, research, provider, pricing, order, or ZIP source is removed.

## Homepage hero change

- The homepage uses `/images/national-network-hero.webp` (1672×941, 372 KB) as a static visual background. It is original *illustrative artwork*, **not a measured network coverage map** or a claim of household-level serviceability.
- The white search panel is live React HTML, not text embedded into artwork. Address/city/ZIP search still navigates visitors to local provider results.
- Homepage map controls and map-engine loading are removed from the homepage `HomeHero.jsx` only; users are not presented with non-working zoom/layer buttons.
- The `/explore` page and ZIP/results pages **retain interactive maps and original source-backed coverage functionality**.
- Mobile places the search panel first and a 240px-high illustration below it. Desktop places the panel over the 590–685px hero image.

## Exact changed files

See `FIN_FULL_NATIONAL_STATIC_HERO_MANIFEST_2026-11-17.json`: `frontend/src/pages/Home/HomeHero.jsx`, `frontend/public/images/national-network-hero.webp`, and tests updated for intentional homepage behavior. Tests of actual data and interactive maps remain.

## Verification

- Full national source tests: **195 passed, 0 failed** on Node using TypeScript stripping.
- Static HTML visual compositions were browser-rendered at **1440×900 desktop** and **390×844 mobile**, but these are **source-aligned previews** and not a compiled React production bundle.
- React production build, R2/Netlify deploy, and live map rendering are **not** certified or changed by this release.

## Data scope

The full website includes all 41,730 national ZIP markets with 918 raw-market data shards, 918 guidance shards, and 918 editorial shards; no reduced edition has been substituted. 42,162 routes remain source-approved pending normal release QA.

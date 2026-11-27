# Find Internet Now — Complete National Source with Corrected Hero Alignment — 2026-11-17

This is the **full national website**, derived from `FindInternetNow_FULL_NATIONAL_STATIC_HERO_2026-11-17.zip`. It preserves all national data and other website functions.

## What changed
- Desktop homepage artwork now uses top-aligned image framing (`lg:object-top`): more northern United States visible, less Mexico below.
- Mobile homepage uses a dedicated centered crop of the same illustration (`national-network-hero-mobile.webp`), selected through a responsive HTML `<picture>` element. The United States is centered in the image on a 390-pixel-wide screen.
- Homepage location search continues to navigate to local results. Interactive map functionality remains on the ZIP and coverage-explorer pages.
- The artwork is illustrative and is labeled accordingly. It should not be interpreted as measured coverage.

## Data and verification
- The full national dataset is retained: 918 raw market shards, 918 shopping-guidance shards, 918 editorial shards, 41,730 searchable ZIP markets, and existing SEO source-approval manifest.
- Source regression tests: **196 passed, zero failed**, including new responsive-asset and desktop-alignment checks.
- Updated browser-based **source-layout previews** are supplied separately: `FIN_Static_Hero_Desktop_Centered.png` and `FIN_Static_Hero_Mobile_Centered.png`.
- The production React build and live map/checkout browser QA remain unverified. No deployment performed.

## Important
This ZIP includes the entire `find-internet-now/` project. It is not a demo or lightweight website subset.

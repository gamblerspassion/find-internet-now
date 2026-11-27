# Find Internet Now — SIGNAL National FCC Radar (V9 visual) — November 19, 2026

## What is physically built

The nationwide radar coverage assets have been **compiled from actual G2.12 and R25 FCC-derived records** and merged into the latest **full national website source with two optional order checkboxes**. No Colab execution is necessary to produce these assets. No previously stored FCC dataset or website has been overwritten on the live site.

| Item | Verified count |
|---|---:|
| Current national site ZIP lookups | **41,730** |
| Official Census ZCTA ZIP views | **32,931** |
| Postal-only ZIP views (no fabricated outline) | **8,799** |
| Distinct qualified H3 r8 cells | **3,196,187** |
| Unique FRN/technology/H3 observations | **7,519,211** |
| Fiber-present H3 cells | **2,093,478** |
| Cable-present H3 cells | **1,068,959** |
| Fixed-wireless-present H3 cells | **2,077,180** |
| Detailed world geographic parent regions | **4,485** |
| Regional low-resolution parent regions | **773** |

These are *geographic reporting observations*, not a census of unique households and not verified address qualification. Satellite imagery and labels remain fetched from the existing site map provider, subject to provider terms.

## How this ships in the website

- `/frontend/public/signal/radar/r4/{H3_PARENT_RES4}.json` — 4,485 real source-derived geographic shards (H3 r8 identity, reporter counts by tech). They are **not ZIP files**. They render identically on overlapping ZIP views.
- `/frontend/public/signal/radar/r3/{H3_PARENT_RES3}.json` — 773 low-detail overviews with genuine r5 aggregated observations for larger geographic cameras.
- `/frontend/public/signal/radar/radarV9NationalRuntime.js` — official `h3-js` coordinates + approved V9 world-anchored fine radar treatment; builds raster images in geographic space, not hexagon outlines.
- `/frontend/src/components/map/engine/nationalRadarBridge.js` — loads the runtime only for satellite maps.
- `/frontend/src/components/map/engine/signalEngine.js` — existing SIGNAL MapLibre engine now mounts the radar image below place-name/road-symbol layers and applies a neon selected-ZIP style. ZIP selection affects only framing and boundary; does **not** recolor the base radar field.
- `/frontend/public/signal/radar/zip_registry_41730.json` — reconciles all original and nine additional postal records from the *current* website lookup.

The existing map controls, comparison options, ZIP shopping catalog, original map-geography assets and **internet ordering with two optional wireless/security checkboxes** have been retained. No manual or fictional highway shields are generated for other cities: place names and highway signs use the existing map style's native symbols.

## Tests executed here

1. National member-source reconciliation: **11,536,927** G2.12 source memberships; 7,566,518 fiber/cable/wireless selected plus 32,125 qualified unmatched observations; malformed reporter keys **0**.
2. Deduplication: 7,519,211 unique H3/FRN/technology records after removing duplicate geographic memberships.
3. Nationwide integrity audit: every one of 4,485 detailed files parsed, H3 parent placement verified, no duplicates within parent, all reporter counts nonnegative, 773 overview files parsed, exact national counts reconciled, 41,730 ZIP IDs unique.
4. Runtime smoke: one real national shard fetched into official V9 pixel shader with an in-memory H3 center stub, output **167 colored pixels of 4,096** in the small fixture. This proves runtime execution but NOT genuine geographic imagery rendering.
5. Full website Node regression: **231/231 passed** using `node --experimental-strip-types --test tests/*.test.mjs`. Includes existing checkout and two-checkbox tests. All JS syntax checks passed.
6. Production React compilation, real Esri imagery + H3 CDN loading and visual verification, staged R2/CDN assets, and a live end-to-end order were **not possible here and remain external release gates**.

## Remaining release QA, not missing national atlas data

- Run the actual React production build on a machine with the project's npm/CRACO dependencies installed; this execution environment has no external package registry access.
- Deploy the integrated full source to a staging origin, confirm MapLibre and external H3/Esri asset availability and terms; QA pixel rendering on 90210, 90024, 10001, 45240, 99501, 96815 and postal-only 32013.
- Confirm the neon boundary and native label ordering on a real browser and the map performance at 320px and desktop. Verify no wide-ZIP memory spike, and the zoom behavior for highly unusual island/polar/cross-dateline ZIPs. Country view retains existing MapLibre layers until zoomed into city/ZIP detail.
- Verify new Netlify site order submission reaches the real Google Sheet and confirmation notifications before public publication. This is the same existing order endpoint and is not changed by the radar compiler.

## No user action required to compile the atlas

The generated national radar files are contained in both the **full source release** and the **radar-only patch**. The earlier Colab notebook is superseded for this data compilation. This is a built and source-verified national atlas, **not a verified live production site**.

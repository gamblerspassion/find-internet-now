# Find Internet Now — City-first content integration

Release: **2026-11-23** (content-generation source patch)  
Target: **Audited full React source with November 23 city-first map/single-program patch applied**.  
Not deployed. Not a production build. No sitemap/indexing/redirect flip is included.

## Actual work completed

- Generated **one source-backed city-content record for every one of the 26,702 planned canonical V1 city pages**, grouped into 51 state-data shards (`frontend/public/data/city-research/{STATE}.json`).
- **26,365** cities have original research findings with source references; **337** have a clean `NEEDS_SOURCE_RESEARCH` status, not fabricated content.
- **24,057** single-residential-ZIP cities use the real ZIP finding as local city research. **2,645** multi-ZIP cities can show multiple distinct findings from their associated ZIPs.
- All **33,415 unique residential ZIP areas** in the city roster have an entry in the generator's evidence universe; each association is reproduced in the city local-area navigator. **6,563** independent local ZIP pages are flagged as actual links; merged ZIP records use in-city map focus instead.
- City-page template renders the ZIP research: factual headline + contextual detail, supporting findings, local ZIP navigator, source-backed technology/speed examples, local questions and source references. **Shopping cards and the existing satellite map are shown before long research.**
- The city loader and read-only data worker serve the new state data shards. The legacy summary sections are a fallback when a new research shard has not been deployed.
- The one-ZIP and one-provider shopping logic from the November 23 map patch remains unchanged. T-Mobile Fiber, T-Mobile Home Internet, AT&T Fiber, AT&T Internet Air and Starlink remain distinct programs.

## What is NOT done

- The **40,480-page V1 canonical budget** is unchanged, with 26,702 city, 6,563 local ZIP and 7,215 supporting pages. No additional neighborhood URL was published or promised.
- `cityFirstEditorial` approvals are not auto-granted. This content patch **does not remove `noindex` for currently unapproved city URLs** and does not enable the existing ZIP-to-city redirect switch.
- No real browser production build or live order flow was completed. Installed CRACO/build dependencies are missing from this archived source.
- The **two known baseline map-asset failures** still exist. National `public/signal/assets/provider-cells/by-prefix` files are absent from the audited source archive; the two existing tests require those files.

## QA

Full source test suite: **391 / 393 passed**. The two failing tests match the previously confirmed baseline missing map-asset failures. City-content integration tests: **6 / 6 passed**; worker+city content targeted set: **9 / 9 passed**. JSX parsed using TypeScript's JSX compiler without invoking CRACO.

## Integration

1. Start from the November 22 audited full site source plus the November 23 map-and-single-provider patch. Extract the ZIP with root-level `frontend/` paths into the site directory, preserving existing files.
2. If the original nationwide data is regenerated, execute `cd frontend && python scripts/build-city-first-research.py`. The generator uses the embedded canonical city and local-page rosters; its output is deterministic for unchanged ZIP research inputs.
3. Upload **all 51** `public/data/city-research/*.json` shards and the manifest to the same configured public data release serving the existing `overviews`, `markets`, and `commercial` assets. The worker allowlist patch must be deployed together with them.
4. Build with installed project dependencies; verify rendered single-ZIP Forest Park, multi-ZIP Cincinnati, a single-provider market, and a missing-research city on desktop/mobile.
5. Do not enable city SEO publication or the ZIP-redirect release switch until the associated pages and source assets pass site release QA.

## Source content fields

`lead` / `supporting` records preserve `zip`, `id`, `category`, `headline`, `detail`, `period`, and original source `refs`. The `speed_examples` are per-ZIP reported network ceilings, not a fabricated city average. `local_areas` contains the residential ZIP membership and `independent` boolean from the approved local-page list.

This patch is content/renderer work and is intentionally separated from address/product eligibility, which is handled by the existing ordering system.

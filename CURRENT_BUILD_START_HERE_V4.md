# Find Internet Now — Current Authoritative Build V4

**Project:** Find Internet Now. **Source:** V3 Content & Branding + V11 Ohio/Kentucky speed release, extended with seven real-state V11 source folders. **Status:** Content/data source integrated and independently QA-verified; no deployment claim.

## Real completed work

- Kept **41,730** ZIP market records, **918** market JSON ZIP3 shards, and **918** market-specific editorial page-blueprint shards.
- Retained **32,931** ZIP markets with direct FCC network observations and **32,911** with research findings.
- Expanded ZIP markets with detailed provider/technology speed evidence from **2,008 (V3) to 11,687 (V4)**: **+9,679**.
- Newly ingested V11 source jurisdictions: **CA, TX, FL, NY, PA, GA, NC**. Previously ingested: **OH, KY**. Total **9 of 56** available jurisdictions; **47 remain** for full speed-source merge. This is *not* a claim of nationwide V11 speed completeness.
- Newly ingested **274 compressed source ZIP3 files**, covering **10,021 original source ZIP-area records**. Merged **9,715** source ZIP areas into direct-evidence site markets, with **306** source areas not directly matching the site registry.
- Added **4,783** new source-backed wired speed comparisons and recomputed the editorial priority/sections for **all 41,730** markets.
- Rebuilt **55 state/territory summaries** and **28,527 city rollups**. Fixed state/city per-provider advertised speed columns to populate only when the FCC reporter name and technology match an existing network.
- Retained **30** original provider logos recovered from the user-owned prior site; **56** precise identity-to-logo mappings.
- Added fifth site research study: **Where gigabit networks report service: a nine-state FCC speed study**, with 9-state data table and sources.
- Generated **1,946 deterministic gzip public data objects** for existing Cloudflare R2 delivery: 918 market shards, 918 page-blueprint shards, 55 state aggregates and 55 city aggregate files. Raw JSON total ~568.5 MB, compressed bytes ~41.4 MB. No R2 upload has occurred.
- Added a minimal read-only Cloudflare Worker for optional public JSON delivery from the existing bucket. Node HTTP behavior checks passed. This is not a second research database or a replacement map.

## Data and reliability tests

Independent source-to-page QA: **PASS** across **332** V11 source files (274 new + 58 OH/KY). Reconciled **11,653** source-backed ZIPs, **137,640** provider/technology observations, and retained all 41,730 market/page assignments. There are 374 unmatched source ZIPs, which are explicitly reported rather than silently filled. **Fifteen repeated provider/technology rows** in raw source are deduplicated by retaining the highest single reported location count, rather than summing overlapping rows. Second merge pass was idempotent: **0 changed market shards** and **0 new speed findings**.

This release has **not** passed a clean external npm production build or live browser test (dependencies/network unavailable). Do not conflate source QA with a deployed operational website.

## Download bundles

1. **FIND_INTERNET_NOW_FRONTEND_SPEED_CONTENT_V4_2026-11-15.zip** — complete latest frontend source and national static data, preserving MapLibre engine and existing frontend, source, logos, city/state pages, and five research studies.
2. **FIND_INTERNET_NOW_R2_GZIP_DATA_V4_2026-11-15.zip** — 1,946 gzip JSON R2 assets under versioned `site/v4/data/` keys. Use the included manifest for SHA-256 readback. Serve with `Content-Type: application/json` and `Content-Encoding: gzip` via the example read-only Worker. **Not uploaded** to R2.
3. **FIND_INTERNET_NOW_V4_SOURCE_AND_QA_2026-11-15.zip** — original seven-state V11 gzip shards, source inventory, reproducible merge and page builder tools, research scripts, independent QA outputs, and release documentation. Earlier OH/KY source files remain unchanged in V3.

## No rebuild, no false completion

- Existing **MapLibre** code remains unchanged. Detailed national geographic layer delivery still needs to be connected from owned PMTiles/Census/H3 assets.
- Commercial offers, live address qualification and ordering are **not connected**; no imaginary plans or prices were injected.
- The new design remains in React/CRACO with existing static prerender structure; no staging site was created or required for this data work.
- No ZIP-area FCC statistic is a guarantee of service at a specific address.
- The national speed-source merge is **9/56** complete. The remaining **47** state/territory folders already exist in the original Google Drive/R2 source; do not reprocess raw FCC data.

## Next production task

**Ingest remaining V11 state sidecars via the same validated importer and regenerate 918 blueprints/55 state and 28,527 city outputs.** For speed, use the original already-processed Drive state tree (`STANCE_FCC_NATIONAL_GIGABIT_SPEEDS/SIGNAL_V11_ADDON/v11/speeds/`) instead of manually requesting 1,500+ individual ZIP3 files again. Then bring up map geometry and commercial shopping feeds as separate integration tasks. Current authority remains this V4 ZIP; do not mix with older website content/branding.

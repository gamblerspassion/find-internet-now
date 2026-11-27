# Find Internet Now — Current Authoritative Build V5

**Date:** November 15, 2026  
**Scope:** Actual speed-source/content integration, no redesign and no staging deployment.  
**Status:** Source-data merge, editorial content regeneration, independent source reconciliation and compression QA passed. Full React npm build and live map/order tests remain unverified.

## Verified progress from V4

| Area | V4 | V5 |
| --- | ---: | ---: |
| ZIP market packets | 41,730 | 41,730 |
| Speed-enriched ZIP markets | 11,687 | **19,302** |
| Jurisdictions with original V11 speed sidecars integrated | 9 | **20 of 56** |
| Original V11 sidecars additionally processed | — | **220** |
| Additional source ZIP areas scanned | — | **7,829** |
| Additional ZIP areas matched to direct national markets | — | **7,638** |
| Additional source provider/tech speed observations verified | — | **89,538** |
| Additional local speed comparison findings | — | **3,245** |
| Rebuilt ZIP page blueprints | 41,730 | 41,730 |
| Precomputed state and city rolls (files) | 55 + 55 | 55 + 55 |
| Provider logos / matched reporting identities | 30 / 56 | 30 / 56 |
| Original research studies | 5 | 5 (20-state FCC speed study supersedes prior nine-state study) |

Newly integrated jurisdictions: **AZ, CO, IL, IN, MA, MI, NJ, SC, TN, VA, WA**.

Previously present in V4: **CA, FL, GA, KY, NC, NY, OH, PA, TX**. Total **20**. The original V11 R2/Drive source contains **56** jurisdictions; **36 remain unmerged**. It is incorrect to claim nationwide V11 speed integration is complete.

## Actual source integration

- The existing offline importer `frontend/scripts/merge_v11_into_markets.py` merged 220 original state/ZIP3 gzip source sidecars, without reprocessing raw FCC.
- All `89,538` matched provider/technology rows independently reconciled with their original source, with exact values for reported maximum download, maximum upload, location count and 25/100/300/1000/2000-Mbps tier counts.
- `191` source ZIP areas lacked a direct matching market and were excluded rather than attached to a wrong ZIP.
- The second merge pass was idempotent: no changed market shards or newly duplicated research findings.
- Independent QA showed **0 source-to-market mismatches**; all previously enriched V4 ZIPs retain speed data.
- Rebuilt 918 `page-blueprints/{ZIP3}.json` files from real national market data, plus all source-complete city/state aggregate files.
- The research hub's nine-state subset study was superseded by a source-calculated **20-state wired speed ceilings study**; the full study includes a downloadable per-state CSV with source explanation.
- Added `V11_SPEED_V5_INDEPENDENT_QA.json` with source and page reconciliation results.

## Release files

1. **FIND_INTERNET_NOW_FRONTEND_SPEED_CONTENT_V5_2026-11-15.zip** — entire updated React+MapLibre source, market data and page content, provider logos and five research articles. This is the next authoritative frontend source.
2. **FIND_INTERNET_NOW_R2_GZIP_DATA_V5_2026-11-15.zip** — 1,946 gzip JSON assets under `site/v5/data/`, with their SHA-256 manifest. Not uploaded to R2 in this build.
3. **FIND_INTERNET_NOW_V5_SOURCE_AND_QA_2026-11-15.zip** — 220 original V11 ZIP3 source files; verified source inventory, scripts, reports, examples and checks. Original V4 source files are preserved in the V4 archive; their 9-state data remains integrated in the V5 project.

## Cost and data delivery

The public data package contains **1,946** compressed JSON objects. Its inputs total ~618.3 MB; total gzip payload is ~44.7 MB. It can be uploaded to the existing Cloudflare R2 bucket. Set `Content-Type: application/json`, `Content-Encoding: gzip` when serving encoded data, and verify SHA-256 before publishing the release manifest last. This build did not deploy anything or add a new provider database.

## Do not conflate research with order eligibility

These are **FCC December 2025 provider-reported speed maxima** joined to **Census 2020 ZCTA approximations**. Not address-verified availability, retail plan catalog, or guaranteed sale speeds. Source counts can overlap. All commercial-order integrations are still pending.

## Next precise step

Finish V11 speed enrichment for the **remaining 36 jurisdictions** from the original processed Drive tree (`STANCE_FCC_NATIONAL_GIGABIT_SPEEDS/SIGNAL_V11_ADDON/v11/speeds/`) in one mounted-Drive batch, *not 1,000+ individual connector fetches*. Re-run the included importer, editorial generator, 20-to-56 state research update and independent QA. No FCC reprocessing needed.

Subsequently: connect preserved PMTiles, official cameras and H3 map assets; connect current commercial offers + address qualification/order processing. Do not redesign or create another map.

## Quality boundaries

- PASSED: Source-to-market speed values, page-blueprint ZIP set, state/city rollup counts, research study data, 2nd-pass idempotency, old-speed preservation, all 1,946 gzip payload decode/byte equality.
- NOT TESTED: clean `npm install && npm run build`, browser desktop/mobile map, full R2 HTTP/CORS/range delivery, customer conversion and live provider ordering.

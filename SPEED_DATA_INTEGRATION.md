# Find Internet Now — V11 national speed integration

**Current build V5 (November 15, 2026):** Original FCC 2025-12 V11 state/ZIP3 speed sidecars are integrated for **20 jurisdictions**, with **19,302** speed-enriched ZIP markets, up from 11,687 in V4. Newly integrated: AZ, CO, IL, IN, MA, MI, NJ, SC, TN, VA, WA. National market count 41,730; 36 of 56 speed-source jurisdictions remain to merge. Full V5 QA is in `CURRENT_BUILD_START_HERE_V5.md`.

## Source and evidence

V11 FCC 2025-12 provider-reported network maximum advertised download/upload figures, collected into state-scoped gzip ZIP3 records with Census 2020 ZIP Code Tabulation Area crosswalk. These observations are **not current retail plans**, speed tests, unique residences, or address-verified installation options. Provider footprints can overlap.

Original R2 keys already uploaded: `v11/speeds/STATE/ZIP3.json.gz`. 56 state/territory source groups are READY in the existing R2 bucket. This build contains copies of 29 Ohio and 29 Kentucky sidecars in the separate reproducibility handoff. Remaining jurisdictions were not locally merged in this specific deliverable.

## What is already working

- `frontend/scripts/merge_v11_into_markets.py` normalizes source `11-item` rows into V1.2 market records, preserves identifiers, tier-location counts and report period, adds truly source-backed download comparisons, and remains idempotent.
- 2,008 local ZIP pages and state/city rollups now recognize actual speed observations; the per-ZIP content blueprint explicitly enables the speed-analysis section.
- `frontend/src/data/adapters/v11SpeedAdapter.ts` reads the same V11 structure by state/ZIP3 on demand **when a published Worker URL is configured**. This permits serving the other 54 states without refactoring MapLibre or rebuilding site components. It does NOT itself mean the Worker is deployed.
- `frontend/workers/v11-speed` contains an optional read-only Worker that proxies the existing private R2 gzip objects with correct `Content-Encoding`, JSON content type and CORS. The existing bucket needs to be bound and a public Worker URL configured before live use.

## To merge the other 54 states into static HTML

Mount the existing `SIGNAL_V11_ADDON/v11/speeds` Google Drive directory or otherwise download the original sidecars preserving `STATE/ZIP3.json.gz` layout, then run:

```bash
python frontend/scripts/merge_v11_into_markets.py \
  --frontend frontend \
  --sidecars /path/to/v11/speeds \
  --report V11_SPEED_MERGE_REPORT.json
```

Then regenerate the public `data/page-blueprints/` and complete `data/overviews/` from the content-assets builder shipped with the handoff. It uses the market packets as the authoritative source for which page sections and FAQs are supported. Do **not** switch a page to a generic speed number absent FCC records.

## Optional direct R2 delivery without copying 997+ files

Deploy `frontend/workers/v11-speed/index.js` with `FIN_V11_R2` bound to the existing R2 bucket and verify `GET /v11/speeds/OH/452.json.gz` returns valid gzip JSON with state=OH and version=1. Then configure in frontend environment:

```env
REACT_APP_SPEED_DATA_BASE_URL=https://<your-published-worker-host>
REACT_APP_SPEED_SHARD_PATTERN=v11/speeds/{state}/{prefix}.json.gz
```

With this configured, missing static ZIP speed records are loaded from the original remote sidecar. It does not provide rich speed findings or the same prerendered SEO story for those ZIPs unless the offline merge and content blueprint generation are also run before the full site build.

## Acceptance results

The full data source and generated market matching report is in `V11_SPEED_INTEGRATION_REPORT.json`. The content generator report is in `BUILD_QA_SUMMARY.json`. The full React npm compilation and live Worker/R2 request have **not** been verified in this environment. Do not claim live all-56 deployment.

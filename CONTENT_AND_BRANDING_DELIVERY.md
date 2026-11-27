> **Current V3 update (2026-11-15):** Ohio and Kentucky V11 speed sidecars are integrated. The site now contains **2,008** speed-enriched ZIP markets across the release, versus **189** in V2. The remainder of the national V11 archive is not locally merged; see `SPEED_DATA_INTEGRATION.md` for the approved merge script, on-demand R2 adapter and QA. Historical V1/V2 counts below are retained only to explain the older stage.

# Find Internet Now — Content & Branding Implementation V1 (November 15, 2026)

## This is an executable integration, not a proposal or staging-site plan

Keep the new domain and website separate from the older Internet 4 All project. We reused **30 provider logo media assets** and evaluated **customer-tool concepts** from the older user-owned source archive. We did **not** import its SEO titles, prices, outdated market reports, ranking results, old brand or URL architecture.

## Completed in the updated React source

1. Recovered 30 original provider-logo files to `frontend/public/provider-logos/`. Conservatively linked 56 matching FCC/brand identity entries in `frontend/public/data/providers/registry.json`. Others retain the existing initials fallback; no generic brand is misleadingly assigned a logo.
2. Compiled **41,730 source-backed per-ZIP page blueprints** into 918 `frontend/public/data/page-blueprints/{ZIP3}.json` files. The explicit assignments cover conversion hero, provider comparison, lead meaningful difference, optional speed analysis, bordering markets, wired head-to-head, targeted buying guidance, source-grounded questions and sources.
3. Connected the blueprints through `frontend/src/data/adapters/pageBlueprintAdapter.js`, route loaders, `ZipPage.jsx`, `ZipSections.jsx`, and `marketContent.js`. The selected research finding appears first in the local research section; the ZIP page can now display source-grounded FAQ and buying guidance without invented retail prices.
4. Re-ranked leads to emphasize network-specific and speed-specific customer differences when more useful than generic bordering-ZIP differentials. Lead-category mix changed from 21,575 routine neighbor leads in the old build to approximately 6,085 now, keeping geography where it's actually valuable.
5. Created **55 full state/territory market rollups** and **28,527 canonical city-slug rollups** with source derived national provider-identity counts, rather than the old 24-ZIP sample for area totals. City spelling aliases merge by state and slug so markets aren't lost. Added corresponding frontend loader support.
6. One-ZIP city landing pages are still navigable, but **24,993** city slugs with one ZIP have `seoIndexCandidate:false`, avoiding automatic duplication with the canonical ZIP page. Sitemap logic only adds independently multi-ZIP city URLs.
7. Corrected the provider directory to display **full nationwide ZIP market counts** rather than the capped 30-market profile sample. Provider profile content explicitly labels those 30 rows as a sample.
8. Added **four original research papers** with real calculations, methodology, and per-state downloadable CSV tables in `frontend/public/data/research/`. The previously empty research index is now populated.
9. Added US territory labels for Puerto Rico, Guam, U.S. Virgin Islands, Northern Mariana Islands, and American Samoa to the frontend state registry.

## Not done (don't misrepresent)

- This is a **source/data integration**, not a deployed website. `npm install` and the full React/prerender browser build have not been run due registry connectivity restrictions. Modified files passed syntax parsing and the data tests passed.
- Detailed speed V11 records remain present for only 189 ZIPs in the current V1.2 market shards. The already collected 56-state speed layer is the next bulk data integration; do not invent speed ceilings where absent.
- The MapLibre engine is preserved but its full official camera/PMTiles/H3 CDN asset paths still require integration. Do not generate fake coverage polygons.
- The commercial offer catalog and address/order endpoint are not connected. No public price/order claims were created.
- The new website's brand is Find Internet Now. The older website's code and brand are not the production site.

## Next implementation — exact order

1. Bulk-merge the **56 state V11 speed sidecars** into the V1.2 market packets; regenerate the 918 ZIP3 markets and 918 page-blueprint shards; verify all per-provider/technology speed maxima and source periods.
2. Import the already built geographic camera, Census polygon, PMTiles and H3 data assets into the separate `geo` adapter without replacing MapLibre. Make the map show the right ZIP and source-reported provider overlays.
3. Build an effective-dated commercial offer file with publicly approved offers only, then connect at least one working address/order route. The conversion hero is currently an interface, not a working retailer.
4. Replace the current sampled provider-profile market table with scalable paginated source-backed state/city browsing when needed; keep the full count already calculated.
5. Implement the **bill analyzer + plan speed quiz + moving/switching journey** using the concept audit; these can convert users who arrive on informational searches, but the prices must come from the current offer catalog.
6. Content/editorial QA of 250 actual rendered pages and four articles against competing pages, ensuring meaningful conclusions rather than duplicate wording. Then scalable prerender/sitemap generation.

## Files

- `ZIP_PAGE_ASSIGNMENTS_41730.csv.gz`: every ZIP and the sections assigned from its actual records.
- `PROVIDER_LOGO_MANIFEST.json`: 30 reusable assets, source zip paths, hashes and the provider IDs that can use them.
- `PROVIDER_REGISTRY_COUNTS_AND_LOGOS.csv`: actual nationwide reporting ZIP counts and logo assignments.
- `LEGACY_CONCEPT_REUSE_AUDIT.csv`: concrete prior-site concepts to repurpose without copying old research claims.
- `ORIGINAL_RESEARCH_QA.json`: recomputed counts behind the four original articles.
- `DATA_CONTENT_INTEGRATION_QA.json`: automated checks.
- `build_content_and_assets.py`, `build_research_publications.py`: reproducible builders requiring the existing V1.2 market packets and original source ZIP.
- `FULL_UPDATED_FRONTEND.zip`: complete updated project, with V1.2 national data retained; install/compile checks still needed.

Everything belongs under the **New Site** Google Drive project. Never mix source content or canonicals from the older site's domain into the new website.

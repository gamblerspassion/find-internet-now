# Find Internet Now — Coverage-prioritized page uniqueness & Spectrum territory release

Release: 2026-11-17. This is a **patch for the latest full website source** (`FIN_PRICING_CONVERSION_REPAIR_2026-11-16_FULL_SOURCE.zip`), not a standalone deployable website or a live-site acceptance test.

## What changed

- Scoped **Spectrum sales promotion** to a Cincinnati/Dayton-area Ohio ZIP group, using the project's official ZIP-border data. 185 ZIPs are in the provisional metro allowance; 137 have Spectrum direct reports. **13** Spectrum provider-city pages satisfy the localized SEO gate; out-of-market Spectrum shopping and city pages are suppressed. 858 previously eligible Spectrum provider-city candidates are excluded from the current publication inventory (857 outside market + one with insufficient in-territory source records). Other provider marketing ranks are unchanged.
- Audited source-assembled full-page content for all five primary SEO page families, including network measurements, prices/plan content, FAQs, local research, ZIP comparisons, and alternative providers. Unlike an introduction-only comparison, this considers substantive page data. It **does not execute the React HTML renderer**.
- Used ZIP borders to reject comparisons of unrelated, same-named towns. 137 city pages gained source-based local comparisons; 14 city routes remain searchable but are not SEO candidates until city-level evidence can be resolved.
- Added source-supported ZIP coverage measurement cards for 41 previously thin/high-similarity provider-city pages, 7 previously similar city pages, 82 page records in exact normalized-duplicate groups, and 143 additional provider-city records whose older text depended on out-of-territory Spectrum competitor mentions. Some records overlap; these numbers are *not additive*.
- A post-enrichment source-data audit found **zero exact normalized full-source-content duplicate groups** after neutralizing place names and ZIP identifiers. Shared site templates remain; a production-rendered HTML uniqueness test is still outstanding.
- Created independent **coverage-first ranked inventories** for ZIP, city, provider-city, and provider-state pages. A market's strongest marketed terrestrial provider's reported area footprint controls geographic priority, not the configured customer-facing provider list order.

## Final SEO candidate totals

| Page family | Current candidates |
| --- | ---: |
| ZIP | 32,488 |
| City | 2,481 |
| Provider-city | 6,849 |
| Provider-state | 238 |
| Provider profiles | 14 |
| Canonical comparisons | 21 |
| Static, state, research, technology, guides | 80 |
| **Total** | **42,171** |

These are **source candidates only**, not deployed pages or actual Google indexes.

## Coverage ranks

Four CSVs under `frontend/reports/full-page-uniqueness/` give **all** relevant pages, ranked first by strongest in-area marketed provider coverage percentage, with additional coverage and local-fact tie breakers. Band A is 75%+; Band B is 25%-75%; Band C is under 25%. These are **priority** bands, not arbitrary bans on publication.

## Remaining focused content QA

- **Seven city pages** previously high-similarity were refreshed with actual local coverage details; their closest-peer source-text similarity was recomputed and none remains above the triage threshold. A rendered HTML similarity test remains outstanding.
- **ZIP 38077** now includes an independent Gibson Connect fiber finding (54 reported locations, 100% reported ZIP footprint) and usable research/shop content. No out-of-territory Spectrum offer is shown.
- **14 city pages** with no supportable within-area comparison or conflicting same-name city geography are held from the SEO inventory, not deleted. See `SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json`.
- **488 out-of-area Spectrum city comparisons** were revisited: 479 replaced with real overlapping alternative brand pairs; four gained measured ZIP contrasts; three retained existing numerical alternatives; two were held from index candidates. The national footer no longer promotes Spectrum by default.
- **Zero outstanding source-assembled content improvement queue entries** across the five reviewed families. Repeated shared layout is intentional. These results do not establish live-HTML uniqueness or Google index approval.
- Original full retail catalog, plan selections, order form, Google Sheet destination, and Apps Script were not changed.

## Validation performed

- **140 source/regression tests passed, 0 failed.**
- National market-data integrity audit: **0 errors**.
- TypeScript JS/JSX parser found no syntax errors in changed page and routing files.
- All **6,849** approved provider-city source records also remain eligible under the final customer-facing territory filter.
- No production React build, desktop/mobile browser QA, live HTTP/Google indexing, or customer request write/readback was performed; those cannot be inferred from source tests.

## How to apply the patch

1. Extract the base website ZIP, preserving its `find-internet-now/` directory.
2. Extract `FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17_PATCH.zip` into **the parent directory containing** `find-internet-now/`, allowing replacement of the relative source files.
3. From `find-internet-now/frontend`, run `node --experimental-strip-types --test tests/*.test.mjs`, `node scripts/verify-national-data.mjs`, and `node scripts/build-seo-publication.mjs`. Python source rebuild/audit scripts are also under `frontend/scripts/`.
4. Production build/browser/SSR/SEO publishing must be validated separately. Preserve the site's existing safe staging `noindex` defaults until that verification.

*If a precise Spectrum sales-territory ZIP list becomes available, replace the provisional Cincinnati/Dayton border-derived allowance with the contract list, not the FCC nationwide footprint.*

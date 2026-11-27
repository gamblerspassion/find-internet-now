# FIND INTERNET NOW — FULL NATIONAL WEBSITE SOURCE — 2026-11-17

**This is the complete national site source, not a lightweight developer archive.**

Base: `FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17_FULL_SOURCE.zip` (all 11 multipart pieces retrieved from the user’s Drive and ZIP integrity checked). Newer integrated branding, sales/checkout, local page/intent changes are merged on top. The overlay did not delete the 918 original raw national market shards.

## Verified full-site data

- Raw FCC-derived market shards: **918 / 918**; raw ZIP rows cross-validated: **41,730 / 41,730**.
- Shopping-guidance shards: **918 / 918**; editorial shards: **918 / 918**.
- National ZIP lookup: **41,730 ZIPs remain searchable**.
- SEO source release manifest: `frontend/public/data/seo/release-manifest.json`.
- Source-approved routes: **42,162** (not published, not Google-indexed).
- Families: {"city": 2481, "comparison": 18, "provider": 14, "provider_city": 6849, "provider_state": 234, "static": 78, "zip": 32488}.
- Tests: **190 passed, 0 failed** using `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.mjs`.

## Implemented code-level changes

1. `frontend/src/seo/indexEligibility.js`: required selected findings and evidence fingerprint, plus distinct city/state/provider-state approval gates shared with page metadata.
2. `frontend/src/content/comparisonSeo.mjs`: comparisons need material source-dated price or speed differences, not only 40 overlapping ZIPs.
3. `frontend/src/content/stateBrandCoverage.mjs` and `frontend/src/data/routeLoaders.js`: actual deduplicated operator-to-ZIP sets for state brand reach; only qualified provider-state guides linked from state shopping pages.
4. `frontend/src/pages/Area/AreaPages.jsx`, `frontend/src/pages/ProviderState/ProviderStatePage.jsx`, `frontend/src/pages/Compare/ComparePage.jsx`: local evidence, plan example qualifications and noindex eligibility.
5. `frontend/scripts/build-seo-publication.mjs`: **fails if any of 918 raw market shards is missing**, cross-checks all 41,730 ZIP rows, emits one route/decision/evidence manifest, with status `SOURCE_INDEX_APPROVED_PENDING_RENDER_QA`.
6. `frontend/src/ssr/entry-server.jsx`, `frontend/src/seo/sitemap.ts`, `frontend/scripts/prerender.mjs`: prerender and final sitemap consume the same approved release paths; public HTML must pass 404, canonical, robots, all-route and count consistency before XML is emitted.
7. `frontend/workers/fin-site-data/index.js`, `frontend/scripts/prepare-public-r2-release.py`: read/ship the exact public `seo/release-manifest.json` and all editorial decision shards, preserving safe R2 public path rules.
8. `frontend/src/data/providers/logoBrandCorrections.mjs` and `frontend/src/data/providers/logoDev.mjs`: complete latest branding mappings in website source.
9. `frontend/tests/full-national-release-contract.test.mjs` and historical test updates: source-data proof and positive/negative eligibility cases for each page family.

See `FULL_NATIONAL_RELEASE_PROVENANCE_2026-11-17.json` for the **exact per-file change list** compared with the original November 17 full national source.

## Important verification boundary

This archive has the **whole site and national datasets**. It is **not yet a successful production React build**: original source contains no `package-lock.json`; this runtime cannot fetch npm packages (`EAI_AGAIN`), so a compiled build, browser render examples, canonical/robots-in-HTML parity and full 42,162-route prerender are **not yet certified**. The code explicitly blocks public sitemap release until those checks are passed. No Netlify or R2 production deployment occurred.

## Reassembling the full source archive

Download all `FindInternetNow_FULL_NATIONAL_INTEGRATED_SEO_SOURCE_2026-11-17.tar.zst.partNN` files from this folder and concatenate in numeric order. Example on Linux/macOS: `cat FindInternetNow_FULL_NATIONAL_INTEGRATED_SEO_SOURCE_2026-11-17.tar.zst.part* > FindInternetNow_FULL_NATIONAL_INTEGRATED_SEO_SOURCE_2026-11-17.tar.zst` then `tar --zstd -xf FindInternetNow_FULL_NATIONAL_INTEGRATED_SEO_SOURCE_2026-11-17.tar.zst`. Do not unpack individual parts. (7-Zip can extract the joined `.tar.zst` on Windows.)

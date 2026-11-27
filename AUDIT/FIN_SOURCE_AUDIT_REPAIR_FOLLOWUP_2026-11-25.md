# FIN — source audit corrective follow-up, November 25, 2026

Status: real source corrections completed; current-source independent checks passed; historical archive parity remains unresolved. This cumulative patch supersedes the earlier 149-file audit patch. It is not a build or deployment. No live orders, commercial prices, program authorizations, canonical plan or redirect/index approval changed.

## Repaired and independently verified
- Restored geometryIdentity flags on 259 existing place guides by matching the 2020 Census ID, 2025 tile ID, verified map index and existing locked destination. All 1,258 stable IDs now reconcile; no new place invented.
- Restored 20 city search records from the existing planned city directories, including missing Y/Z shards and entries dropped from the U shard. All 1,916 draft directory entries are searchable; 5 additional historical research-only entries deliberately retained (1,921 total, 25 shards). No automatic redirects.
- Matched the O'Fallon, Missouri and Coeur d'Alene, Idaho research aliases to their canonical cities using exact GEOIDs. Both actual route loaders return the existing commercial city overview and corresponding research; named-area guide links point to the canonical spelling. Legacy draft URLs retained without publication changes.
- Restored 383 corroborated locality-point contexts using retained parent-city verification, existing ZIP research profiles and actual ZCTA polygon containment; all 383 matched, none rejected. 4,275 locality contexts now exist. These are research focus hints only; no new ZIP links, neighborhood boundaries or serviceability claims.
- Reconciled 538 omitted historical neighborhood supplements: every one is outside the current 16,223 canonical neighborhood inventory and the original named-area records remain. All 16,223 planned neighborhoods have research. Do not add misleading supplements to misparented or separately classified places.
- Independently validated all 291 supplemental research dispositions against the archived V11 records (1,847 exact rows), 10,409 geographic-context features, 11,534 public-data package paths against worker routing, and all 2,516 historical lookup-retention decisions (2,474 eligible, 42 lookup-only). This does not reconstruct the missing historical QA files or prove their exact old contents.
- Current derived research validation: all 41,730 market records, 31,312 city research records, 17,171 area research records and 13,479 active peer comparisons agree with source calculations and valid geographic scope. The national source graph checks 55,781 planned routes, 132,958 navigation references and 41,730 market ZIPs with zero unresolved destinations in the audited indexes. Static parse: 310 modules, zero syntax errors; generated SSR template absent pending build (excluded scope), geojson is type-only, scanner self-detection of empty require is not runtime dependency.

## Tests
Nine new independent current-source regression checks pass. Full original plus new test suite run in two batches: **623 passed / 14 failed / 637 total**. Both full logs included. All original historical tests retained; no failure skipped or expectation weakened. The stable geometry, search-shard and locality recovery fixes expose additional historical count assumptions; the old full suite is not clean. Actual canonical city alias route-loader checks pass (2/2). Not a browser, live external API or dependency-installation test.

## Remaining historical verification issues
- One historical identity exception record (13 present vs 14 expected) still lacks an authenticated original source record.
- Historic weak-city supplemental inventory expected 3,179; current 2,664 supplemental records. The 515 missing historical records cannot be reconstructed exactly from the available original candidate roster; all current source rows match. Do not invent missing records or assume 515 distinct planned city routes are missing. Historical overall city research count differs by 516. Two current apostrophe-spelling guides were reconstructed as new draft aliases; canonical loaders now reuse their research while preserving original overview, but exact historic 547/19 classification is not restored in old guide data.
- All 538 omitted historical neighborhood supplements accounted for as noncanonical original routes; old 17,709 count is not the current canonical count. Locality context count is 4,275 vs historical 4,600; additional records require corroborated geography, not just count matching. Five historical city-search extras explain 1,921 vs old 1,916. Data worker historical total formula omits current data categories; all actual 11,534 objects passed direct worker routing and packaging checks.
- Missing original historical QA files and old shortlist/migration record sets still prevent exact historical parity. Current independent verification covers retained supplemental speed research, geometry, search and lookup ZIP retention but cannot manufacture historical evidence.
- The 55 previously suppressed unsupported active peer comparisons remain excluded; the active 13,479 comparisons are independently verified, not artificially restored to 13,534.
- Full browser rendering/accessibility, external live URL/API behavior, installed dependency audit and live lead delivery not certified. Build and deployment excluded per owner.

### Remaining red historical test names
- all 1,258 stable identity outlines and 14 added source routes have matching records
- nationwide new local shopping options reproduce original market counts and all locality points retain existing research
- all 291 research gap dispositions preserve original eligibility and recover only authentic V11 speed rows or real related research
- worker supports every published national JSON and CSV data path
- all neighborhood research focus selections originate in existing source profiles and mapped geography
- restored lookup-only ZIP candidates reproduce the existing source-quality rule without changing migrations or providers
- all 566 verified independent place identities have one Phase 2 route
- tests/phase2-wave2-city-evidence.test.mjs
- every geographic intersection has an actual mapped geometry and bounded area share, never serviceability
- all 41,730 ZIPs and all new city draft search routes are preserved
- tests/phase3-neighborhood-guides.test.mjs
- all national saved city and neighborhood examples exactly reproduce original ZIP rows and associated source scope
- national city and neighborhood stored contrasts exactly reproduce original FCC ZIP records
- every saved named peer comparison matches original source and locked city geography

## Application
Use PATCH_MANIFEST.json. Check each file's before_sha256 (original integrated master), previous_refinement_sha256, previous_full_audit_sha256 or already-applied after_sha256 before overwriting. This overlay includes all previous code/design/data repairs. Do not apply older overlays afterward. New recovery scripts are reproducibility-only; do not run against already-patched source. The archive contains report, evidence and full regression logs. No private keys, original raw FCC market data or deployment credentials added.

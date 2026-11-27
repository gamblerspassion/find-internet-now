# Find Internet Now — Phase 1 national page inventory and ZIP-to-place conversion
**Date:** November 23, 2026  
**Project baseline:** Verified full November 23 city/suburb/named-place master, SHA-256 `6569bfae34756077bbdd4c0851ca6445ff42a1f5494e3baddb1ae6de618cebcb`  
**Phase status:** Original route inventory and historical name crosswalk **built and tested**. The **final public page count remains unverified** because the full official 2025 place and neighborhood polygons have not yet been ingested. Nothing here activates an unverified SEO URL.

## The simple picture
We keep **one strong page per real city or suburb**, create **neighborhood pages only in larger multi-ZIP places where the location is genuinely distinct**, reuse original ZIP-specific research inside those pages, and keep ZIP search/order context working. Postal-only ZIP lookup records do **not** become SEO pages. The existing 32,488 SEO ZIP inventory is the actual migration baseline.

## Where the source audit stands

| Item | Exact count | Meaning |
|---|---:|---|
| Original SEO ZIP routes | **32,488** | Every source-approved ZIP URL has an explicit migration action; no postal-only records in this count. |
| Existing city/suburb routes | **26,702** | Already in the site source. Census place name + ZCTA intersections verified where possible. |
| Original historical named-place source | **19,251** | Every name has been reviewed; historical names are **not** verified official neighborhoods. |
| Additional separate-town/suburb **candidates** | **1,887** | 760 already inside the selected previous names plus **1,127 additional** names found by auditing all 19,251. These match independent 2020 Census PLACE names within an associated ZCTA, subject to 2025 verification. |
| Multi-ZIP-city neighborhood/community **candidates** | **6,601** | 6,082 previously staged + **519 additional** local-area names from the complete historic list; none confirmed as actual polygons yet. |
| Local-area names requiring separate identity review | **6** | Previously staged drafts that are not safe for independent canonical publication. |
| Remaining separate ZIP research reports | **3,645** | Keep while resolving true local-area named equivalents and content uniqueness. |
| Supporting provider/state/comparison/core pages | **7,215** | Preserve existing other routes. |
| **Expanded distinct URL candidate register** | **46,056** | **Working research/build register, not a certified Google sitemap or final publication count.** Six false duplicate neighborhood drafts were consolidated into existing cities. |

The calculation is `26,702 + 1,887 + 6,601 + 6 + 3,645 + 7,215 = 46,056` **candidate** URLs. Three *additional pairs of existing city URLs* share the same 2020 Census PLACE ID and are flagged for content merger: Indianapolis, Louisville, and St. James (Maryland). The current candidate register retains those URLs until research/URL consolidation QA. **The final publication count will change** after those merges and the official-neighborhood discovery/join.

### Exact fate of the original 32,488 ZIP SEO URLs

| Action | ZIP SEO URLs |
|---|---:|
| Merge the ZIP research into the city or suburb page, redirect **after** verification | 23,384 |
| Potentially replace a ZIP local report with a verified named-place page | 2,918 |
| Temporarily retain the distinct ZIP local report | 3,645 |
| ZIP lookup / city content without a separate SEO page | 2,516 |
| Resolve geographic parent first | 25 |
| **Total accounted for** | **32,488** |

The 8,018 unrelated postal-only lookup codes are **excluded from the SEO page count**. No production redirect is enabled.

## What Census identity actually establishes
- **22,147** existing city routes match one 2020 Census PLACE through the same geographic name and overlapping assigned ZIPs.
- **47** city routes match multiple possible Census PLACE IDs with the same label; disambiguate before assigning a legal geographic identity.
- **70** city routes share a unique official Census place name but have **no overlap** between the assigned site ZIPs and Census PLACE-associated ZIPs. Treat as a data conflict, not proof of matching boundaries.
- **4,438** existing city/locality labels do not have a same-name Census PLACE in the same state in this relationship file. That may indicate postal communities, place naming differences or a source mismatch—not automatic deletion.
- **567** earlier additional separate-place candidates independently reproduce exactly against the 2020 official relation file; auditing the full historical source exposed a further **1,127** possible independent Census places that were previously omitted from the draft URL selection.
- **Three known duplicate Census identities in existing city pages:** `indianapolis` and `indianapolis-city-balance`; `louisville` and `louisville-jefferson-county-metro-government-balance`; `st-james` and `saint-james`. The duplicated city source ZIP sets must be synthesized before any route redirect.

**Important methodological limit:** a 2020 Census ZCTA-to-PLACE overlap is a legitimate source-based identity indicator, but it does **not** prove a postal code is wholly within that city, define a neighborhood boundary, or prove service at a specific address.

## Everything in the March/October historical neighborhood files was reviewed

All **19,251** legacy named records were classified in `ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv`, including 6,601 local-area candidates in multi-ZIP city catchments, 2,429 single-ZIP-city local names that belong primarily *inside* their city page, 1,887 no-existing-city-name Census-place matches, 1,617 Census-place name collisions with another city route having disjoint site ZIP assignments, 1,478 historical names already matched to a city with overlapping ZIPs, 2,794 same-name city/ZIP mismatches, 1,774 unresolved postal/metro parent names, and 671 lacking residential Census ZCTA matches. These categories are **review statuses**; none is automatic permission to publish or redirect.

The historic name inventory **omits recognizable places**, including Cincinnati's Hyde Park. Cincinnati publishes an authoritative neighborhood boundary layer at `https://arcgis.cincinnati-oh.gov/arcgis/rest/services/Core/miscellaneous/MapServer/1` (field `DIS_NAME`). This layer and the 2025 Harvard City-Defined Neighborhood Dataset are available as official geographic acquisition sources, but their actual polygon features **were not downloadable in the current sandbox runtime**. It would be misleading to say they were merged.

## Development completed in this Phase 1 release

1. Fully reproducible **2020 Census PLACE/city-identity audit** for all 26,702 main city pages; line-by-line 567-place re-verification and original ZIP mapping.
2. **Complete 19,251-name historic audit**, rather than limiting discovery to the 6,854 legacy selected names. Identifies independent towns, city aliases, unassigned labels, multi-ZIP city local-area leads and missing ZIP evidence.
3. Expanded **46,056-distinct-candidate route register** with source classification, publication gate, and explicit `NOT_AUTHORIZED_IN_PHASE1` SEO status for every row.
4. Identification of **three actual duplicate Census PLACE IDs** among existing main cities; their ZIP research cannot be discarded by redirecting the old slug before merging.
5. **Official geometry acquisition scripts** for 2025 Census PLACE boundaries, full-resolution 2020 ZCTA polygons, Harvard city-defined neighborhood shapefiles, and municipal ArcGIS neighborhood polygons.
6. **Official-polygon-to-ZCTA validator** which checks polygon type, CRS, area, meaningful ZCTA intersection, repeated named areas, source authority, and provenance; successfully tested using controlled geospatial fixtures. Official polygons are still to be imported.
7. Restored a safe missing `.env.example` so the existing logo-provider QA test is reproducible without publishing private keys.
8. **477 / 477 website-source automated regression tests passed** after the new phase1 tests were added. **The production browser build and public SEO publication are separate Phase 8/7 gates.**

## What still prevents a *final* approved page count (Phase 1 exit criteria)
- Download/import and fully crosswalk **2025 Census municipality/CDP PLACE geometry** with 2020 ZCTA geography and the national city/ZIP source. Verify 70 ZIP-disjoint exact-name cities, 47 ambiguous place names, and legal identity of 1,887 newly considered independent place candidates.
- Download/import and fully crosswalk **2025 City-Defined Neighborhood Boundaries** (`https://doi.org/10.7910/DVN/02NP1O`) for the 206 included metropolitan cities, and supplement gaps with authoritative municipal GIS data (Cincinnati source above) and corroborated OSM only where appropriate. The previous historical database's points/ZIPs cannot substitute for boundaries. More real neighborhoods may be added; duplicates/aliases may be removed.
- Resolve the old same-ZIP-context near-duplicate research: **4,251** prior 6,287 neighborhood draft records share parent-city + ZIP research footprints with another named draft. That alone does not mean the true neighborhood geometries are identical, but individual page content must be distinct before public SEO indexing.
- Validate **source-backed editorial distinctness, parent city, address-qualification behavior, canonical URL, and commercial permissions** for every final named page. Do not assert that an FCC ZIP footprint guarantees a provider can be sold at an address.
- Re-run the full national page-register de-duplication after all official polygons are ingested, classify final sitemap vs alias vs ZIP lookup/redirect routes, and verify every old SEO ZIP destination. Only then certify a single **final public URL total**.

## Reproducibility commands
From the extracted full Find Internet Now source's `frontend/` directory:

```bash
python scripts/phase1/build_verified_place_identity.py
python scripts/phase1/audit_all_historical_names.py
python scripts/phase1/build_phase1_candidate_universe.py
node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs
```

For official boundary acquisition **in an environment with outbound network access**, run:

```bash
python scripts/phase1/fetch_official_boundary_sources.py \
  --output research_inputs/phase1/official --download --cdnd --all-2025-places
# Add exact name fields and authoritative municipal source files to the source-index CSV.
python scripts/phase1/validate_official_neighborhood_geometry.py \
  --source-index research_inputs/phase1/official/municipal_source_index.csv \
  --zcta-polygons research_inputs/phase1/official/census/tl_2020_us_zcta520.zip \
  --out release-evidence/phase1-national/official-geometry
```

**Source provenance**: 2020 official Census ZIP-to-PLACE relation (already in owner Google Drive), 2025 Census TIGER/Line PLACE program (`https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html`), 2025 Harvard City-Defined Neighborhood Boundaries (`https://doi.org/10.7910/DVN/02NP1O`), historic Internet 4 ALL R21 internal place-name data. The source ZIP research and commercial programs remain unchanged by Phase 1.

**Quality rule:** No random page quota, no automatic ZIP-to-neighborhood 301, no postal-only SEO pages, no fictional neighborhood geography, no auto-indexing of thin/duplicate pages.

# Find Internet Now — Phase 1 actual-source geographic reconciliation
**Date:** November 23, 2026  
**Baseline:** Full FIN website source with the Harvard 10,284-polygon integration.  
**Status:** Phase 1 national planning register and geographic data corrections applied to actual website source; 491/491 source regression tests passed. NOT a production deployment or SEO indexing approval.

## Deliverables completed

This release actually modifies the website's named-area data, the SIGNAL map's Census place index, ZIP-area relationships, and the neighborhood page presentation; it is not merely a list of proposed work.

1. **All 6,287 pre-existing planned neighborhood drafts kept intact**: original page records and FCC ZIP research are still present, no deletion or redirect. The full earlier **19,251-name historical database** and **32,488 original ZIP SEO decision register** are preserved as distinct source records.
2. **485 named neighborhood drafts matched to genuine Harvard city-defined polygons.** These use exact named features, not the parent city polygon or a ZIP outline. Another Harvard geometry match belongs to a separate-place classification.
3. **199 falsely parented town/CDP records corrected** using place identities present in both historic Census data and the site's **2025 Census PLACE vector tiles**. Actual Census place polygons and map centers were wired into SIGNAL. Examples: Deer Park, Lockland and Mount Healthy were previously rendered under Cincinnati neighborhood routes. Original draft routes are retained as unpublished records until correct stand-alone town pages are built; no untested redirects or automatically published city pages.
4. **One historical Census place discrepancy held explicitly:** Southern Gateway, VA, has an older Census identity that did not match the site's current 2025 place tile index. No invented outline or automatic redirect.
5. **10,284 Harvard map polygons spatially compared with ZIP-area shapes from the site's bundled national ZCTA vector tiles.** Of these, **10,282** have a meaningful (>=1% polygon area) ZCTA overlap. The other two are The Farallones, California, and Harbor Islands, Massachusetts. This geometric match describes Census ZCTA overlaps, **not home internet availability**.
6. **Historical ZIP inflation identified:** 332 of 486 mapped pre-existing named-area records have extra historical ZIP associations outside their mapped area overlap. The former ZIP research is retained and clearly labeled as broader research; maps and program ZIP scopes now use boundary-overlap ZCTAs when available. Example East Price Hill, Cincinnati: historic source had ten ZIPs, mapped area overlaps 45204/45205/45214.
7. **All 6,287 legacy place points cross-checked against the actual ZIP polygons:** 4,619 occur within at least one old associated ZIP; 1,664 are in a different ZCTA than their ZIP research; four fall outside the bundled ZIP polygons. Mismatched map points are not treated as verified neighborhood-camera coordinates or ZIP-specific sales eligibility.
8. **Actual site data patch:** each of the 6,287 named-area JSON records and corresponding city-directory records gained explicit classification, boundary status, verified ZIP overlaps (when present), independent Census IDs, historical ZIP mismatch evidence and noindex/redirect safeguards. 35 state files allow the frontend to read the verified Harvard-to-ZCTA overlaps. The map engine uses the shared SIGNAL dark satellite/mint outline system.
9. **Original neighborhood vs nearby-place sorting is now performed for every one of the 6,287 planned drafts using 2025 Census municipality geometry.** 485 have exact Harvard city-defined polygon match; 4,224 have historical points inside their assigned parent municipality but need their own neighborhood polygon to be identified precisely; 622 source points are inside a different existing city already known to FIN; 257 source points are inside a separate Census place not yet mapped to another existing site city; 498 are outside their assigned city and are not presently inside another mapped Census place; 199 are independently recognized Census places already matched by name; one is a historic place-ID discrepancy; one has no verified parent city polygon. These are **location/classification decisions, not new SEO publication counts**. Old URLs and original research remain intact until a validated page migration is ready. The 485 mapped neighborhoods use a verified point inside their Harvard polygon to center SIGNAL, and the 199 independent places use their official Census place map center. Postal city labels are not treated as legal municipality borders.
10. **Public worker allowlist updated** so the new geographic JSON files can be delivered. Original provider rankings, backend order submissions, FCC reporting periods and existing ZIP shopping lookup are not changed.

## Honest boundary of this phase

- **5,602 planned names remain source-backed named locations without independently confirmed neighborhood polygons.** They have not been deleted and are not falsely highlighted with parent city or entire ZIP boundaries. Their local research and named discovery survive. The source point is used only when it passes geographic checks; otherwise the page uses a parent-city camera until better evidence is available.
- The 9,768 additional Harvard polygons outside the former candidate URL list are **map/research opportunities, not automatically approved SEO pages**. Preserving the planned scope does not require publishing all of those.
- Phase 2 should develop the 26,702 existing city pages and the verified independent place candidates; Phase 3 develops original neighborhood content and qualifies additional Harvard areas; Phase 4 handles ZIP migration/redirects; Phase 7 decides public indexing. **No already planned area is being discarded for lacking a polygon.**
- **This does not prove all geographic identities are final** or that 55,824 candidates should be indexed. It does complete the site-level reconciliation and protects original locations while creating usable, honestly scoped map/ZIP foundations for subsequent phases.

## Validation and reproducibility

Run these source scripts in order from the `frontend` directory (Python requires `shapely`, `pyogrio`, `pyproj`):

```bash
python scripts/phase1/reconcile_planned_neighborhoods_final.py
python scripts/phase1/audit_planned_area_camera_points.py
python scripts/phase1/apply_verified_planned_area_context.py
python scripts/phase1/wire_census_places_into_signal.py
python scripts/phase1/audit_parent_city_place_containment.py
python scripts/phase1/finalize_parent_city_named_area_sorting.py
node --experimental-strip-types --test tests/*.test.mjs
```

**Final test result:** 491 passed / 0 failed. Both edited JSX components parsed successfully; all 35 new state files and all original named-area city JSON files parsed. This is source-level QA, not a browser-based production visual test.

Files of interest in `release-evidence/phase1-national/final-planned-area-reconciliation/`:
- `FIN_PHASE1_ALL_6287_PLANNED_NEIGHBORHOODS_RECONCILED.csv`
- `FIN_PHASE1_WRONGLY_PARENTED_CENSUS_PLACES_TO_RECLASSIFY.csv`
- `FIN_PHASE1_ALL_19251_HISTORICAL_NAMES_PRESERVED_WITH_MAP_MATCH.csv`
- `FIN_PHASE1_ALL_HARVARD_NEIGHBORHOODS_ZCTA_SPATIAL_OVERLAPS.csv`
- `FIN_PHASE1_ALL_6287_ORIGINAL_NAMED_AREA_POINT_ZCTA_QA.csv`
- `FIN_PHASE1_CENSUS_PLACE_OUTLINES_WIRED_TO_SIGNAL.json`
- `FIN_PHASE1_ALL_6287_ORIGINAL_AREA_PARENT_CITY_GEOGRAPHY_QA.csv`
- `FIN_PHASE1_ALL_6287_PLANNED_AREA_FINAL_CITY_NEIGHBORHOOD_CLASSIFICATION.csv`
- `FIN_PHASE1_FINAL_GEOGRAPHIC_SORTING_QA.json`
- `FIN_PHASE1_NAMED_AREA_SPATIAL_RECONCILIATION_QA.json`
- `FIN_PHASE1_NAMED_AREA_CAMERA_VALIDATION_QA.json`
- `FIN_PHASE1_ACTUAL_WEBSITE_AREA_DATA_PATCH_QA.json`

**Release safety:** No 301 redirects, new sitemap entries, automatic SEO approvals, provider coverage claims or pricing rules were created from this data.

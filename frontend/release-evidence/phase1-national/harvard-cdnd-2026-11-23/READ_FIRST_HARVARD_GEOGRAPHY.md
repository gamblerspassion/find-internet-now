# Find Internet Now — Harvard neighborhood geography import (Nov 23, 2026)

## What was downloaded and verified

The user's `MyDrive/dataverse_files.zip` is **588,481,811 bytes**, SHA-256 `6339ab65c4adb702931fbcac57d886fca9f04e1532bedb47ee481bd64009674d`, verified via the five Google Colab-generated parts, including each part checksum. Archive CRC integrity passed. Harvard dataset: City-Defined Neighborhood Boundaries in the United States, https://doi.org/10.7910/DVN/02NP1O.

The archive contains **501 non-directory files**, including **269 nested shapefile ZIP archives** and **208 `.rds` files**. Harvard's `other_data/city_list.csv` catalogues **336 target cities**. We scanned **all 269 inner shape archives** without a missing/corrupt archive. Source categories: **147 city-defined neighborhood datasets**, **82 neighborhood-association datasets**, and **40 homeowners-association datasets**. These are NOT interchangeable geographic units. This release uses only city-defined boundaries for local-area outlines.

## Actual source results

City-defined shape archives have **13,480 polygon feature records**. **11,583** have text names; **1,431** are coded, and **466** are blank or lack a recognizable name field. **11,580 valid named polygons** were transformed into WGS84 geographic data (three invalid shapes held). We generated **129 source-city GeoJSON datasets** containing valid named geometry; there are not 129 independent cities automatically authorized as public pages.

The actual site's city inventory was matched by state plus normalized city identity. **121** of those Harvard source cities matched exactly one existing FIN city page, yielding **10,284 unique, non-conflicting named polygon identities** for immediate map use. **486** correspond to existing named-area draft URLs; **9,798** are newly discovered source-backed area candidates, not approved SEO pages. **155 review entries** cover duplicate labels, bad/generic labels and source cities without an unambiguous FIN parent. See the complete CSVs.

The original **19,251 historical neighborhood names** have been compared by state and normalized label to Harvard city-defined source names. Of those, 916 are unique name/state matches, 20 have multiple same-name polygon records, 43 are ambiguous between cities, and the remainder do not have an exact verified city-defined name match in this source. Name similarity is not proof of matching polygons or ZIP boundaries; the CSV deliberately does not grant automatic publishing.

## What is built in website source

The imported geometry lives in `frontend/public/signal/assets/region-ids/official-city-neighborhoods/{STATE}/{city-slug}.geojson`. One small file per city; the local-area map resolver now reads `row.map_asset` and selects the exact requested polygon by area and parent city. The existing `official-areas/{STATE}.json` records point to those files, while retaining prior Census town maps. Source authority, bounds and `DRAFT_NOT_SEO_APPROVED` are preserved.

The existing dark-satellite SIGNAL basemap and mint-outline style are unchanged. ZIP lookup, city research, provider ordering, sitemap and redirection behavior remain unchanged. **No new URLs have been made indexable; no automatic redirects were added.** Feature attributes alone do not prove residential address eligibility or authorize a public neighborhood page.

### Verification

- **485 of 485** automated website tests passed, including the new integration tests for Cincinnati's Hyde Park and the noindex rule. See the full log.
- All **10,284** source-to-map index references resolved to exactly one matching valid named GeoJSON feature, with **0 missing or mismatched references**.
- Cincinnati's source contains 75 features; 68 individually named nonconflicting map outlines are exposed. Duplicate name slugs are intentionally held.

## What remains before declaring Phase 1 geographically final

1. Resolve unnamed/coded official city-defined boundaries, especially New York and other cities using numeric labels; use source codebooks or municipal identifiers rather than inventing names.
2. Review the 9,798 additional Harvard-labeled geographic candidates for distinct place identity and independent editorial value before adding page routes.
3. Determine precise many-to-many Census ZIP-area overlap for validated areas using actual polygon geometry (site has `zcta.pmtiles`; this release does not pretend ZIP overlap has been calculated from this archive).
4. Obtain official city boundaries for neighborhoods outside the 147 mapped city-defined datasets as needed; association/HOA boundaries are not a substitute.
5. Reconcile duplicate/alias neighborhoods and recalculate final index-approved page count. The previous 46,056 URL candidate register remains provisional, not a final index count.
6. Render and visually review production pages and ordering flow before deployment. Source tests alone do not certify live pages.

**Source baseline:** Phase 1 483-pass complete website source, upgraded to 485 passing tests in this patch. Apply patch to that exact source release or use equivalent file comparisons; do not overwrite unrelated newer site changes.

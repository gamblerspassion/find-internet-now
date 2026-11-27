# Find Internet Now — Brick 12: Verified Local Comparison & Editorial Recovery

**Date:** November 16, 2026. **Source baseline:** Brick 11, not deployed. **Scope:** Research/content/SEO data, not build, browser test, publication or live commerce.

## Actual changes

- Enhanced `frontend/scripts/integrated_research_modules.py` with three source-bounded local decisions: independent fiber-vs-cable footprint, different technology footprints from one brand, and wired-vs-fixed-wireless footprint.
- New comparisons require the **same FCC reporting period, same ZIP geographic basis, same nonzero source-location denominator, and documented consumer operator IDs**. They do not add overlapping network footprints or claim an address can order a plan.
- Generated **26,958** new comparison claims and checked each against its source records, including technology, operator, measured percentage, denominator, period, numerical difference, and explanation. Source audit: **PASS; 0 reported errors**.
- Recomputed editorial source decisions for **41,730** ZIP records: **32,664** quality candidates, **267** direct ZIP editorial holds, **8,799** context-only lookup ZIPs.
- Resolved exactly **322** of Brick 11's **589** ZIP editorial holds. No Brick 11 quality candidates were newly held. The resolved-case CSV contains **each ZIP, original reason, new comparison and consumer answer, source period and refs**.
- Remaining ZIP cases: **196** substantive-duplicate holds (**15** clusters), **49** single-question findings, and **22** with no selected verified finding. Keep them accessible for lookup; no fabricated content to force indexation.
- The remaining city (**90**) and provider-city (**74**) editorial holds are unchanged because no new verified city/provider-city evidence was added in this release.
- National SEO inventory: **42,929** candidates = **32,633** ZIP + **2,495** city + **7,707** provider-city + **14** providers + 80 other. It is **not** a published sitemap.
- Rebuilt the route-owner inventory to match **42,929** candidates. Historical 10,856 source terms and **2,841** appropriate existing keyword destinations remain unchanged.

## Exact validation

- **84/84** Node source tests pass; **4/4** legacy keyword-routing Python tests pass.
- **34/34** cross-family source acceptance checks pass.
- **26,958/26,958** new local comparison claims pass source-record validation.
- Source ZIP lookup **41,730**; no new city/provider-city permutations, pricing or demand statistics invented. No production or browser build attempted.

## What gets tackled next

1. **196 remaining duplicated ZIP pages:** start with the largest **142**-ZIP cluster of nationally repeated speed/technology facts. Investigate locally verified source differences, and hold any without a distinct customer answer.
2. **49 one-topic and 22 zero-finding ZIPs:** use independently sourced R35 neighbors or V11 speed facts only if comparable; otherwise lookup-only.
3. **90 city / 74 provider-city holds:** use real city-associated ZIP variation and provider-specific source evidence; do not approve thin pages automatically.
4. **Current pricing comparisons:** require dated authorized offer and address qualification. Archived price examples and network footprints are **not** current orderable quotes.

## Primary editable files

- `frontend/scripts/integrated_research_modules.py` and `build-integrated-content.py`
- `frontend/scripts/verify-brick12-local-comparisons.py`
- `frontend/reports/content-engine/BRICK12_NEW_COMPARISON_SOURCE_AUDIT.json`
- `frontend/reports/content-engine/BRICK12_RESOLVED_ZIP_EDITORIAL_CASES_322.csv`
- `frontend/reports/content-engine/BRICK12_REMAINING_DUPLICATE_GROUPS.csv`
- `frontend/reports/content-engine/BRICK12_EDITORIAL_REVIEW_ACTIONS.csv`
- `frontend/reports/content-engine/PAGE_INTENT_OWNERS_ALL_42929.csv`
- `frontend/reports/SEO_PUBLICATION_AUDIT.json`

**Important:** ZIP source records, lookup pathways, current unavailable-offer limitations, historical Research60 data and Brick 11 rollback remain intact. No actual Google indexation or retail availability is claimed.

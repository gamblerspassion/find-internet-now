# Brick 14 — national page-family and customer-navigation work

Date: 2026-11-16
Baseline: Brick 12 complete source (Brick 13 provider identity guard is retained separately and must be merged in the next full source release).
Status: Targeted cross-family source patch; not a new complete source release, not built or deployed.

## What was inspected

The generated `PAGE_INTENT_OWNERS_ALL_42929.csv` inventory contains 42,929 proposed candidate routes across eight page families: 32,633 ZIP, 2,495 city, 7,707 provider-city, 55 state, 14 provider, 15 static, 5 research and 5 technology. These are editorial candidates, not published live pages. All rows have a primary shopper intent and a documented evidence/purpose field; those fields alone do not prove customer quality.

Across 55 state-overview records, 77 of the first eight prominent city links in 33 states were outside the state's approved city slug list. The 55 state rollups also contain 5,090 network operator records, of which 4,579 use numeric FCC reporting identifiers. This is a reporting-identity count, **not** a count of invalid data or pages. Network data remains valuable for research but does not by itself establish a retail brand.

## Actual source changes

1. `frontend/src/pages/Area/AreaPages.jsx`: prominent state-city links now use the already computed approved-city list; source operator tables explicitly distinguish unmapped research identities from verified consumer-brand links; city operator links require the existing provider-city eligibility check. FCC network counts remain available.
2. `frontend/src/pages/Zip/ZipSections.jsx`: shopper-facing wired head-to-head selection now requires a mapped consumer brand, preventing anonymous FCC operators from being ranked as shopping choices. Other research data remains available.
3. `frontend/src/components/comparison/Comparison.jsx`: verified brands link to the consumer-brand profile; unmapped operators are presented as research-only; a listed offer requires a mapped consumer brand and is explicitly subject to address verification.
4. `national_page_family_audit.py`: reproducible read-only audit of all eight candidate page families and state navigation/source identities.
5. `test_national_page_family.py`: eight checks passed.

## What is not claimed

No production build, browser QA, Netlify deployment, current retail pricing validation, or new national SEO regeneration was performed. The patch corrects shared display/selection behavior but has not been integrated with the separate Brick 13 national data correction. The audit is from the Brick 12 complete baseline. A future combined source release must run all existing source and browser tests before replacing the current pointer.

## Next whole-site engineering priority

Continue with shared page-family data quality and buyer comparison behavior, particularly brand-to-network identity mapping, canonical provider routes, source period labeling, and current-offer eligibility. Avoid creating SEO-only filler or inflating candidate counts. Integrate the separate Brick 13 identity patch and this cross-family patch, then rerun the full national data pipeline before a complete release. Production build remains last.

# Find Internet Now — Brick 9, local-search/content-engine implementation

This release extends the complete Brick 8.1 source. It **does not** replace SIGNAL, the national research datasets, or the partner-first commercial catalog.

## Actual new implementation
- Shared ZIP, city, brand-profile, and provider-city publication criteria; local brand pages now use the same quality predicate as the route manifest.
- Deterministic 55-state local-search compiler: 10,387 original provider-city records; 7,781 distinct-content candidates; 2,606 not selected (56 source gate, 2,550 insufficient local differentiation). Original records remain viewable.
- 2,585 city routes approved from the existing state/city records. 55 small approved-city shards make state hubs link to all eligible cities in their initial HTML, with compact expandable directories.
- Countrywide route-publication audit: 32,848 ZIP, 2,585 city, 7,781 provider-city, 14 vetted national-brand profiles, 80 static/state/research/technology routes; **43,308 candidate destinations**, not 43,308 deployed/indexed pages.
- Three useful national consumer task pages: `/moving`, `/lower-bill`, `/disconnected`. Their ZIP/location searches retain the intent through results; no spun city variations.
- Historical keyword router updated to recognize the three task families and link only to locally quality-eligible provider-city records. Historical demand is NOT current ranking or search volume.
- Versioned R2 worker updated to serve the new public editorial route indexes. National deployment script can produce split XML sitemaps from the same data **only with a valid HTTPS origin and explicit editorial approval**, and uses no invented update dates.
- Existing content engine, the map, partner-first results, privacy sanitization, and the 41,730 ZIP records are unchanged.

## Reproducible QA
In `frontend/`:
```sh
node scripts/build-local-discovery.mjs
node scripts/build-seo-publication.mjs
node --experimental-strip-types --test tests/*.test.mjs
python3 -m unittest tests/test_keyword_content_plan.py
```
Tests: 69/69 Node, 4/4 keyword. Route integrity report: `frontend/reports/SEO_PUBLICATION_AUDIT.json`. Per-page inclusion/rejection reasons: `frontend/reports/LOCAL_SEARCH_ELIGIBILITY_QA.json`. Both reflect data-source eligibility, not human editorial approval or Google indexing.

## Still not delivered/proven
- Real clean production React build and browser acceptance (`craco` missing in this environment).
- Public deployment and actual indexing. No public XML files emitted in staging and editorial review not signed off.
- Up-to-date query demand, Search Console performance, and ranking results for FindInternetNow.com.
- Full human review of representative local pages. The automated useful-content floor is a conservative provisional screen, not a substitute for editorial QA.
- Carrier order integrations / confirmed live sellable quotes beyond the older documented Starlink handoff. Customer ordering was not changed.
- Other Manus requests outside this brick: expand proven consumer-brand crosswalk, validate unmatched H3 coverage references and the zero-byte Lumen logo, real map/UI browser QA, selective provider-ZIP pages.

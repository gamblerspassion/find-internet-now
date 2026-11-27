# Find Internet Now — NATIONAL CITY / ZIP / NEIGHBORHOOD COMPLETION SOURCE

**Version:** 2026-11-23 national city-first source release, after Brightspeed 450-test release.  
**Release status:** Source/data integration complete. NO production deployment, publication/redirect activation, full React build, independent editorial approval or live order verification.

## What this release actually builds

The complete proposed national V1 canonical register of **40,480** unique URLs has been matched to the current development source:

| Page family | V1 count |
|---|---:|
| City — single residential ZIP | 24,057 |
| City — multiple residential ZIPs | 2,645 |
| **City total** | **26,702** |
| Independent local ZIP reports | 6,563 |
| Provider-by-city | 6,849 |
| Provider-by-state | 256 |
| Provider profiles | 14 |
| Comparison pages | 18 |
| State hubs and other static content | 78 |
| **Total** | **40,480** |

All **41,730 ZIP records** remain usable as ZIP lookup keys. The ZIP disposition ledger has no missing keys:

| ZIP rule | Count | Status |
|---|---:|---|
| Merge ZIP research into city, propose redirect only AFTER QA | 24,057 | city source produced / 301 withheld |
| Keep independent local ZIP report | 6,563 | kept |
| Postal-only ZIP | 8,018 | searchable, no residential SEO |
| City-local section or lookup only | 2,933 | lookup preserved |
| Residential ZCTA missing valid parent | 159 | geography hold |
| **Total** | **41,730** | |

The older draft of 24,150 redirects incorrectly included **93 targets absent from V1**. All 93 are in `93_CITY_TARGET_ABSENT_REDIRECT_HOLDS.csv`; this build emits only **24,057 QA-only redirects**, not active redirects. Do NOT publish the text file as an active Netlify redirect configuration. ZIP search, available provider ranking, shopping and Apps Script are preserved.

## City content: all 26,702 audited

- 26,365 city records have original source-backed ZIP research; **337** require research-source remediation (319 source gap, 18 network-only without an original finding).
- 26,252 distinct exact full city finding fingerprints across 26,702 city records. This is a duplicate screen, NOT a determination of independent editorial quality.
- The `build-city-first-research.py` program has been updated to select up to ten findings for one-ZIP localities and twelve for multi-ZIP localities, keeping the lead and the most relevant supporting network data, and has regenerated the complete city research catalog. The median finding word count moved from **97 to 148** without reducing any supporting city findings. Extra supporting findings use collapsible UI.
- Source quality: 25,292 source-rich, 995 with research material, 78 light, 337 missing original research (split above).
- The row-by-row originality QA identifies **1,806 further local-research expansions, 579 multi-ZIP editorial syntheses, and 368 weak lead selections**. These are work queues, not blank/unimplemented routes.
- A high number of source findings is not synonymous with detailed, independently researched writing or current retail orderability. Source reports use FCC/ZIP evidence, not household-verified availability.

## Neighborhoods: keep candidates, no fabricated pages

- **10,035** legacy named-neighborhood **research associations** have matching V1 city parent routes; each is in `ALL_NEIGHBORHOOD_POINT_RESEARCH_NO_PUBLICATION.csv`.
- **Zero** named-neighborhood routes pass the required geometry, parent-city, distinct local evidence and user-intent tests. A named point plus associated postal ZIPs is not a verified neighborhood boundary.
- V1 rule: one approved named neighborhood can replace ONE of the 6,563 retained distinct ZIP URL slots if it serves the same local intent and has independently verified geography/content. No automatic addition to 40,480 URLs. For any proposed neighborhood with genuinely new search intent, separately review a V2 URL budget.

## What changed in actual source (not just the audit tables)

1. `scripts/build-national-city-first-completion.py` builds national route and editorial QA from all three immutable planning registers, all ZIPs, all city records, and historic neighborhood research. Rerunnable and assertive.
2. `/public/data/national-city-first/state-city-directories/{STATE}.json` contains the complete local city directory for each of 55 states/territories, rendered as searchable/paginated state guide links.
3. `/public/data/national-city-first/zip-route-decisions/{ZIP3}.json` gives every ZIP's exact city link and proposed canonical role, instead of guessing its city from postal name.
4. City pages accept `?zip=NNNNN` only when the ZIP is actually associated with the requested city, using it for shopping/map context. The future city map-switch feature remains disabled until publication gates pass.
5. City SEO summaries/FAQs use original ZIP-source evidence and dated information. Extra source-backed findings are visible on expansion without pushing down the conversion hero.
6. Cloudflare public-data worker allowlist includes only public new JSON reads and never enables active redirects.

## Production controls and remaining acceptance gates

**NOT DEPLOYED / NOT CLAIMED:** full CRA/CRACO React production build (dependencies unavailable in current runtime); real browser desktop/mobile screenshot inspection; address-qualified carrier offers; live order-submission and Google Sheet receipt; reviewed sitemaps/robots and redirect staging; rendered editorial approval of all pages; official neighborhood geometry and deduped local intent.

There are no automatic 301s or 26,702 sitemap activation flags in this release. `public/data/national-city-first/national-release.json` has `enabled:false`, `sitemap_enabled:false`, `redirects_enabled:false`.

### Reproduce the full national data and verification

```bash
cd frontend
python scripts/build-city-first-research.py
python scripts/build-national-city-first-completion.py
python scripts/audit-national-city-content-originality.py
node --experimental-strip-types --test --test-concurrency=8 tests/*.test.mjs
```

**Verified after final city content regeneration:** 458/458 full Node source tests passed; 23/23 focused national routing/worker tests passed. Logs included with patch. These are not browser QA.

### Where to find the complete execution queue

- `ALL_40480_CANONICAL_PUBLISHING_QA.csv`: every proposed canonical, family, source/SEO status and hold.
- `ALL_41730_ZIP_DISPOSITION_EXECUTION.csv`: exact per-ZIP role/parent/target and why not redirected yet.
- `ALL_26702_CITY_CONTENT_AND_GEO_QA.csv`: exact per-city URL, source findings, gap flags, zip links, content tier and retail channel.
- `ALL_26702_CITY_RESEARCH_ORIGINALITY_QA.csv`: actual research fingerprint and editorial expansion queue.
- `ALL_55_STATE_EXECUTION_SUMMARY.csv`: every state summary; 55 directory files, including empty states.
- `ALL_NEIGHBORHOOD_POINT_RESEARCH_NO_PUBLICATION.csv`: historic association and rigorous no-publication status.
- `337_MISSING_ORIGINAL_CITY_RESEARCH.csv`: exact missing research rows.
- `93_CITY_TARGET_ABSENT_REDIRECT_HOLDS.csv`: exact invalid proposed redirects.
- `ZIP_REDIRECTS_QA_ONLY_DO_NOT_DEPLOY.txt`: the 24,057 inactive 301 candidates.

**Future SEO decision:** The site should publish only pages with a rendered experience, documented, non-duplicative local value and correct city/ZIP canonical decisions. This source enables finishing them nationally; it does not falsely mark them published.

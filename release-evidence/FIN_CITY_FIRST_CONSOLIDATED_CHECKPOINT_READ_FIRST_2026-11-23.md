# Find Internet Now — Consolidated city-first shopping checkpoint (2026-11-23)

**Includes the audited master, FCC, map, city content, and review-stage revisions, followed by this new candidate-only shopping improvement.**

## Actual source advances

- 26,702 planned city routes remain; V1 canonical inventory stays **40,480** (26,702 cities + 6,563 localized ZIP pages + 7,215 other pages).
- 26,364 city records retain `PENDING_RENDER_QA` and are not automatically indexable; the publication staging generator can be safely rerun (zero changed records on this audit).
- All 338 blocked city routes now have at least one working **program selection source**, without granting indexing approval.
- 320 cities with no direct-network partner-city row now display existing ZIP candidate programs via separate `candidateOnlyCities` data; 258 are Starlink-only, and 62 feature multiple programs. 61 have a wired-program candidate. The stricter original `cities` direct-network data in all 51 changed state files remains intact.
- The candidate fallback uses the existing exact retail program names, ranks, associated residential ZIPs and source statuses. Only the owner catalog's 12 programs qualify; Xfinity is restricted to OH/IN and Spectrum to its established city sales-market rules.
- 18 network-evidence-only city pages have a human-friendly FCC-backed local report instead of internal editorial-gap language. A city with one ZIP and one program remains fully valid for shopping.
- The 337 original editorial finding gaps remain: 314 ZIP-candidate-only without local research, 18 direct-network observations without original findings, and 5 postal/formal-Census-name splits. These need factual content work, not invented claims.

## Testing and release state

- **407/407** full automated source tests passed. Test log: `release-evidence/FIN_CITY_FIRST_407_TESTS_2026-11-23.log`.
- ZIP-candidate fallback and publication staging are idempotent; no commercial direct-evidence records were deleted or renamed.
- **Not yet verified:** a compiled React production build (archived source lacks installed CRACO dependencies), true browser/mobile layouts, production form submissions, full editorial QA and deployment.
- All existing ZIP redirects remain disabled; no sitemap or index flags were changed.

## Apply just the incremental patch

Unzip `FIN_CITY_FIRST_CANDIDATE_ONLY_SHOPPING_PATCH_2026-11-23.zip` into the November 23 source **after** applying the previous four patches. Or instead start from the consolidated master multipart archive in this release, which already contains everything.

From `frontend/`:

```bash
node scripts/build-city-first-candidate-only-programs.mjs
node scripts/build-city-first-publication-candidates.mjs --apply
python scripts/audit-city-first-source-gaps.py
node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs
```

The candidate-only generator writes a separate key within the same city-program JSON files. It must run **after** any older script that regenerates direct-network `partner-city-by-state` records.

## Five city-name routes still requiring authoritative geographic reconciliation

The pairs are Nashville / Nashville-Davidson government (balance), Indianapolis / Indianapolis city (balance), Boise / Boise City, Macon / Macon-Bibb County, and Honolulu / Urban Honolulu. Official government/Census place labels exist, but the former postal-city ZIP sets do not automatically equal the Census-place geometry. Therefore this release does not copy measurements across them or silently redirect routes. The attached five-city repair map lists the exact ZIP-set differences.

## Important ownership

The city page is the primary local landing page. ZIP pages retained in the 6,563 local inventory remain unchanged. Fiber, cable, fixed wireless (T-Mobile Home Internet and AT&T Internet Air) and Starlink can appear together. A single partner program is sufficient to display shopping cards; source-backed editorial approval remains independent.

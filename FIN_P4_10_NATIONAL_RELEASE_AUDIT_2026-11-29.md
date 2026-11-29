# P4.10 — National regression and release audit

**Status: partial; source-level audit gate implemented and tested. National release NOT accepted.** Parent pilot commit `d87c066e0cdcb56fddf3cb5a43df82a258dad556`. Production main at `8ca0fd7066ba1451ee1fc50c136ec855f2288505` at audit start.

## Current source inventory readback

Read the actual pilot GitHub files `frontend/public/data/seo/locked-city-first-manifest.json`, `lookup/locations.json`, and `seo/release-manifest.json`, plus the seven expansion route declaration modules. Base candidate count 55,781; all unique. ZIP registry 41,730 unique, with 3,645 overlapping candidate ZIP paths, yielding 93,866 base destinations. Expansion route declarations add 136 distinct destinations (21 commercial, 80 local guides, 14 provider brands, 8 services, 6 product comparisons, 4 tools, 3 studies). Total 55,917 candidates and 94,002 unique destinations; unsafe route format count zero. Historical raw-market manifest reports 918 shards, 41,730 validated ZIP rows and complete raw-market integrity; this is a manifest readback, NOT a fresh independent read of all 918 raw shards. Existing approval is STAGING_ONLY, publicPublicationAuthorized=false. Both root and frontend package-lock.json returned GitHub 404; public build deliberately rejects absent reproducible lockfiles.

## Implementation

Added a final assembled deployment audit that revalidates the generation ledger and checks all deployed document SHA-256 digests, byte lengths, canonical/robots/H1/link contracts via the existing crawler validator, referenced compiled CRA JS and CSS, exact routing rules and hashed-asset headers, exact crawler files, no stray index.html pages, no redirect shadow, no raw data or generation metadata leakage, and host footprint bounds. Installed before the existing atomic staging swap; a failure keeps the previous SSR artifact. Audit result is written outside the publish tree. A standalone read-only CLI repeats those checks on the actual assembled build: `cd frontend && REACT_APP_SITE_URL=https://findinternetnow.com REACT_APP_SEO_INDEX_MODE=staging node scripts/audit-national-static-release.mjs static-national/<generation-id>`.

## Tests actually executed

Node v22.16.0 / npm 10.9.2. Recovered P4.8/P4.9 source tests and new P4.10 deployment-fixture tests: `node --test tests/*.test.mjs` on the isolated subset; 28 passed, 0 failed (8 P4.8, 13 P4.9, 7 P4.10). P4.10 fixture invokes an injected canonical-check callback, not real React or full crawler content. Syntax checks on CLI and modified installer passed. These tests are not the full project suite. No live deploy, order submission, or browser test was performed.

## Release blockers and outstanding verification

- npm ping to registry.npmjs.org failed EAI_AGAIN, git clone transport DNS failed; no local dependency cache. No complete compiled React build or full national HTML generation in this run. GitHub connector read/write is operational; it is not a network-enabled Node runtime.
- Both dependency lockfiles are absent. Restore verified lockfiles or generate them in a network-enabled environment and audit resolved dependencies; do not fabricate lockfiles or waive the gate.
- P4.10 remains open: run the full source regression, restore/verify the complete data, compile actual React, render all routes, verify final assembled output, deploy only to an isolated non-production preview, compare real response status/cache/redirect behavior and hydration/checkout/map behavior, measure mobile/desktop matched cold/warm performance and hosting footprint/costs. Public-mode held local guides can intentionally return notFound; exact classification/behavior must be resolved in real public-equivalent audit, not by suppressing failures. No speed superiority claim or public SEO promotion.
- Preserve production static guard, existing release approval gates and rollback. Do not promote this commit until the outstanding gates pass. The generated audit explicitly reports productionPromotionAuthorized=false.

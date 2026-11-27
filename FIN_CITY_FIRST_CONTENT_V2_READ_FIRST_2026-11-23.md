# Find Internet Now — City Content V2 Source Checkpoint
Date: November 23, 2026
Source base: FIN_CITY_FIRST_CONSOLIDATED_MASTER_407PASS_2026-11-23.tar.zst

## What actually changed in the website

- **26,702 city content records regenerated**, preserving ZIP findings, source periods and provider-shopping data.
- **2,645 multi-residential-ZIP city pages** now have the full source-backed ZIP-by-technology comparison data, rather than only five selected source findings.
- **2,052 multi-ZIP city pages** have one or more defensible measured contrasts (>= 8 percentage points using the same technology and source period, >= 100 source locations and >= 10 reported network locations). **593** have no material measured contrast and must not display invented differences; they still show their available ZIP network profiles.
- **24,057 single-residential-ZIP cities** retain the existing ZIP research within their city content record, without creating duplicate independent ZIP articles.
- **166 extreme/enterprise-looking speed examples** excluded from consumer-facing city speed highlights, without altering underlying source facts.
- City React UI updated with measured side-by-side contrasts, full ZIP network table, source notes, ZIP-map selection links, city-local synthesis and sticky mobile-friendly section navigation. Existing provider cards and map stay ahead of the research.
- **10,035 conservative neighborhood source packets** prepared from legacy named localities; **9,815** have original ZIP research, **6,005** overlap a retained local ZIP page. They are strictly research-only, not published neighborhood pages or verified neighborhood boundaries.
- **40,480-route V1 city-first canonical candidate manifest** generated: 26,702 city, 6,563 local ZIP, 7,215 other supporting routes. **24,225 V1 candidate URLs** are not in the previous source-approved sitemap. It is `active: false`, with no public sitemap replacement, no redirects, and no automatic indexing.
- SEO publication source now reads the same city research layer as React city pages and supports city states without research shards.
- Read-only site data Worker now allows the new release JSON paths.

## Nationwide content QA

| Item | Count |
|---|---:|
| Existing city pages in plan | 26,702 |
| With at least one original ZIP research finding | 26,365 |
| Without original research finding | 337 |
| City overview records staged PENDING_RENDER_QA | 26,364 |
| Multi-ZIP city pages | 2,645 |
| Multi-ZIP pages with defensible measured comparisons | 2,052 |
| Multi-ZIP pages without measured comparison | 593 |
| Neighborhood research packets | 10,035 |
| Newly published neighborhoods | 0 |
| Total V1 planned canonical pages | 40,480 |

## Test evidence

- Full Node source regression suite: **414 passed / 0 failed** (latest test log provided).
- Source generators are idempotent: repeated runs produce identical state shards.
- Independent QA scripts produce full 26,702-row content status and 10,035-name neighborhood source queue.
- Source-level tests do not equal browser QA.

## SEO and deployment truth

The **current (older) source-approved SEO manifest is still ZIP-first**: 32,488 ZIP and 2,481 city routes among 42,184 source-approved total routes. It is not the new live canonical inventory. The V1 manifest is separate, disabled, and awaits rendered QA and migration activation.

The archive lacks installed Node dependencies. An npm registry probe failed DNS resolution (`EAI_AGAIN`); the production React/CRACO build and mobile browser checks have not passed in this environment. Do not claim the website has been deployed, or that 26,702 pages are human-edited and index-ready. The substantive national city copy is assembled from existing original ZIP research, not individually human-written.

## Reproducible commands (from `find-internet-now/`)

```
python frontend/scripts/build-city-first-research.py
python frontend/scripts/build-city-neighborhood-source-packets.py
python frontend/scripts/audit-city-content-v2.py
python frontend/scripts/build-city-first-v1-canonical-manifest.py
cd frontend
node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs
```

The update ZIP is an overlay against the specified consolidated base. Extract it at the `find-internet-now/` root. Do not apply it against an unrelated older build.

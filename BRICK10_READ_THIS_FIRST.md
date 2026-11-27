# Find Internet Now — Brick10 (SEO + Research60 + Content Intelligence + Historical Keyword Integration)

**November 16, 2026 — current source supersedes Brick9 as the next development baseline.**

Brick10 keeps the full Brick9 national website and the original SIGNAL map. It intentionally does **not** attempt a production React/CRACO build, deploy a public sitemap, change live carrier checkout, or assert current organic keyword volumes.

## What is actually new

- **One national editorial decision per ZIP** in `frontend/public/data/editorial/###.json` (918 shards), generated directly from the same market and page-blueprint facts used by the site. The ZIP loader, displayed findings, comparison, research links, and SEO sitemap gate read those decisions; no unrelated editorial database or made-up product inventory.
- **All 60 Research60 applications** explicitly triaged in `frontend/reports/content-engine/RESEARCH60_IN_OUT_DECISIONS.csv`. Data-period, boundary, identity, external Census, and commercial limitations remain visible.
- **All 38 research/content modules** explicitly triaged in `frontend/reports/content-engine/MODULE38_IN_OUT_DECISIONS.csv`. Selected ZIP material is one lead and up to three genuinely different consumer questions, not 38 blocks or random spin. Shopping and research are separate from dealer routing.
- **Page uniqueness QA** holds 57 ZIP pages with the same source-derived substantive evidence signatures (excluding ZIP/name/source reference IDs from the fingerprint); 143 direct ZIPs in editorial review in total. Source findings are not deleted.
- **Research-to-shopping connection:** ZIP articles draw real evidence-based conclusions, show a selected local network comparison (technology, reported coverage, advertised speed ceiling, explicit address-check), link to existing original published research; full source network table remains available. Dated price examples from Brick8.1 remain historical and are not presented as current orderable offers.
- **Keyword inventory:** 10,856 Brick9 keyword rows reconciled to 33-source archived R9 ledger (10,854 matched; 72 extra archive terms retained separately). Each has a content cluster, existing route/intent outcome, source historic volume field and explicit current-volume unknown; no fabricated page/query assignment or current Search Console metrics.
- **One SEO gate:** SEO audit and the ZIP template use the same editorial decision. The publication inventory now contains **43,217 candidate URLs**: 32,757 ZIP + 2,585 city + 7,781 provider-city + 14 profiles + 80 other. No sitemap is publicly published or indexing claimed.

## Source facts and actual status

- 41,730 national ZIP records examined.
- 32,788 local ZIPs pass the source-backed editorial quality rule; 143 direct-data ZIPs held for editorial review (57 due to matching substantive evidence signatures); 8,799 context-only ZIPs remain accessible for lookup but not automatically promoted to local search pages.
- Existing shopping/quality gate holds another 31 of the 32,788 editorial-quality ZIPs, giving 32,757 qualified candidate ZIP URLs.
- Node source tests 73/73 passing; four historical keyword routing tests passing; modified JSX/JS syntax parses. **No real production/browser build was run or verified** because owner explicitly deferred that to the end.

## Reproduce

From `find-internet-now/frontend`:

```sh
python3 scripts/build-integrated-content.py
python3 scripts/build-integrated-keywords.py
node scripts/build-seo-publication.mjs
node --experimental-strip-types --test tests/*.test.mjs
python3 -m unittest tests/test_keyword_content_plan.py
```

The supplied complete Brick10 ZIP is self-contained source; the patch ZIP requires the unmodified **Brick9 complete source archive**. The patch copies the same paths under `find-internet-now/`.

## Why this is not yet "finished SEO"

These decisions are **automatic evidence/routing suggestions**, not human review, a proof of material search uniqueness, a current approved offer feed, a current-volume/ranking study, or a live public sitemap. Genuine final steps before editorial publication are representative rendered page reading (not production build QA), source/brand claim checking, current GSC/query/page research, optional expansion of other verified modules, and editorial owner approval. Live retail/checkout can only be called complete when effective-dated carrier/partner source and order endpoint are validated.

Open `BRICK10_CONTENT_RESEARCH_KEYWORDS_REPORT.md` for examples and full dispositions.

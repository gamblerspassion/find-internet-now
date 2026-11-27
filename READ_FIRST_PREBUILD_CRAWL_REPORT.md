# Find Internet Now — final pre-build crawlability source checkpoint

## Scope
No production compilation, deployment, hosting migration, public publication approval, design redesign, pricing changes, or data removal. The previous full 654-pass archive plus the cumulative patch is the authoritative source baseline. This checkpoint supersedes the 680-pass cumulative patch.

## Changes
- Render the entire featured ZIP provider list and all approved market-specific commercial candidates into initial HTML. Existing responsive previews and Show More controls reveal the additional rows; no crawler-only content or prices.
- Render all existing national provider plan examples, recorded price history, state city directory entries, provider profile city links, provider-city ZIP links, provider-state city links and regional network rows, preserving visual collapse and real anchor destinations. Research-only ZIP cards and neighborhood research already render within native details. Curated offer summaries remain curated; no unsupported sales options are added.
- Default unrendered SPA shell explicitly noindex,nofollow. Shared SSR assembly replaces the default directive with the correct per-page metadata. Load .env before direct prerender publication gate.
- Shared current source review evaluator reconciles both sides of eligibility partition and rejects approvals for held routes. Original locked historical inventory preserved until regeneration at build. No automatic promotion or publication.
- Real initial-HTML audit (`npm run audit:html`; `-- --all` for all candidate routes; `-- --family=provider_city` for individual family) checks actual React HTML body provider/card/price identifiers and directory links, H1, canonical, structured data JSON syntax, staging noindex, invalid routes, raw/gzip HTML size. Embedded JSON and scripts do not count as provider results or links. Audit not executed successfully because esbuild and frontend dependencies are absent. Actual rendered output, hydration, and crawlability cannot be certified until dependencies are installed. Scope is staged local SSR, not real Google indexing.

## Source verification
- 685 frontend tests passed, 1 root backend test passed, 0 failed/skipped (686 total). Six added source/HTML-contract unit tests. These are not browser tests or full React SSR verification.
- National source verifier: 41,730 ZIP rows, 918 market shards, 381,900 speed observations, zero errors.
- Source parser audit: 325 files, no syntax errors; expected generated SSR template absent before build; scanner lists geojson type-only import and empty import entry for follow-up during dependency/build check.
- Canonical inventory: 55,781 candidate paths, unique, valid syntax and exact locked inventory hash. Original manifest 55,029 source-review eligible, 752 lookup-only. Regenerated current source-review dry run: 54,144 eligible, 1,637 held (555 weak provider-city evidence and 330 additional conservative geographic evidence holds, 13 cities and 317 neighborhoods). These are not deletions or new public approvals. Exact route list and reasons included in JSON verification files. The additional geographic discrepancies need evidence review, not artificial approval. Dry-run sitemap: 54,144 unique URLs, 9 child sitemaps, zero inventory errors. Actual approved public paths: zero. Staging-only remains deliberate.

## Required next-stage verification
1. Install compatible dependencies and generate a real lockfile, then compile. Registry connectivity remains unavailable here; no fabricated lockfile or clean-install claim.
2. Run the local SSR audit across candidate page families and all proposed public paths, inspect rendered names, current/illustrative prices, speeds, research, links, metadata, and gzip size. Audit initial HTML and hydrated browser states. More rows in HTML may increase size; measure before rollout.
3. Verify maps, provider layouts, keyboard/mobile, real external dependencies, and controlled order acknowledgements. No actual orders sent by this audit.
4. Resolve or retain holds based on local evidence, finalize owner-approved publication cohort, generate exact release sitemaps, validate deployed HTTP/canonical/indexability and submit to Search Console. Google determines indexing/ranking; no guarantee. Hosting and $0 operating cost implementation remain deferred.

## Apply
Extract the full 654-pass source archive, then overlay this cumulative patch at its root. Patch verification manifest lists the SHA-256 for each source entry. The verification folder contains actual command outputs. No need to apply 663/673/680 patches separately. The consolidated full source is a source archive, not a compiled deployment.

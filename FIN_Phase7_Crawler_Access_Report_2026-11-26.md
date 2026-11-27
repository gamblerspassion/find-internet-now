# FIN Phase 7 — Crawler accessibility and exact-cohort publication

Date: 2026-11-26. Incremental source update after Phase 6. No hosting, commercial data, page appearance, publication approval or provider pricing changes.

## Implemented
- Source-level `public/robots.txt` defaults to disallow all, matching the existing staging/noindex policy. This protects a bare SPA build from accidental crawling; robots is not an access-control or guaranteed deindexing mechanism.
- The generated public robots policy has one wildcard group, allowing public routes and assets for standard search and AI search crawlers, with exclusions for order/inquiry endpoints only. No user-agent-specific content or special AI page. This also permits other compliant crawlers, including training crawlers, under the requested broad-access policy. No live robots file was changed.
- Public national and static prerender builds now require the exact approved cohort's actual local React SSR audit before generating public sitemap files. `--release` requires explicit public mode and existing approval, selects only that cohort, checks the compiled browser template and verifies exact canonical, initial robots, substantive page structure, provider/price identifiers and real links. It does not modify approval. The static prerender route currently performs a second local render for the audit; build time tradeoff, no customer runtime overhead.
- Initial DOM contract excludes script/style, comments, templates and raw-text containers; parses actual anchor/ID attributes, handles escaped attributes, rejects missing/duplicate metadata and bot-specific restrictive metadata. Extended expected-content checks cover home state/provider/research links, provider directory links, research index, comparison index, and technology directory in addition to existing ZIP, city, state, neighborhood, provider-city/state and matchup checks.
- All expanded shopping lists continue to be part of the initial React markup as implemented in the prior prebuild patch. This is not a claim of successful actual SSR, which still requires dependencies.

## Verified in this environment
- Frontend Node regression: 715 passed, 0 failed, 0 skipped. Root backend: 1 passed. Total 716. Focused crawler tests rerun: 11 passed (subset, not added to total).
- Dry-run candidate inventory: 55,781; effective source review eligible 54,144; held 1,637 (885 additional holds versus historical source shortlist of 55,029); 9 child sitemaps with 54,144 unique URLs, zero errors. Reserved .invalid domain used; no production sitemap generated. Public approved paths: zero. Candidate inventory unchanged.
- National source verifier: 918 shards, 41,730 ZIP markets, 381,900 speed observations, zero errors.
- Explicit public approval gate refuses current staging configuration. `npm run audit:html` attempted and stopped before React render: esbuild not installed. No actual HTML output, deployed URL responses, Bing/Googlebot fetch or AI inclusion verified. Public mode remains disabled.

## Build and launch checks (no hosting changes now)
1. Install pinned compatible dependencies and generate a reliable lockfile; run `npm run audit:html` in frontend, then `npm run audit:html -- --all` as appropriate to review all source candidates. Fix any missing price, link, metadata, or HTML render failures. Source contract tests are not a replacement for this.
2. Approve only the actual qualified and reviewed cohort using the existing release policy; build public mode only with explicit approval. Both build paths enforce the actual local SSR audit of the exact cohort before sitemap emission.
3. Verify deployed HTML with JavaScript off and several crawler user-agents, including Googlebot, bingbot, Slurp, OAI-SearchBot, PerplexityBot and Claude-SearchBot. Check real HTTP status, canonical, meta/header robots, sitemap membership, provider results, local text, links, and CDN/WAF access. Simulated UA requests do not establish access by verified crawler IPs.
4. Submit exact public sitemap to Google Search Console and Bing Webmaster Tools after launch; verify representative URLs. Consider IndexNow for changed public URLs after ownership/key setup; no requests submitted now. Do not use robots directives to protect private customer data; keep addresses and order data out of public HTML and URLs.
5. Monitor crawl/indexing and errors after launch. Crawlability is not indexing, ranking, or AI citation guarantee. Hosting changes remain postponed.

## Official guidance checked
- Google JavaScript SEO: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics
- Google noindex and robots: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- Bing Webmaster guidelines and IndexNow: https://www.bing.com/webmasters/help/bing-webmaster-guidelines-30fba23a
- OpenAI crawler controls: https://developers.openai.com/api/docs/bots

Next: Phase 8 competitor performance benchmarking, then Phase 9 full functional verification and Phase 10 consolidation. Actual browser/build/live measurement remains outstanding.

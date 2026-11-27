# Find Internet Now — Phase 9 integrated verification

**Date:** November 26, 2026. **Base:** Phase 8 integrated working source (after Phase 4–7). **Disposition:** Source and offline QA passed; full compiled browser and live service verification are blocked. No production build, hosting changes, deployment, live order submission, or public indexing approval was performed.

## Fresh verification results

| Check | Result | Scope |
| --- | --- | --- |
| Frontend Node regression | 723 passed, 0 failed, 0 skipped | All 134 source/module test files selected by the existing npm test command; see full.log for exact individual tests. |
| Root backend regression | 1 passed, 0 failed | Real handler invoked against controlled mocked upstream responses. |
| National source data | 918 shards, 41,730 ZIP market and lookup records, 0 errors | verify-national-data.mjs; 32,931 direct ZIP market records, 8,799 context-only. |
| Geographic catalog | 86,707 records, 55,724 routes, 173,414 desktop/mobile frames, 0 issues | Real compressed production-intended catalog; largest raster tile fanout 25. Not live imagery. |
| Browser map modules | 14 desktop/mobile render cases, zero page errors | Actual geometry and renderer; simulated satellite and vector responses. |
| Map resilience | Four independent scenarios passed | Style failure, complete tile failure, partial tile failure, then recovery without clearing successful cached tiles. |
| Responsive imagery | 5 cases passed; one appropriate image request per case | Chromium, actual local artwork. |
| Canvas visual parity | Pixel-identical controlled old/new render | Not a visual audit of every live map or compiled React layout. |
| Source syntax | 337 JS/TS source/script/worker/function files, zero parse errors | One expected missing generated SSR template; static scanner also lists type-only geojson and an empty import-specifier artifact. No compiled dependency graph claimed. |
| Phase 4–8 archive parity | 2,626 source/runtime/test entries checked; 2,625 matched, one intentional QA-script change | Latest archive version wins; no unexpected source differences. |
| Sitemap dry run | 55,781 canonical candidates; 54,144 effective source-qualified; 1,637 held; 9 child sitemaps; zero errors | No indexing authorization. Manifest initially labels 55,029 source-review eligible; current evaluator holds another 885. |
| Public-build gate | Refused publication as expected | No approval; 0 publicly approved paths; robots.txt remains Disallow: /. |

The frontend suite includes source and pure-function checks for national route inventories, ZIP/city/neighborhood search and address lookup, provider ranking and territory policy, pricing evidence, provider journeys, order payload and consent, optional wireless/security checkboxes, local research, mobile presentation contracts, static shopping map and SIGNAL separation, and crawler rules. Tests are not all browser tests. Order and address endpoint cases invoke actual handlers with mocked network responses, not real customer submissions. No provider prices or terms were refreshed as part of this QA phase.

## Correction made during QA

The Phase 4 Chromium test originally simulated an external failure after successful map loads within the same page. Phase 6 introduced a legitimate shared vector cache, so this test failed because it did not actually force a network outage. The initial failure log is retained. The corrected script uses a fresh browser context, explicitly tests metadata failure, all vector tiles failing, one tile failing, and restoration of failed requests without discarding healthy cache entries. It checks that the outline image remains unchanged when no vector tiles are available. No production renderer, approved visual design, commercial data or order code was changed. The script uses synthetic network fixtures and is not a substitute for live map testing.

## Remaining release gates (not passed or waived)

- Reproducible install: frontend package lock is absent and frontend dependencies are not installed here. A new npm registry probe failed EAI_AGAIN (DNS). Generate/verify a genuine lockfile with accessible registry and compatible package versions; do not invent one.
- Actual React SSR HTML and compiled browser QA: the existing HTML smoke audit failed before rendering because esbuild is missing. Run it after dependency installation, then verify all eligible pages before authorizing public sitemaps. Verify desktop/mobile layouts, actual hydration, navigation and full checkout in the compiled staging site.
- Live imagery: Chromium timed out for both Esri and OpenFreeMap. Offline outlines and fixture recovery are verified, not live image quality or latency.
- Live address engine, Census geocoding and existing Google Sheet/email: no external transaction was made. Conduct controlled staging submission with explicit authorization and verify actual Sheet row/email delivery and correct receipt; mocked acknowledgement is not independent readback.
- Phase 8 competitive Lighthouse / PageSpeed comparison remains blocked. No numeric comparative speed advantage claimed.
- Editorial / publication approval remains false. Preserve 1,637 effective held destinations and release policy; do not flip approval flags to bypass the gate.

Phase 10 may consolidate a reproducible source handoff and documented test commands. It cannot mark a production release verified until the outstanding gates are satisfied. No deployment is authorized in this phase.

## Re-run commands

From `frontend/`: `npm test`; `node scripts/verify-national-data.mjs`; `node scripts/audit-static-map-phase4.mjs`; `node scripts/audit-crawl-inventory.mjs`; `node scripts/audit-source-imports.cjs`; `python scripts/test-static-map-browser-modules.py .`; `python scripts/audit-phase6-browser.py /path/to/FIN_Phase4_Static_Shopping_Map_Integration_2026-11-26.zip`; `npm run audit:html` (requires real dependencies). From source root: `node --test tests/*.test.mjs`. Browser checks require Python Playwright, Chromium, and Pillow. Evidence files are under `frontend/release-evidence/phase9/`. No commands in this package deploy or submit a real lead by default.

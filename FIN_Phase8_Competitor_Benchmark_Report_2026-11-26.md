# FIN Phase 8 — Competitor benchmarking checkpoint (2026-11-26)

Status: benchmark tooling implemented and tested; competitive content review complete for the sampled pages; live numerical benchmark **blocked**, not passed. No changes to runtime code, design, published content, provider inventory, maps, ordering, hosting, or indexing. This source overlay applies after Phase 7.

## Competitor sample

Public search-retrieved page content inspected on November 26. Results show these pages contain retrievable provider listings, but do not prove raw initial HTML, actual visual performance, or speed. No competitor pricing or coverage values were imported into FIN.

| Site | City sample | Observed features |
|---|---|---|
| BroadbandNow | https://broadbandnow.com/Idaho/Boise | Ranked providers, plans, pricing tables, local comparisons |
| Allconnect | https://www.allconnect.com/local/id/boise | Provider details, offers, coverage map, local data |
| HighSpeedInternet.com | https://www.highspeedinternet.com/id/boise | Provider listings, local editorial content, speed test comparison |
| InMyArea | https://www.inmyarea.com/internet/idaho/boise | Technology-based listings, provider tables, ZIP/city links |

ZIP comparators verified: https://www.allconnect.com/local/id/boise/zip-83704 and https://www.inmyarea.com/internet/83704/providers. No guessed ZIP URLs were added for BroadbandNow or HighSpeedInternet.com. The matrix also includes the four competitors' homepages. FIN routes verified against the locked inventory and location data: `/`, `/internet/id/boise-city`, `/zip/83704?lookup=1` (explicit lookup retained; ZIP is searchable but not a standalone locked publication candidate).

## Proposed measurement targets (not observed results)

Google good field thresholds: p75 LCP <=2500 ms, INP <=200 ms, CLS <=0.10. FIN stretch field targets: <=1800 ms, <=150 ms, <=0.05, respectively. Segment by device; no claims about rankings or traffic. Source: https://web.dev/articles/vitals ; PageSpeed measurement explanation: https://developers.google.com/speed/docs/insights/v5/about .

Lab: median score >=95, mobile LCP <=1800 ms, desktop LCP <=1200 ms; TBT <=150/100 ms; CLS <=0.05; total test-window transferred bytes <=1.5/2.0 MB; JS transfer <=250 KB. Relative target: FIN median LCP <=80% of fastest measured matching competitor. The ZIP cohort contains two competitors only. Targets are stretch budgets, not promises or a reason to remove approved designs or substantive content. Analyze budget failures before making changes. Lab TBT is not field INP; do not treat missing CrUX data as a pass. PSI total transfer includes third-party resources and maps if requested within the test window.

## Test tool

From `frontend/`, with Node 22 or newer and working internet:

```
node --test tests/phase8-benchmark.test.mjs
node scripts/phase8-benchmark.mjs --probe --out phase8-probe.json
node scripts/phase8-benchmark.mjs --runs 3 --out phase8-competitors.json
node scripts/phase8-benchmark.mjs --fin-base https://YOUR-PUBLICLY-REACHABLE-STAGING-HOST --runs 3 --out phase8-comparison.json
```

Replace the placeholder host with the actual public HTTPS staging origin only when approved. The last command sends only the public test URL to Google's PageSpeed API. Never supply private or credentialed URLs. No hosting changes or build are requested here. API key optional through environment variable `PSI_API_KEY` when required by Google's quota rules. No paid service dependency is added; check quota/billing terms before enabling a key. No deployment or form submission. Default 60 competitor-only calls; 78 calls with FIN, three replicates for each page/device. Records each attempt and incrementally writes JSON. Raw selected measurements, environment/configuration, timestamp, final URL, field URL/origin metrics and median comparison preserved; full Lighthouse reports are not persisted. Config/version mismatch, invalid redirects, missing core lab values, incomplete runs and errors are not counted as wins. A one- or two-run diagnostic cannot pass the full release benchmark. Field values are reported separately and need manual assessment against the stretch targets. Exit 2 = incomplete or no FIN / fewer than 3 runs; exit 3 = complete comparison fails budgets/relative LCP; exit 0 = lab target pass only (or a successful API probe). Optional `--probe` checks connectivity once, not performance acceptance.

## Actual execution evidence

- All four direct Chromium navigations to sampled competitor city pages blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`).
- Direct curl DNS failed for competitors and Google APIs. First real PSI call failed `EAI_AGAIN`. Web access to PSI response and third-party CrUX dashboards also failed. No competitor Lighthouse / field values obtained, no numerical ranking or speed superiority claimed.
- Eight focused fixture tests passed: exact page-family matrix, lab/field separation, origin fallback, invalid responses, missing runs, median/budget comparison, version mismatch, explicit ZIP lookup. Fixtures are synthetic and not competitor measurements.
- Fresh offline CPU check on 41,730 FIN ZIP records: 192 city searches; old 1131.31 ms, new 38.16 ms; index setup 22.70 ms. Local microbenchmark (~29.6x), not full page or competitive performance. See JSON. Fresh full frontend regression: 723/723 passed, zero failures/skips; this run started before the eighth focused test was added. All eight focused tests passed in the final separate run, including the new ZIP-lookup guard. Root backend regression 1/1 passed.
- No live FIN build, external imagery measurement, or user-facing timing in this phase. Full live competitive benchmark remains open for Phase 9 or staging acceptance once dependencies and network access are available.

## Files

- `frontend/scripts/phase8-benchmark.mjs`: standalone CLI, no new dependencies.
- `frontend/tests/phase8-benchmark.test.mjs`: focused tests.
- `frontend/release-evidence/phase8/`: actual failed-network records, local source measurements and focused test log.

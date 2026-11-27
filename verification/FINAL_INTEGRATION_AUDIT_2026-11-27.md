# Final integration — staging only (2026-11-27)

Base: `b4438417ffea28a5cad09fe5832b045cd5139f2a`, premium-research-master-batch-5. No publication approval, live order, production deployment, data edits, or credentials collection.

## Executed evidence
- National source graph: 102,796 route source candidates, 133,002 source-link records checked, zero unresolved link records, zero market errors. Scope is stored source links, not all rendered HTML links.
- Real data loaders: 929 of 929 stratified route samples passed, 1,262 optional missing-file paths encountered (optional research lookups, no sampled route failure); all 55,781 locked candidate URL patterns checked by the loader script. This is not 55,781 rendered pages.
- First cumulative test run: 801/801; final targeted suite 21/21 (includes an additional destination-resolution regression).
- Backend root test: 1/1; service-request handler tests use synthetic payloads and mocked webhooks. No live Sheet readback.
- Source scanner: 367 files, 0 parse errors, 0 undeclared dependencies, one generated SSR template missing pending compilation.
- Both required lockfiles and actual React/esbuild dependencies remain absent. The npm registry DNS check failed again. No fabricated lockfiles, screenshots, browser scores or release approval.

## Corrections
- Existing research CSV downloads are checked for safe local file existence rather than being counted as unsupported page routes. Actual rendered internal destinations are deduplicated and checked against their real route loaders. The stricter rendered audit is not yet executed.
- Checkout submits the selected program identifier (non-sensitive) and the existing backend records it in its existing message column when the identifier matches a known provider program. Deduplication distinguishes service families even when a plan is not selected. No SSN/PIN values or new Sheet columns. Carrier-approved credential collection remains unresolved.
- A local staging runner builds the real SPA, compiles the real SSR function, uses the local data source and serves loopback-only SSR. Requests to service endpoints are blocked. The browser audit uses synthetic values and intercepts the order POST to exercise error recovery and confirmation without contacting production.

## Run in a network-enabled, trusted Node 22/npm 10 environment
1. Resolve both dependency graphs against the official package registry. Review the generated package-lock files and any peer conflicts and transitive security findings; do not bypass conflicts or fabricate lockfiles. Install with `npm ci` in root and frontend. A lock generated on a runner is a candidate until independently reviewed.
2. Install Python Playwright and Chromium (`python3 -m playwright install --with-deps chromium`).
3. From `frontend/`, run `node scripts/local-staging-audit.mjs /path/to/audit-output` and `node scripts/audit-rendered-html.mjs` (use `--all` for the full candidate set). Local staging compilation intentionally allows the full local data copy. The production build has separate CDN-size and release-approval safeguards.
4. Inspect the resulting actual screenshots, browser interaction results and HTML audit. Correct any failures and rerun. Only after separately verified real staging delivery, accessibility, performance, editorial and publication reviews can approval be considered.

Current public-approved URL count remains zero. No source test is represented as actual browser verification.

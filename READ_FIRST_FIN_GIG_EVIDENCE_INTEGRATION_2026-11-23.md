# Find Internet Now — Verified commercial gigabit evidence integration
## November 23, 2026

**Source baseline:** FIN_UNIFIED_MASTER_AUDITED_QUALITY_PASS_2026-11-22.tar.zst  
**Verified source SHA-256:** b0e31a67a6008d8c0c2494f9a53555e6741708009cb58ab7b4a4ae4ece62f3b7

## Changes applied to the actual audited website source

- Integrated the separately tested Verizon Fios patch: **1,609** existing Verizon Fios candidates with FCC ID **131425** network evidence.
- Integrated **808** previously missing non-Verizon FCC 1 Gbps network evidence matches: Kinetic 295, T-Mobile Fiber 290, Frontier 72, AT&T Fiber 68, Brightspeed 38, Xfinity 33, Optimum 12.
- Kept **171** T-Mobile Fiber ZIP candidates without a strict FCC 1 Gbps match untouched; the source-only review CSV remains outside `/public`.
- Updated **354 of 913** commercial-candidate shards (includes overlap between Verizon and the 808 new records).
- Preserved all **116,678** original candidates, their order, status, source basis, technology, provider IDs, external links, and address qualification flags. Only `fcc_wired_1g_evidence` objects were added.
- Did **not** expand Spectrum or Xfinity sales territory from national FCC research. Did **not** promote a research match to a commercial ordering authorization.
- Added `scripts/merge_verified_fcc_evidence.py` as an idempotent evidence-enrichment step when commercial shards are regenerated; run it **after** rebuilding the commercial-candidates JSON files. Running twice adds no duplicate evidence.
- Added `frontend/tests/commercial-gig-evidence-2026-11-23.test.mjs` to assert protected-field equivalence against the November 22 master and all evidence exception counts.

## Verification

- All source records reconciled: **116,678**.
- Protected candidate-field snapshot: **EXACT MATCH** to November 22 audited master after removing new evidence fields.
- Full Node source regression: **382 passed / 382 tests** (375 original + 7 integration tests), log in `release-evidence`.
- Post-merge script rerun: **0 additional changes** (idempotent).
- Attempted `npm run build:spa`: **NOT VERIFIED**, missing the installed `@craco/craco` dependency in this runtime (`craco: not found`). It is not a successful production build.
- Real browser screenshots, production deployment, and an end-to-end live order/Sheet/email round trip were not run.

## Applying the small integration patch

Overlay the patch ZIP on the **matching audited November 22 source**, keeping its folder layout. The patch contains the 354 changed JSON shards, the idempotent update script, the two source/review CSVs, new tests, this README, and regression evidence. The full-source archive already includes those changes.

From the `find-internet-now` project root:

```sh
python3 scripts/merge_verified_fcc_evidence.py
cd frontend
node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs
```

This is source-level reconciliation, not proof that any particular street address has a currently authorized offer.

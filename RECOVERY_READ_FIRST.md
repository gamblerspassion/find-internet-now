# Find Internet Now — Recovered Unified Master Source

**Date:** November 22, 2026  
**Source:** November 19 national V9 full website + original source patches, V14 map patch, reconstructed Phase 3/4 presentation, and reconciled Phase 5/6 comparison enhancements.

## Why this recovered master exists

The previously mentioned `FIN_UNIFIED_MASTER_PHASE4_PROVIDER_PAGES_2026-11-22.tar.zst` and `FIN_UNIFIED_MASTER_PHASE4_BRANDED_FULL_CONTENT_2026-11-22.tar.zst` archives were referenced in chat but were **not found** in either connected Drive account, the conversation's file inventory, or the current working storage. Their Phase 4 QA reports/screenshots do survive.

This new archive **reconstructs the intended unified source**. It is **not byte-for-byte identical** to the missing original Phase 4 source. Source-specific functionality and the selected design standards were reintroduced using saved patches, source specs, and full-page visual references.

## Integrated source components

- National source content improvements, Passes 1–8 (verified route inventory 42,184 pages)
- Phase 1 city/state geographic outlines, exact-source patch files restored
- Phase 2 350-name sales-first provider directory and customer-address ZIP heading, exact-source patch files restored
- V14 ZIP satellite-map assets and dark/mint styling, identical single renderer for all 41,730 ZIP records
- 33,096 original V14 map ZIPs, 8,634 supplementary camera-only postal contexts (no invented ZIP polygons)
- Reconstructed Phase 3 premium state/city presentation based on actual React pages
- Reconstructed Phase 4 provider-branded hero/map/plan presentation based on actual React pages and prior QA/specs
- Phase 5 premium branded head-to-head comparison template + Phase 6 branded comparison directory, with original source-backed comparison SEO metadata preserved
- Existing pricing catalog, ordering/checkout logic, logo.dev, internet+wireless+security selection, FCC/local evidence and provider results preserved

## What remains unverified

- This reconstruction's appearance against the **original missing Phase 4 React archive** (file is missing).
- Real browser rendering of the entire integrated React project, real Esri/MapLibre network requests and map framing.
- Production React build and live order submission. These are not claimed as completed.

## Validation

Run within `frontend/`:

```bash
node --experimental-strip-types --test --test-concurrency=5 tests/*.test.mjs
```

**November 22, 2026: 365/365 passing tests.** New tests verify V14 map coverage of every postal ZIP, city/state and provider local page layout components, provider logos and distinct theme colors, complete comparison page components, and SEO page counts.

The existing approved ZIP shopping split remains **providers left, map right**.

## Single-source policy

This recovered archive is the only new complete source file for continued development. Older patches and Phase 4 screenshots are retained separately for traceability; do not treat them as separate development branches.

# FIND INTERNET NOW — COMPLETE NATIONAL WEBSITE — SHOPPING UX UPDATE — NOVEMBER 17, 2026

**Current source of truth. This is the full website and all national data, not a lightweight or sample build.**

Parent full national source: `FIN_FULL_NATIONAL_INTEGRATED_SEO_SOURCE_2026-11-17`. All 918 national market shards, 918 shopping-guidance shards and 918 editorial shards are retained. Every one of the 41,730 ZIP markets remains searchable. The source-approved SEO route manifest remains at **42,162**; not a production sitemap or Google-indexed count.

## User-facing changes

- **Mobile ZIP shopping:** three provider cards initially, with an expandable complete list. Six providers initially on wider screens. No provider or coverage record removed.
- **Primary actions:** clearly labeled `Check availability`, `See plans & availability` or the already tracked Starlink handoff. Provider-specific accessible labels are preserved. The action still opens the existing service-request flow; it is not falsely represented as a confirmed installation or instant order.
- **Mobile cards:** one full-width primary action, with visually secondary labeled `Map` and `Compare` controls; same existing selection, comparison, events and requests.
- **ZIP map:** compact 210px mobile preview, Expand map to show larger view; fixed-position nested desktop scrollbar removed and replaced by document scrolling with a sticky map column. No change to underlying SIGNAL map engine/data.
- **Local evidence:** source-derived ZIP fact shown in the shopping hero (for DIRECT source-backed ZIPs), with a link to full research, methodology and citations. No generated/unqualified claims.
- **Home:** shorter mobile map preview, full-map link, four top provider cards before directory link, location browsing earlier, mobile technology accordion instead of 760px horizontal table, full states and learning modules expandable, original research/FAQ retained. Desktop remains a full-featured layout.
- **Footer:** state directory collapsed on mobile, all 56 jurisdiction links kept.

## What did NOT change

Provider selection/rank, commercial territory limitations, available inventory, FCC evidence, map/tiles/R2 national data, prices, referral payout handling, and the 3-step request/Google Sheet integration. All original national source data is present.

## Verified

- **195 of 195 national automated tests passed, zero failed**, using `node --experimental-strip-types --test --test-concurrency=1 tests/*.test.mjs`.
- TypeScript transpile parser reports no syntax errors in the changed JSX modules.
- Raw, shopping and editorial national shards: **918 / 918 / 918**.
- Existing `seo/release-manifest.json`: **41,730 searchable ZIPs, 42,162 source-approved SEO routes**, unchanged.
- Detailed file-level SHA-256 checksums: `FIN_FULL_NATIONAL_SHOPPING_UX_MANIFEST_2026-11-17.json`.
- Full TAP test log: `FIN_UX_FULL_NATIONAL_TESTS_195_PASS.log`.

## Browser QA not certified

A production React build and real screenshots at **390×844 mobile** and **1440×900 desktop** are still needed. The project lacks its original npm lockfile and this runtime cannot reach the npm registry; no compiled interactive build or screenshots can honestly be certified from source tests. Before deployment check home, 45240 ZIP and 10001 ZIP at both sizes; mobile card wrapping, three-card limit, map resize, state accordion, form path, logo CDN, and desktop sticky-map behavior. Production publication remains gated by the existing release pipeline. Nothing is deployed.

## Reassemble the complete archive

Download every `FindInternetNow_FULL_NATIONAL_SHOPPING_UX_2026-11-17.tar.zst.partNN` from the associated Drive folder. Concatenate in numeric order into `.tar.zst`, verify against `FIN_FULL_NATIONAL_SHOPPING_UX_SHA256.txt`, then `tar --zstd -xf` the combined archive. All parts are required; this is not an overlay-only patch.

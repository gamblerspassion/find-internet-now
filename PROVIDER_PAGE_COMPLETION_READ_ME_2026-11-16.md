# Find Internet Now — Provider Profile Completion (November 16, 2026)

## Scope
Completed task #1 of the SEO finishing list: the 14 consumer-facing provider profile pages at `/providers/{brand}`.
This update overlays the existing **FIN_INTERNET4ALL_INTEGRATED_FULL_SOURCE_2026-11-16** source. All national ZIP/city/market data, maps, checkout endpoints and Apps Script integration stay unchanged.

## Completed
- A provider-specific introduction and SEO title/description on all 14 pages.
- Visible plan-price cards, speed tier and dated source/terms, where October 2026 advertised snapshots exist.
- A plan card opens the existing three-step Internet4All-to-Google-Sheet order request, with the provider and chosen plan preselected.
- ZIP/state edits preserve a deliberately chosen historical plan preference, while normal ZIP-specific catalog selections are still reset.
- On brands without a valid archived price catalog, no invented prices appear: the customer can request options immediately.
- Unique, per-brand buying guidance and FAQs; FAQ structured data for each profile.
- Consumer-brand-to-consumer-brand comparison links from actual overlapping reported ZIP footprint, not arbitrary FCC reporter IDs.
- Hero conversion button, repeated inquiry CTAs, local market/state/city directory, and existing Starlink direct checkout link retained.
- No changes to Apps Script, Google Sheets, backend handlers, or provider data ingest.

## Coverage
Fourteen consumer profile IDs: `att`, `spectrum`, `xfinity`, `verizon`, `frontier`, `brightspeed`, `optimum`, `kinetic`, `metronet`, `tmobile`, `starlink`, `hughesnet`, `viasat`, `altafiber`.
Nine profiles contain one or more archived priced plan examples. The remaining five have research + request/compare pathways.

## Validation
- `node --experimental-strip-types --test --test-concurrency=4 tests/*.test.mjs`: **111 passed / 0 failed**.
- TypeScript transpile syntax check: updated JSX page and checkout components parse.
- All 14 content records, all historical catalog plan IDs, zero-price fallbacks, form handoff and comparison plumbing covered by a new three-test suite.
- Browser end-to-end verification and production CRA build: **not completed** (npm dependencies are not installed in this workspace).
- No live sheet row posted; no Netlify/Cloudflare deploy performed.

## Apply patch
From the source directory containing `find-internet-now/`:

```
unzip -o FIN_PROVIDER_PAGES_COMPLETE_2026-11-16_PATCH.zip
```

The archive uses identical paths, so it overlays the exact integrated source release. The full-source package contains the same code already applied; do not apply the patch to the full-source package.

## Live follow-up
1. Install frontend dependencies from the pinned `frontend/package.json` on a build host, run the React build and prerender.
2. Deploy the current integrated project with its existing Netlify functions and R2 data API.
3. Test `/providers/frontier`, `/providers/att`, `/providers/verizon`, `/providers/starlink`, and one provider with no price program on mobile and desktop.
4. Send one clearly identifiable test request through the existing Internet4All Sheet endpoint and verify the original Sheet receives the `FindInternetNow` source and selected plan.

**Archived prices:** Plan values come from the existing owner-supplied October 2026 snapshots and are explicitly labeled dated advertisements, not invented current offers. These pages are only indexable after the site's separate production SEO approval is enabled.

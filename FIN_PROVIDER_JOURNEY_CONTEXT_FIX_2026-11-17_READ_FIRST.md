# Find Internet Now — provider journey continuity fixes
Release: November 17, 2026
Base: FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17 full source + FIN_Map_Conversion_and_Partner_Ranking_PATCH_2026-11-17 + FIN_ZIP_MOBILE_CONVERSION_AND_ORDER_ATTRIBUTION_2026-11-17_PATCH.zip

## Fixed

- Local comparison table no longer changes only the ZIP query. Its button invokes the SAME provider-specific check/Starlink handoff used by the ZIP provider card. For requests it force-selects the clicked provider first, so a previous selection cannot leak into the form.
- Provider-city, provider-state and provider profile searches preserve the requested provider in destination ZIP routes. City ZIP-comparison links also preserve provider context. Moving/lower bill/disconnected search intent survives the handoff.
- `SelectionProvider` reconciles a changed ZIP or `provider` query even when React Router keeps the ZIP component mounted. An explicit requested provider is preselected rather than silently replaced with the default provider.
- If an explicitly requested provider isn't in the destination ZIP's displayed network rows (or the ZIP record itself is unavailable), the page keeps an immediately visible branded address-request action. If the provider would be below the first six rows, a direct action is also shown above the list.
- Spectrum marketing remains limited to the owner's Cincinnati/Dayton Ohio ZIP allowlist; there is no Spectrum brand handoff outside that area.
- Provider-state page's bottom "Check my address" CTA opens the existing branded request dialog, rather than navigating to generic `/find`.
- Existing sticky ZIP section bar now optionally shows the shared provider-specific action once a provider has been deliberately selected. Its mobile width is bounded; navigation links retain a separately scrollable area.
- No map features, FCC data, pricing, partner ranking, new form, Apps Script, or Sheet modifications.

## Source verification
- 157 Node regression tests passed, zero failures (`node --experimental-strip-types --test tests/*.test.mjs`).
- Test contract includes 7 additional provider-journey tests.
- National-data audit reported 0 errors, 32,931 direct ZIP and 8,799 context-only ZIP records.
- JSX syntax checked for all modified React files using TypeScript transpilation.

## Not yet confirmed
- Full production React/Webpack build (dependencies are not installed in this runtime).
- Live browser/mobile click-through or actual Google Sheet write.

## How to apply
The patch is rooted under `find-internet-now/`. Extract OVER the complete November 17 national source, AFTER the previous map/ranking and ZIP-mobile-conversion patches. The LIGHT_SOURCE ZIP is for reviewing/running front-end source without the bulky national maps/data. It is not a complete national-data deployment archive.

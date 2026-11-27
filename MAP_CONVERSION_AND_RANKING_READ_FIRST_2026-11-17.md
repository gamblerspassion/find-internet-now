# Find Internet Now — Map Conversion and Provider Ranking Repair

Date: 2026-11-17
Source base: FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17 (full source)

## Customer experience changes

- ZIP map selected-provider card now offers the exact same request or tracked Starlink handoff as the provider row.
- A compact action appears when someone chooses a provider coverage feature on a small-screen map; mobile provider rows remain the primary, visible shopping path.
- Archived price catalogs still display plan options but cannot elevate a provider above the owner's ranked partner candidates. Sorting is sellable current offer > ranked partner ZIP candidate > other reported network.
- Partner ranking/order and Spectrum Cincinnati/Dayton geographic restrictions are unchanged.
- Analytics now emits `map_provider_selected` plus `request_opened`/`provider_checkout_handoff`, carrying ZIP/state/provider ID and no customer PII. First-party analytics transport must still be configured to persist/report events.
- Customer-facing wording changes avoid internal 'partner' and 'archived database' labels in the ZIP provider rows.

## Validation

- 144 Node source-level regression tests passed, zero failures.
- Added four explicit ranking/map/analytics tests.
- React/TS JSX syntax validated by the existing transpilation test.
- No production/browser build, live site, or external order submission was tested.

## Applying the patch

The patch ZIP is rooted at `find-internet-now/`. Extract on top of the complete November 17 source, preserving the same folder structure and replacing matching files. The LIGHT review-source ZIP contains all source code needed to inspect this update but deliberately excludes large national data files; it is not a substitute for the full national dataset.

No existing sheet, Apps Script, FCC dataset or provider rank configuration was modified.

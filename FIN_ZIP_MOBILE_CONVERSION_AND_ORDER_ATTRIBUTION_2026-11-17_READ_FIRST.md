# Find Internet Now — ZIP conversion and request attribution update
Release: 2026-11-17
Base: FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17 + FIN_Map_Conversion_and_Partner_Ranking_PATCH_2026-11-17

## What was changed

1. Mobile ZIP provider cards show partner markers and buttons such as See AT&T plans / Check Frontier / Continue with Starlink. Main action is visible and appropriately sized for touch.
2. Sparse ZIPs surface additional partner choices inside the primary provider list ahead of secondary networks. A ZIP with no reported networks still offers partner paths and/or an address help request. Strong-result ZIPs keep the expanded network list and secondary alternatives in their existing disclosure.
3. Partner candidates carry provider/program identity and applicable plan family to the original three-step order-request dialog. AT&T Internet Air does not accidentally inherit AT&T Fiber tiers. Existing Starlink tracked link is preserved.
4. Existing moving, lower-bill, and disconnected query intents preselect the correct service-request reason; the address draft/location stays in the original form.
5. Map/card/ZIP-candidate actions are attributed to accepted request submissions. The event includes safe ZIP/provider/device/source fields and no contact details. The same source, device and map-assisted status are written to the `message` field in the existing Internet4All Google Sheet lead payload. NO Apps Script change.
6. Approved provider rank order and Spectrum Cincinnati/Dayton restriction remain unchanged. No FCC market data or SEO inventory is modified.

## Validation

- 150 node --experimental-strip-types --test tests/*.test.mjs pass / zero failures.
- National source-data audit: 0 errors, 32,931 direct ZIP + 8,799 contextual ZIP records.
- React/TS syntax tested by the repository's code-syntax test.
- Existing sheet's Apps Script is untouched. A real external Sheet write, browser rendering, live order delivery, and deployed analytics events are not yet verified.
- Google Tag Manager/dataLayer events will persist only when an analytics collector is configured; the Sheet's message field independently preserves the conversion path for accepted requests.
- Starlink external checkout handoffs are clicks, not confirmed carrier orders.

## How to apply

The PATCH ZIP is rooted at `find-internet-now/`. Extract over the COMPLETE national website source after applying the November 17 map/ranking patch. Replace matching files.

The LIGHT REVIEW ZIP is for inspecting and testing website code and excludes bulky national datasets. It is NOT a complete standalone national deployment. The base national source is in New Site/BUILD_OUTPUTS/FIN_COVERAGE_UNIQUENESS_SPECTRUM_FINAL_2026-11-17.

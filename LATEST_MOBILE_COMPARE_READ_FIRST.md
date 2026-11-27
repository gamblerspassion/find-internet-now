# Find Internet Now — Mobile comparison and journey continuity patch

Date: November 17, 2026
Base: FindInternetNow_PROVIDER_JOURNEY_Latest_Source_Light_2026-11-17.zip (the immediately preceding provider-journey source ZIP)

## Fixed
1. After choosing a second provider on a ZIP card, a compact two-column comparison appears beside the cards at mobile sizes with an action for each provider. The desktop map comparison remains unchanged.
2. Choosing among multiple address matches preserves typed or structured street-address details for the selected ZIP in memory; it never puts street details in the URL, analytics, or persistent browser storage.
3. The moving, lower-bill, and disconnected context was already handled in the main request form; it is also retained in the fallback ZIP and search-help request forms.
4. Comparison starts already appeared on the analytics allowlist. This update now preserves the compared pair through an accepted request, includes it in the existing Internet4All Sheet message, and clears attribution afterward. No Apps Script or new Sheet changes.

## Validation
- 161 existing/new Node regression tests passed, zero failed.
- National source-data audit passed with zero errors.
- All six changed JSX files passed TypeScript JSX syntax transpilation.
- Isolated 375px Chromium component preview passed visibility and overflow checks. **Not a full production application browser test.**

## Applying
Unzip FIN_MOBILE_COMPARE_ADDRESS_INTENT_ATTRIBUTION_2026-11-17_PATCH.zip into the directory containing `find-internet-now/`, overwriting matching files. The patch contains only 10 changed/added source files. The light source ZIP already includes all ten changes, but excludes the large national data files just like the previous light release. To retain the complete national data, apply the patch to your complete national source checkout.

## Boundaries
This was not deployed. No customer lead was submitted. Request-received tracking measures accepted lead requests, not installed internet orders. A live build/browser/Sheet write-readback remains to be verified.

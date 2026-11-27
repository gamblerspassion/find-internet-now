# Find Internet Now — Complete national source, address search and shopping evidence | November 16, 2026

**Release:** `FIN_COMPLETE_NATIONAL_SHOPPING_ADDRESS_SEARCH_2026-11-16.zip` in New Site/BUILD_OUTPUTS. This is the COMPLETE DEVELOPMENT SOURCE (not a patch). All earlier national V11 Research60/legacy source evidence and provider-state/SEO work are preserved. No production deployment or public SEO publication is approved.

## Improvements built and tested in this release

1. **Functional geographic street-address submission.** The prior UI accepted typing an address but did not actually call a geocoder. A new server-only Netlify `/api/location-resolve` proxy calls the documented U.S. Census Public Address Ranges geocoder **only on submit**. The client navigates to a published national ZIP-area market. It does not promise home service or a provider checkout.
2. **A ZIP fallback.** If Census fails but the user entered a known ZIP, show the ZIP shopping page as *geographic market research*. If Census returns a ZIP outside our 41,730 lookup entries, choose the nearest mapped research-market centroid (when source coordinates exist) and label it a nearest-area approximation. If no geographic evidence exists, request ZIP or city rather than making up a provider.
3. **No full address in URLs.** The proxy responds with ZIP/approximate coordinates, not street details. After an address has been resolved, a confidently parsed comma-separated address is kept only in transient JS memory for 15 minutes to prefill the service-request form. It is cleared on a confirmed submission; no localStorage/sessionStorage, query parameter or analytics street payload.
4. **Map, site-copy and privacy integration.** The map explorer can focus the resolved ZIP; ZIP shopping displays a clear not-address-qualified message. The methodology/privacy/how-it-works/FAQ language now distinguishes geographic evidence, historical plan examples, and real carrier-order eligibility.
5. **Full historical-plan details for research.** The shared provider price component now shows the *recorded date, promotional qualifiers, market restriction, and all available archived plan tiers* on demand. Those prices remain identified as historic, not authorized live address quotes.

## Full national integrity retained

- **41,730** national ZIP lookup records; **32,931** direct FCC network ZIPs; **8,799** context-only ZIPs; **32,851** ZIPs with V11 speeds; **56** jurisdictions and **997** original V11 compressed files.
- **43,052** proposed SEO route candidates (not published URLs): `{"static":80,"zip":32488,"city":2495,"provider_city":7707,"provider":14,"provider_state":268}`.
- **80,736** national route records passed the source shape/uniqueness audit. (This total includes lookup-only routes, not only index candidates.)
- **103/103 Node tests passed**; 56-jurisdiction V11 source integrity passed; national commerce/route audit passed; historic source bridge remains passing.
- Original private R13/R20/R23/R24, Research60, FCC and historical keyword sources remain separated from customer-facing public assets.

## Hard limitations—not claimed as completed

- **Production build unavailable in this execution environment**: `npm run build:spa` returned `craco: not found` because frontend dependencies are absent; npm registry DNS was unreachable (`EAI_AGAIN`). There is no honest browser-rendered acceptance or mobile screenshot in this release.
- **External-service acceptance not run**: Census LIVE response, Netlify deployment of the new function, Resend email delivery, R2 tile Range/CORS and actual authorized provider checkout must be verified in the connected deployment environment.
- **Current address-quoted carrier retail pricing and most carrier checkout routes are unverified**. Historical prices remain marked examples. Sending an online service request is not an installed/placed carrier order.
- **SEO index/canonical/sitemap publication remains held** until rendered-page QA and final host approval.

## Reproduction

`cd frontend && node --experimental-strip-types --test tests/*.test.mjs` (103 passing)

`cd frontend && python3 scripts/verify-v11-national-source.py`

`cd frontend && node scripts/audit-national-shopping-readiness.mjs`

`cd frontend && node scripts/audit-all-routes.mjs`

Only files explicitly under `frontend/public/` are web-public. Never deploy `frontend/data/source-archives/` or private research datasets to a public URL.

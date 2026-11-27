# Find Internet Now — Optional Mobile & Security Order Interests
**Integrated into complete November 17, 2026 national source on November 19, 2026.**

## Decision
Preserve all 41,730 searchable ZIPs, existing 13 home-internet programs, pricing, comparison maps, requests, and the original Internet4All Google Sheet destination. Customer chooses internet first. Add only two *unchecked* companion-service options on the existing **third and final order form step**, not a pop-up or an extra step.

| Service | Customer choices | Submitted as |
|---|---|---|
| Mobile phone plans | AT&T Wireless, Verizon Wireless, help me compare; 1/2/3/4+ lines or unsure | Explicit interest appended to existing lead `message` |
| Home security | ADT, Guardian Protection, help me compare; cameras/monitoring/both | Explicit interest appended to existing lead `message` |

AT&T Internet Air and Verizon 5G Home remain home-internet programs and are never confused with mobile phone plans. The national program catalogue still includes T-Mobile Fiber, Frontier, Kinetic, AT&T Fiber, Brightspeed, Verizon Fios, Spectrum, Optimum, Xfinity, T-Mobile Home Internet (featured paused), AT&T Internet Air, Starlink and Verizon 5G Home.

## Changes made to current website source
- `frontend/src/components/checkout/OptionalServiceInterests.jsx` — **new** optional inline controls with conditional provider/interest/line selections, unchecked on every new order.
- `frontend/src/components/checkout/OnlineRequestDialog.jsx` — **modified** original form (all entry routes using it get the optional step-three section); sends `additionalServices` in the existing order-request payload; shows interests on success.
- `netlify/functions/internet4all-sheet.mjs` — **modified** `makeLead` to strictly whitelist selected values and append interest context to the existing Google Sheet `message` field. No Apps Script change and no duplicate lead submission.
- `frontend/tests/optional-service-order-flow.test.mjs` — **new** tests for no-interests default, opt-in handling, injection resistance, source preservation, and unchanged Google Sheets endpoint.

## Fulfillment routing and customer experience
- Primary internet order intake is never blocked by an optional service.
- If mobile is opted in, the back-office lead message contains the preferred carrier and line count. If security is opted in, it contains the preferred company and main interest. Staff can contact about the selected extras while processing the internet order.
- Neither option quotes a wireless/security price, claims geographic serviceability, captures sensitive security details, or silently orders extra products.
- Both choices are opt-in and share the already-submitted contact details and existing lead reference. Customer consent explicitly covers internet **and any optional services selected**.
- No popup, no new API endpoints, no secret keys, no website navigation changes, and no change to the national geography/radar work.

## Regression checks (source-only)
`node --test frontend/tests/order-request.test.mjs frontend/tests/optional-service-order-flow.test.mjs frontend/tests/deep-journey-fixes.test.mjs frontend/tests/zip-conversion-clarity.test.mjs frontend/tests/air-starlink-featured-focus.test.mjs frontend/tests/wireless-partner-value-merchandising.test.mjs`

30/30 focused tests pass. JSX parser checks of both checkout files pass. No deployed live server / end-to-end Google Sheet delivery has been performed; site hosting and approved carrier order APIs remain separate deployment tasks. Apply the small patch to the November 17 complete source before building and deploying; the fully patched national source archive is also provided.

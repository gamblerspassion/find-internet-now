# Find Internet Now — Pricing and customer-conversion repair

**Base release:** `FIN_COMPARISON_SEO_COMPLETE_2026-11-16_FULL_SOURCE.zip`

This fixes the commercial-flow problems found after provider pages, local shopping pages and comparison pages had been marked source-complete.

## What changed

1. Recovered the actual public 2026 Internet4All retail catalog as `frontend/src/data/commercial/internet4allRetailPlans.mjs` (29 provider catalogs, 120 original retail plan records). This file contains plan/price marketing data, **not internal compensation**.
2. `frontend/src/content/providerPlans.mjs` now prioritizes known partner-program prices, then fills missing provider tiers from the original Internet4All public retail catalog. All 14 main consumer provider profiles have displayed plan choices. `mergeRequestPlans()` adds fallback plan choices when ZIP-specific feeds have missing plan tiers, but preserves the ZIP feed's choices first.
3. Updated the three-step request form so it can use the original retail plans for a selected consumer provider, and keeps the submitted provider/plan/offer details. The form continues using the **existing** `/api/order-request` endpoint and Google Sheet/Apps Script destination. No changes to Apps Script, compensation, or Netlify function submission handlers.
4. Fixed ZIP provider-card selection to bridge a recognized consumer brand to its retail plan list. ZIPs with missing market data now still show a lead-request action instead of dead-ending.
5. Added a customer-facing request action when address/ZIP/city autocomplete finds no matches. Selected street/ZIP drafts are kept in memory for the form where possible.
6. Replaced conspicuous internal research, catalog, and verification messages in the primary shopping flows with direct, helpful customer language, including provider, location, ZIP, comparison and order-request surfaces.
7. Corrected provider FAQs that falsely claimed prices were missing for HughesNet, Viasat and altafiber. Removed duplicate legacy price-history components from provider-state and provider-city pages in favor of consistent shared pricing cards.

## Price provenance and customer treatment

- The sales price snapshots are from the existing partner program catalog and original Internet4All public price research (October 2026). This release **does not** claim these rates are live carrier quotes, guaranteed at an address or final checkout prices.
- Customer pages can show example starting prices naturally, with a short visible note that offers and promotions vary by address. Do **not** expose internal commission/payout details, source-status codes, or data-engine mechanics to customers.
- Users can select a preferred plan or request help if its exact terms do not fit their address. The lead-request process is not a carrier order confirmation.

## Verification

- Full Node regression suite: **133 pass, 0 fail**.
- ZIP/location/plan-selection regression tests added.
- Nationwide data validation: 41,730 ZIP markets, **0 errors**.
- All 14 consumer provider pages have priced plans; **65 distinct provider-page plan selections** after de-duplication.
- All 27 approved comparison pairs have price examples on **both** providers (previously one pair lacked both-sided pricing).
- Source syntax/JSX validated by regression suite.
- Patch ZIP and complete source ZIP: integrity checked, changed entries compared byte-for-byte by CRC.

## Not completed / do not claim

This source update has **not** been deployed live, and a real Google Sheet submission/readback or full browser-based production build has **not** been performed in this environment. No live provider-price API was contacted to revalidate archived prices. Nothing in the user's original Internet4All Script was changed.

## Applying this update

Use the **complete full-source ZIP** as the most recent national source, or apply the small `FIN_PRICING_CONVERSION_REPAIR_2026-11-16_PATCH.zip` on top of `FIN_COMPARISON_SEO_COMPLETE_2026-11-16_FULL_SOURCE.zip` (both archive roots use `find-internet-now/`). The complete archive is stored in Drive as ordered `.part00`–`.part10` pieces; reassemble before extracting. See the release manifest for SHA256.

> **Current V3 update (2026-11-15):** Ohio and Kentucky V11 speed sidecars are integrated. The site now contains **2,008** speed-enriched ZIP markets across the release, versus **189** in V2. The remainder of the national V11 archive is not locally merged; see `SPEED_DATA_INTEGRATION.md` for the approved merge script, on-demand R2 adapter and QA. Historical V1/V2 counts below are retained only to explain the older stage.

# Find Internet Now — New Site V1.2 Integration Snapshot

This folder combines the **user-uploaded Emergent frontend** with the existing national Content Intelligence V1.2 market release. It is a *staging source package*, not a deployed website.

## What is now connected in the source code

- All 918 national `/frontend/public/data/markets/{ZIP3}.json` files (41,730 ZIP market records) were copied **without rewriting the original evidence JSON**.
- `lookup/locations.json` contains all 41,730 ZIPs for lookup. Its location labels derive from the reconciled ZIP registry; it intentionally does **not** fabricate ZIP centroids.
- `providers/registry.json` contains 2,773 source-reported operator identities; it does not imply the site can sell them.
- The frontend adapters now normalize the **real** V1.2 fields: `reporter`, `operator_key`, `reported_footprint_pct`, `reported_location_count`, `reported_max_*`, `headline_candidate`, `consumer_explanation`, category-specific measurements, and `fiber_leading_pct`.
- V1.2 currently contains speed records for only 189 ZIPs. The other markets must not display invented speed maxima.
- Demo offers are removed from the public data; the commercial offer and address-qualification interfaces remain unconnected.
- MapLibre G2 code remains the default map engine. Its light-style default is explicitly configured; satellite is optional. No map engine was replaced.
- The source archive contains **code only**, not the complete official map-camera/ZIP-geometry, PMTiles, r8 coverage archives, or H3 provider zone files. Supply those via `REACT_APP_SIGNAL_ASSETS_BASE` and `REACT_APP_SIGNAL_TILES_BASE` when publishing.
- Public ZIP previews are limited to the 260 original V1.2 HTML sample ZIPs until national rendered-page review. All ZIPs remain searchable via the national lookup. Set `FIN_PRERENDER_MODE=all` only after confirming SEO/content/geometry/offer quality.
- Legacy Internet 4 All routes, branding, domain, and SEO architecture were not imported into this app. Internal historical map engine identifiers remain in source code for continuity.

## Starting the frontend

1. `cd frontend`
2. Copy `.env.example` to `.env` and fill only the *nonsecret public configuration*. Do not include credentials in frontend environment variables.
3. Install dependencies using `npm install` in a normal internet-enabled development environment.
4. `npm start` to preview the site.
5. `npm run build` to build React and pre-render the approved sample pages. With the defaults in `.env.example`, this build never claims live address eligibility.

## Still to connect before launch

1. Range/CORS-compatible Cloudflare R2 geographic tile archive CDN, and the official ZIP camera/outline/source selector assets.
2. Complete national V11 all-speed ZIP3 shards (189 markets enriched in the current V1.2 release).
3. Effective-dated verified partner-offer catalog and an actual address/order endpoint.
4. Correct host/domain, analytics and national SEO QA; representative real-device browser testing and JS/hydration checks.
5. Re-review pages for meaningful unique content before enabling `FIN_PRERENDER_MODE=all`.

## Accuracy

The FCC source represents provider-reported network footprints in a geography, not a verified address service guarantee. The local reports can be very useful without representing source estimates as retail plan availability. Speed observations from overlapping providers are not summed into unique households.

## Validation performed here

- 918 raw market shards containing 41,730 ZIP market records were imported.
- Adapter source was syntax/transpile checked; external `npm install`, full React build, live MapLibre tile loading, and browser screenshots were **not** performed in this environment.
- No live files, production R2 objects, or original source repositories have been modified by this local source package.

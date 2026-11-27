# National public data Worker

Bind existing R2 bucket as FIN_SITE_R2 and set FIN_SITE_RELEASE_PREFIX to the immutable release directory ending in `/data` (for example `site/fin-data/releases/FIN-2026-11-15-NATIONAL/data`). This is PUBLIC sanitized data only: never publish private order, customer, sales or credentials. Publisher must gzip every `*.json` and use the exact path under the prefix.

The website browser environment needs `REACT_APP_MARKET_DATA_BASE_URL=https://<public-data-worker-host>/data`. The server rendering endpoint uses `FIN_PUBLIC_DATA_ORIGIN=https://<public-data-worker-host>`; no bucket access key belongs in the frontend. Both must reference the same immutable release. Test HEAD/GET of markets, lookup, provider-cities, registry, research and a deliberately nonexistent object before making the site public.

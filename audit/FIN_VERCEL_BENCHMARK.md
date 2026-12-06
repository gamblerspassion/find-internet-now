# FIN isolated Vercel speed comparison

This branch is for read-only mobile and desktop delivery measurements only, built from the exact validated Netlify release 942ba8a27fb6cc314324a424a0ec71eef9ce2754. It does not authorize production, public indexing, domain changes or live order submissions. It uses the existing compiled SSR function and the same verified public R2 data. The `vercel.json` and Build Output API artifacts are isolated from Netlify's production branch.

- Preview-only: set no secrets; do not copy the Netlify lead credentials. `npm run benchmark:vercel` prepares .vercel/output and rejects production Vercel builds. If deploying a prebuilt comparison, use an isolated preview project with no custom domain and verify cost controls first. Do not use --prod.
- Use the same location, route cohort, browser, throttling and repetitions against the exact Netlify release. Check response headers, HTML and status before measuring. No raw real customer data.
- Vercel account connection and preview deployment are not performed by this workflow. The generated package and direct-handler parity test are local evidence, not an actual Vercel latency result.
- Production migration is deliberately not included. Existing order and inquiry handlers rely on Netlify Blobs conditional writes for durable deduplication and native rate limiting. Moving those requires independent transactional-store, abuse prevention, configuration, and idempotency validation, not merely a rewrite. Do not disable protections to improve speed.

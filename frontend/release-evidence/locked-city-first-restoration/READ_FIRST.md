# Restored owner-locked city-first architecture — 2026-11-24

Authoritative planning source: `release-evidence/phase1-national/FIN_PHASE1_LOCKED_COMBINED_55824_NO_DROP_CANDIDATE_REGISTER.csv` (55,824 records). `public/data/seo/locked-city-first-manifest.json` supersedes the ZIP-heavy 41,244-candidate manifest. The latter remains archived solely to preserve the audit trail; its generators are disabled.

- Every locked row is reconciled against existing route data. 622 neighborhood parent corrections and two named-city replacements are carried forward. Forty-three locked neighborhood rows resolve to overlapping existing destinations, yielding 55,781 distinct candidate paths. The underlying original paths and research are preserved; no live redirects.
- City: 28,589; named area: 16,332; independent ZIP: 3,645; supporting pages: 7,215.
- All 41,730 ZIP search records remain functional. The migration register designates 24,057 city-content merges and 2,918 named-area replacement reviews. These are not live redirects. Named-area review does not automatically choose an arbitrary neighborhood for a shared ZIP.
- The city loader assembles original ZIP research, network footprint and speed evidence inside each of the 24,057 matching one-ZIP city destinations. Existing city research and multi-ZIP comparisons remain in place. Local research navigation is aligned with the 3,645 retained independent ZIP routes.
- Source review is not public editorial approval. 53,682 planned destinations have passed the source-evidence screen; 2,099 remain outside it. The source-review list is not a sitemap. Staging is still noindex; no public indexing or 301s were activated. The build approval checks the locked candidate universe and route-level source readiness, including new city/named routes, instead of demanding legacy ZIP approval for new pages.
- Production build, actual rendering and live orders are deferred by owner instruction. Source evidence does not certify visual superiority, unique editorial treatment or production readiness.

Reproduce: `python scripts/restore-locked-city-first.py`; `node --experimental-strip-types --test tests/locked-city-first-restoration.test.mjs`.

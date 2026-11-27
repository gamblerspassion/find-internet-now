# Find Internet Now — Provider Brand Logo Corrections
Release: FIN_PROVIDER_BRAND_LOGOS_CORRECTED_2026-11-17
Date: 2026-11-17
Base: FindInternetNow_LATEST_LOGODEV_PROVIDER_LOGOS_SOURCE_2026-11-17.zip

## Implemented in the actual site
- Added `frontend/src/data/providers/logoBrandCorrections.mjs` with **66 exact ID/domain selections** for important national and regional brands.
- Top-100 ZIP-market providers now select 23 existing local branded assets, 75 domain-matched Logo.dev candidates and 2 conservative initials fallback identities. None of these top-100 routes relies on fuzzy Logo.dev `/name/` lookup after the correction.
- Fixed the original 4 logo request failures by replacing name searches with `segra.com` (UPN), `vtelwireless.com` (VTel), `armstrongonewire.com` (Armstrong), and `gobertram.com` (Bertram).
- Corrected CenturyLink vs Lumen: ignores zero-byte legacy `/provider-logos/lumen-logo.webp` and uses CenturyLink domain. This empty asset was removed from this LIGHT_SOURCE copy; the patch also blocks its use when applied to the FULL source.
- Metronet/T-Mobile Fiber now prioritizes existing `/provider-logos/tmobile-fiber-logo.webp` rather than historical Metronet mark. This is logo selection only; source FCC ID unchanged.
- W.A.T.C.H. TV -> Watch Communications, Point Broadband -> Point brand (not Clearwave), ClearWave -> Clearwave Fiber (FCC FRN confirmed), Visionary Broadband -> vcn.com, Great Plains Communications -> gpcom.com while Rightfiber brand transition is underway.
- MN FWA Buyer and Valor Texas remain deliberately initials-only rather than showing misleading guessed corporate logos.
- The original code's local-logo -> Logo.dev -> initials failure recovery remains. 2,773 provider records, routing, commercial eligibility, rankings and pricing are unchanged. No new React pages/tests were introduced into customer UI.

## Test evidence
- 14 of 14 focused logo tests passed (8 existing + 6 new).
- The LIGHT source archive contains omitted national data/research/map files. A full run in this intentionally light source recorded 145 passing and 34 failing tests, the failures arising from missing large dataset/research files and not the changed logo files. The preceding full release recorded 173 passing tests prior to this update. The full assembled national release and React production build have not been retested here.
- Node syntax passes for both edited/new logo modules.
- Brand-domain paths were cross-checked against official provider pages where needed. **Logo.dev CDN image bytes and rendered visuals cannot be confirmed in this environment** because outbound CDN access is unavailable. Domain selection is complete, visual verification remains a deployment/browser dependency.

## Install safely
- Use the `FIN_PROVIDER_BRAND_LOGOS_CORRECTED_2026-11-17_PATCH.zip` from this folder on top of the complete national source AFTER the earlier November 17 logo release. Both ZIPs are rooted at `find-internet-now/`.
- The LIGHT_SOURCE zip in this folder is an accumulated frontend/source reference, NOT a national-data production replacement. Do not overwrite the original 11-part full national source with it.
- No changes to Google Sheets, Apps Script, Netlify functions, public market datasets, payouts, SEO routes, or provider ranks.

## Audit
`frontend/reports/PROVIDER_BRAND_LOGO_CORRECTIONS_2026-11-17.json` lists the top 100, original test status, chosen identity/domain, and selected official evidence sources. The original Logo.dev dry-run queue remains unchanged.

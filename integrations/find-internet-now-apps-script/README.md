# FIN Owner-Only Intake — December 7, 2026 correction

**Customer confirmation emails are prohibited.** The user confirmed they only want ONE internal notification per unique lead, sent to the fixed owner mailbox. The previous two-email script must not remain deployed.

The **complete, preconfigured, private** Apps Script is delivered as `FIN_Apps_Script_Owner_Only_Full_Fields.gs`. Do **not** publish that file to GitHub: it contains the confirmed Resend API key and the owner spreadsheet ID. The repository `Code.gs` is a historical, key-free template, not the corrected private version.

The corrected private Apps Script preserves the 30-column FIN Leads sheet schema, automatically appends missing headers, saves rows before email, blocks duplicate order references, requires adult DOB for all signups, requires nine-digit identity entries for designated provider families, and returns `customer_email_status: disabled`. **No customer confirmation path remains.**

The ONE owner email renders all 30 existing Google Sheet columns (including blanks) from the persisted row; it labels `geoLocation` **IP Location (Approximate City / Region)**. Real IP-derived city/region must be captured by the site; the Apps Script cannot invent it if the request omits it. The email shows “Unavailable (no IP geolocation returned)” for a missing value.

## Deploying safely

1. In the FIN Apps Script project, replace `Code.gs` with the corrected **private owner-only** file.
2. Save and run `testEmail` once. Confirm one synthetic row, one internal notification, zero customer confirmations, and repeat-reference dedupe in the logs.
3. For an existing Google Apps Script Web app `/exec`, choose **Deploy → Manage deployments → Edit → New version → Deploy**. Merely saving code does not update an already-deployed version. Keep the existing URL if editing the same deployment.
4. The FIN Netlify deploy-preview must be built from branch `fin-mandatory-identity-dob-qa-2026-12-07` after its owner-only acknowledgment update and configured with the supplied `FIN_LEAD_WEBHOOK_URL` scoped to deploy previews.
5. In the refreshed **nonproduction** `/diagnostics/fin-receiver-check.html`, check Frontier and Spectrum synthetic requests. Confirm exactly one owner email per new request, matching saved sheet row, `customer_email_status: disabled`, populated `geoLocation` when Netlify provides it, and replay without another email or row.
6. Only after real Google Sheet row and owner notification are verified, promote checkout to production and change the production webhook to the same FIN Apps Script URL. Do not touch Internet for All or MetroConet.

Resend API acceptance is not proof of final mailbox delivery. The owner mailbox must be checked separately. No raw client IP or coordinates are stored: `geoLocation` is an approximate city/region string.

# FIN receiver — final two-email release acceptance

The current deploy-ready Apps Script was delivered privately to the owner as `Find_Internet_Now_Apps_Script_COMPLETE.gs`, with the previously confirmed Resend key and actual FIN spreadsheet ID prefilled. **Never place that fully configured private copy in this public GitHub repository.** The tracked `Code.gs` remains a key-free historical template and **does not include customer confirmations**; do not deploy it instead of the private final file.

## Source of truth and delivery

The final private script uses `fin-receiver-v1` and retains the FIN signup contract: date of birth for every signup, full nine-digit identity entry where the provider requires it, matching `order_ref`, save-before-email, append missing headers, and deduplication by order reference. It writes internal and customer email states to different columns, and returns the saved Sheet row number.

The latest Netlify branch code (`fin-mandatory-identity-dob-qa-2026-12-07`) expects a JSON response containing:

- `status: ok`, `version: fin-receiver-v1`
- `order_ref` equal to the submitted reference
- `sheet_saved: true`, `sheet_row` an integer >= 2
- `internal_email_status` (independent)
- `customer_email_status`: one of `accepted`, `gmail_sent`, `uncertain`, `failed`, `not_applicable`

The server acknowledges a saved request even if notifications are marked failed; it does not falsely claim that inbox delivery succeeded. It refuses ambiguous, mismatching or old `customer_email_status: disabled` responses, since those are not the final two-email release contract.

## Apps Script installation and verification

1. Open the **FIND INTERNET NOW Order Form** Google Sheet, choose **Extensions → Apps Script**, and paste the **private final configured** code from the file delivered to the owner (not the repository template).
2. Save and run `testEmail()` from the editor, authorizing the necessary Google scopes. The test writes a synthetic, clearly marked Spectrum signup, checks saved row and duplicate behavior, and attempts **both** an internal owner notification and a customer confirmation addressed to the **owner QA inbox**, not a real customer. It does not place a provider order.
3. Inspect the Apps Script execution log for a `PASS` result and two separate `accepted` or `gmail_sent` statuses. Verify the `Leads` tab and both messages in the owner mailbox. `accepted` confirms an API handoff, not inbox delivery.
4. Deploy the FIN Apps Script as a web app with **Execute as: Me** and **Who has access: Anyone**, keeping the URL private. When the owner supplies the `/exec` URL, configure `FIN_LEAD_WEBHOOK_URL` for the **preview** context before production.
5. On a non-production preview built from this branch, open `/diagnostics/fin-receiver-check.html`. Submit synthetic Frontier and Spectrum test requests; the page checks matching receipt, saved row, two separate email statuses and replay deduplication. Confirm both notifications in the owner mailbox.
6. Once the preview and actual Google Sheet/inbox are verified, promote the same branch to production and configure the **production** `FIN_LEAD_WEBHOOK_URL`. Check the live signup flow and the new matching Sheet row, but never send real customer PII as a test fixture.

The private script falls back from Resend to GmailApp on **definite** Resend failures; uncertain sends are not retried automatically to avoid duplicate emails. Its customer confirmation never contains SSN or DOB, while the private sheet and internal notification contain the signup details.

All production changes require an explicit deployment after the URL and tests are complete. Internet 4 ALL and MetroConet are separate and unchanged.

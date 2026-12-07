# Find Internet Now — Apps Script intake receiver

This is the FIN-specific receiver. The working Internet for All script was used as a reference for the **save-before-email** sequence, automatic first-row headers, and **Resend → GmailApp** fallback. Do not paste the Internet for All broadband-qualification script in place of this one: that script accepts different field names and returns only `Success`.

## Spreadsheet and notification acceptance test — no Netlify build

1. Open the **FIN** Google Sheet (not Internet for All), choose **Extensions → Apps Script**, and replace the FIN receiver's code with `Code.gs`.
2. Leave the Resend placeholder in the repository. For the private Apps Script copy only, insert your configured key if you want Resend first. Without a key, **GmailApp fallback** sends the notification, provided Apps Script Gmail permissions are authorized.
3. Run the `testEmail` function **from the spreadsheet-bound script editor** and grant the requested permissions. It binds the spreadsheet automatically, creates the `Leads` sheet and headers if needed, writes one clearly labeled synthetic QA record, reads it back, repeats the same reference, confirms no extra row, and attempts an owner-only email.
4. Inspect the Apps Script execution log. It must show `result: PASS`, `duplicate_prevented: true` and `internal_email_status: accepted` (Resend API accepted) or `gmail_sent` (GmailApp returned successfully). Inspect the actual FIN sheet row and the owner inbox. Resend's `accepted` status is **not** evidence of inbox delivery.
5. Deploy the **FIN Apps Script** as a Web app with **Execute as: Me** and the documented public-access setting, after the bound-script test succeeds. Retain the exact new `/exec` URL; an edited Apps Script deployment must serve the new code version. Do not point FIN to the Internet for All script.

## Preview integration test — never assume HTTP 200 means saved

The Netlify independent receiver expects JSON containing the matching `order_ref`, `version: fin-receiver-v1`, `sheet_saved: true`, a numeric `sheet_row >= 2`, and `customer_email_status: disabled`. Anything else is **unconfirmed**. The response also reports `internal_email_status` independently; failed or uncertain emails do not erase a saved row.

On a FIN **non-production preview** containing this branch, open `/diagnostics/fin-receiver-check.html` and run the synthetic request test. It posts to the same-origin `/api/order-request`, verifies the saved-row acknowledgment, and replays the same reference to confirm it maps to the same row. Select Spectrum for the required-identity contract or Frontier for the non-identity contract. Only synthetic QA data is used.

The preview environment must point `FIN_LEAD_WEBHOOK_URL` to the **FIN** Apps Script `/exec` web app. The production environment must not be modified until the preview test, spreadsheet readback and notification check all pass. The QA page is `noindex`, but it submits real QA records when clicked.

## Operational rules

- All **signup** requests require valid adult DOB. Mandatory identity fields are enforced for Spectrum, Verizon, Kinetic, AT&T, and the applicable T-Mobile Home Internet plans; T-Mobile Fiber/Metronet does not inherit T-Mobile 5G identity requirements.
- New valid requests are saved before attempting any email. The first valid submission creates headers automatically; existing compatible FIN columns are preserved and missing columns appended without shifting saved data.
- Duplicate `order_ref` submissions return the same row, not a new row or a new notification. Changed data under an existing reference is rejected.
- Resend 2xx means accepted, Gmail fallback means GmailApp submitted the notification. If Resend's status is uncertain after a timeout or server error, no immediate Gmail fallback is attempted to avoid potentially sending the same email twice.
- Emails go only to the fixed owner mailbox. There is **no customer-facing email**.
- Production FIN, Internet for All, and MetroConet remain unchanged until an explicit release decision.

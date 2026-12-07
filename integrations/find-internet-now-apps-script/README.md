# Find Internet Now Apps Script

Open your new private FIN Google Sheet, select Extensions > Apps Script, and paste Code.gs with your private Resend key substituted for the placeholder. Run testEmail once and approve permissions. This automatically remembers the spreadsheet ID and creates the Leads tab; there are no Script Properties to enter manually.

Deploy > New deployment > Web app. Execute as Me, access Anyone. Provide the /exec deployment URL so FIN's Netlify FIN_LEAD_WEBHOOK_URL can be set. No extra receiver secret is required. The endpoint is public and can accept fabricated submissions; keep its URL private, review abuse and do not publicly share the lead sheet. Only the fixed owner address gets email, with provider-required full SSN and DOB as requested; restrict access to the mailbox and sheet.

Confirm the QA row and owner email before cutover. The script has no customer email function. Inspect Resend delivery separately from acceptance. Do not publish FIN's new receiver until tests pass. Internet 4 ALL and MetroConet are not changed.

Netlify native approximate visitor location is implemented, not yet proven on live FIN. Verify the / .netlify/functions/fin-visitor-location endpoint (without the space), then confirm the value in the synthetic order row and notification. A missing location must not block intake. MetroConet uses ipwho.is, ipapi.co and GeoJS; the alternative can be used if the native function fails live verification.

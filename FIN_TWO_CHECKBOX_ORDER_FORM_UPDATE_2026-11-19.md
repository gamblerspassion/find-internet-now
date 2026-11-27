# Find Internet Now — exactly two optional services checkboxes

Applies to the complete November 17 national site with the November 19 companion-service patch. The existing three-step internet form still opens from the same site entry points; the third confirmation step now has **only two unchecked optional checkboxes**:

- Wireless phone plans (AT&T or Verizon)
- Home security (ADT or Guardian Protection)

Removed the expanded carrier, line count, security provider and service-interest dropdowns. Removed all wording about services "while reviewing your internet order". There are no extra steps, pop-ups, required fields or separate lead submissions.

When checked, the existing Netlify `/api/order-request` endpoint appends the corresponding interest to the existing `message` column in the existing Internet4All Google Sheet lead payload. The selected home-internet plan, contact information, address, and source context continue unchanged. Both checkboxes are off for each new order. Unchecked interests do not enter the lead message. The backend accepts only strict boolean `interested: true` and ignores injected text.

The source is updated. Focused `node --test` suite: **29/29 pass**. JSX/TS source parsing: **2/2 pass**. A mocked call through the original order-request endpoint demonstrated one upstream Google Sheet request containing both interests. **Live Netlify deployment and actual Sheet insertion are not verified**; they require the host/runtime to be connected and are not claimed here. The preview is read-only/demonstration and does not submit orders.

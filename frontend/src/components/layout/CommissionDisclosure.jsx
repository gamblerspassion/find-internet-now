/** A visible, concise material-relationship disclosure. No tracking or gate. */
export function CommissionDisclosure({ dark = false }) {
  return <p className={`fin-commission-note${dark ? " fin-commission-note-dark" : ""}`} data-testid="commission-disclosure">
    We may earn commissions when you order through our website. <a href="/methodology#advertising-disclosure">Learn more<span className="sr-only"> about how we make money</span></a>
  </p>;
}

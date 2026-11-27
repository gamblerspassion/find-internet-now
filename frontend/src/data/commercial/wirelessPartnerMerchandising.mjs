/** Consumer-facing value proposition for two intentionally featured home-internet offers.
 * Keeps full speed, data-source, plan and promotional detail available in order flow.
 * T-Mobile Home Internet is on hold for featured search merchandising.
 */
export const WIRELESS_PARTNER_MERCHANDISING = Object.freeze({
  "att-internet-air": Object.freeze({
    serviceType: "AT&T 5G home internet",
    eyebrow: "Simple home internet",
    benefit: "Unlimited data",
    detail: "Easy self-setup · No annual contract",
    orderHint: "Explore AT&T Internet Air plans for your home.",
  }),
  starlink: Object.freeze({
    serviceType: "Starlink satellite internet",
    eyebrow: "Next-generation internet",
    benefit: "Internet from space",
    detail: "By SpaceX · No cable line needed",
    orderHint: "Discover Starlink's home internet plans.",
  }),
});

export function wirelessPartnerMerchandising(programId) {
  return WIRELESS_PARTNER_MERCHANDISING[programId] || null;
}

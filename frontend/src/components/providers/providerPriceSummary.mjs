import { getPartnerStartingPrice } from "../../data/commercial/currentPartnerPriceGuide.mjs";

/** Customer offer: published provider starting price beats old catalog references.
 * These are not address-verified quotes. Legacy samples remain under plan details.
 */
export function providerPriceSummary(option, state = "") {
  const partnerId = option?.partnerProgram?.id;
  // A genuinely authorized, address-qualified offer outranks published examples.
  // ZIP coverage evidence alone does not count as address qualification.
  if (option?.offer?.sellable === true) {
    const priced = (option.offer.plans || []).filter(p => !p.isDemo && !p.isHistoricalExample &&
      Number.isFinite(p.priceMonthly) && p.priceMonthly > 0);
    if (priced.length) {
      const plan = priced.reduce((a,b) => a.priceMonthly <= b.priceMonthly ? a : b);
      return { amount:plan.priceMonthly, label:"Plans from", planName:plan.name, historical:false,
        sourceKind:"address_qualified_offer", terms:"Offer terms confirmed in checkout" };
    }
  }
  if (partnerId) {
    const published = getPartnerStartingPrice(partnerId, state, option.commercialTechnology);
    if (published) return published;
  }
  // Old Internet4All snapshots must never be silently promoted to an active offer.
  return null;
}

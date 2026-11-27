import { siteConfig, joinUrl } from "../../config/site";
import { normalizeTechnology } from "../../config/technologies";
import type { AddressInput, AvailabilityResult, CommercialOffer, MarketOffers } from "../../types/offer";
import { getJsonOrNull } from "../client/http";
import { isZip } from "../schemas/guards";
import { selectMarketOffers } from "../../vendor/signal-engine/src/SignalG2Offers.mjs";
import { resolveOrderHref } from "../../vendor/signal-engine/src/SignalOrderBridge.mjs";

const base = () => siteConfig.commercialBaseUrl || siteConfig.marketDataBaseUrl;

function normalizeOffer(o: any): CommercialOffer {
  return {
    orderHref: o.order_href || null,
    providerName: o.provider_name || null,
    providerId: String(o.provider_id),
    sellable: o.sellable === true,
    featured: Boolean(o.featured),
    ctaLabel: o.cta_label || "Check Availability",
    disclaimer: o.disclaimer || null,
    plans: (o.plans || []).map((p: any, i: number) => ({
      planId: String(p.plan_id || `${o.provider_id}-${i}`),
      name: p.name ?? null,
      technology: p.technology ? normalizeTechnology(p.technology) : null,
      downloadMbps: p.download_mbps ?? null,
      uploadMbps: p.upload_mbps ?? null,
      priceMonthly: p.price_monthly ?? null,
      promoTerms: p.promo_terms ?? null,
      verifiedAt: p.verified_at ?? null,
      isDemo: Boolean(p.is_demo),
      isHistoricalExample: Boolean(p.is_historical_example),
      terms: p.promo_terms ?? null,
    })),
  };
}

/**
 * Commercial feed: which providers we can currently sell in a ZIP. Kept apart from reported
 * network data so an FCC-reported network is never presented as purchasable by default.
 * Compensation / partner terms must never be included in this public payload.
 */
/**
 * SIGNAL catalog format ({catalog, active_agreements}) is gated by the existing
 * SignalG2Offers.selectMarketOffers + SignalOrderBridge.resolveOrderHref — unchanged logic.
 */
function fromSignalCatalog(j: any, zip: string, state: string): any[] {
  const { all } = selectMarketOffers(j.catalog || [], zip, j.active_agreements || {}, state);
  const byProvider = new Map<string, any>();
  all.forEach((o: any, i: number) => {
    const agreement = (j.active_agreements || {})[o.agreement_id];
    const entry = byProvider.get(o.provider_id) || { provider_id: o.provider_id, sellable: true, featured: i === 0 && o.featured_allowed !== false, plans: [], order_href: resolveOrderHref(o, zip, { agreement }) };
    entry.plans.push({ plan_id: o.offer_id, name: o.plan_name || o.name, technology: o.technology, download_mbps: o.download_mbps, upload_mbps: o.upload_mbps, price_monthly: o.price_monthly ?? null, promo_terms: o.promo_terms ?? null, verified_at: o.verified_at ?? null });
    byProvider.set(o.provider_id, entry);
  });
  return [...byProvider.values()];
}

export async function getMarketOffers(zip: string, state = ""): Promise<MarketOffers> {
  // Fully authorized ZIP-specific offers, if supplied, always take precedence.
  const j = await getJsonOrNull<any>(joinUrl(base(), `offers/${zip}.json`)).catch(() => null);
  if (j) {
    const rows = Array.isArray(j.catalog) ? fromSignalCatalog(j, zip, state) : j.offers || [];
    const offers = rows.filter((o:any) => o && typeof o === "object" && o.provider_id).map(normalizeOffer).filter((o: CommercialOffer) => o.sellable);
    const featured = (siteConfig.featuredProviderId && offers.find((o:CommercialOffer) => o.providerId === siteConfig.featuredProviderId)?.providerId)
      || offers.find((o:CommercialOffer) => o.featured)?.providerId || null;
    return { zip, status: offers.length ? "active" : "none", offers, featuredProviderId: featured, isFixture: Boolean(j._fixture) };
  }
  // Original Internet4All pricing integration. The R13/R20 and FCC ZIP join is
  // compiled into by-prefix research shards; it is never a carrier checkout.
  const [marketShard, priceCatalog] = await Promise.all([
    getJsonOrNull<any>(joinUrl(base(), `offers/by-prefix/${zip.slice(0,3)}.json`)).catch(() => null),
    getJsonOrNull<any>(joinUrl(base(), `offers/internet4all-catalog.json`)).catch(() => null),
  ]);
  const records = marketShard?.markets?.[zip]?.offers || [];
  if (!priceCatalog?.providers || !Array.isArray(records))
    return {zip, status:"none", offers:[],featuredProviderId:null,isFixture:false};
  const offers: CommercialOffer[] = records.map((rec:any) => {
    const p = priceCatalog.providers[rec.catalog_provider_id];
    if (!p) return null;
    const plans = (p.plans || []).filter((plan:any) => rec.plan_ids.includes(plan.plan_id));
    if (!plans.length) return null;
    return normalizeOffer({
      provider_id:rec.provider_id, provider_name:p.name,
      sellable:false, featured:false, order_href:null,
      cta_label:"Request current availability",
      disclaimer:"Internet4All archived advertised prices (October 2026), not a current or address-qualified quote.",
      plans:plans.map((plan:any) => ({plan_id:plan.plan_id,name:plan.name,
        technology:plan.technology,download_mbps:plan.download_mbps,
        price_monthly:plan.price_monthly,promo_terms:plan.promo_terms,
        verified_at:p.recorded, is_demo:false, is_historical_example:true})),
    });
  }).filter(Boolean) as CommercialOffer[];
  // No archived price is ever promoted as an available/featured checkout.
  return {zip,status:offers.length?"active":"none",offers,featuredProviderId:null,isFixture:false};

}

/** Address qualification. Never fabricates a result: without an endpoint it reports "pending". */
export async function checkAddressAvailability(address: AddressInput): Promise<AvailabilityResult> {
  if (!address.line1.trim() || !isZip(address.zip)) {
    return { status: "error", message: "Enter a street address and a five-digit ZIP code." };
  }
  if (!siteConfig.availabilityEndpoint) {
    return {
      status: "pending",
      reason: "not_connected",
      message: "Address qualification isn't connected in this build, so your address has not been checked.",
    };
  }
  try {
    const res = await fetch(siteConfig.availabilityEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(address),
    });
    if (!res.ok) return { status: "error", message: `Availability service responded ${res.status}.` };
    return (await res.json()) as AvailabilityResult;
  } catch {
    return { status: "error", message: "We couldn't reach the availability service. Please try again." };
  }
}

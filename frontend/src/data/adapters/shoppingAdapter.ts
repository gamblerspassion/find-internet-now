import { correctSpectrumTechnology, localCandidateAllowed } from "../../content/localProviderVisibility.mjs";
import type { MarketViewModel, ReportedNetwork } from "../../types/market";
import { getProgramForCandidate, getPublicCheckoutHref, getProgramByName } from "../commercial/partnerCatalog.mjs";
import { candidateRank, commercialTechnology } from "../commercial/allSpeedMarketPolicy.mjs";
import { serviceReach,compareFeaturedReach } from "../../content/featuredCoverage.mjs";
import { providerCardTechnology } from "../../content/providerCardTechnology.mjs";
import type { CommercialOffer, MarketOffers } from "../../types/offer";
import type { ProviderProfile, Technology } from "../../types/provider";

export interface ProviderOption {
  providerId: string;
  name: string;
  profile: ProviderProfile | null;
  networks: ReportedNetwork[];
  technologies: Technology[];
  maxDownMbps: number | null;
  maxUpMbps: number | null;
  reportedCoveragePct: number | null;
  commercialReportedCoveragePct?: number | null;
  offer: CommercialOffer | null;
  featured: boolean;
  partnerCandidate?: boolean;
  partnerCandidateName?: string | null;
  partnerPriority?: number;
  commercialTechnology?: string;
  candidateOnly?: boolean;
  commercialCandidate?: any;
  partnerProgram?: { id: string; name: string; rank: number | null; priceExamples: any[] } | null;
  checkoutHref?: string | null;
  /** Verified consumer-brand grouping for display; original operator ID is kept for the map. */
  consumerBrandId?: string | null;
}

const maxOf = (vals: (number | null)[]) => {
  const v = vals.filter((x): x is number => x !== null);
  return v.length ? Math.max(...v) : null;
};

/**
 * Joins reported network presence with the separate commercial feed.
 * A provider is "featured" only if it is both reported here AND has a sellable offer.
 */
export function buildProviderOptions(
  market: MarketViewModel | null,
  offers: MarketOffers | null,
  registry: Record<string, ProviderProfile> | null,
  consumerBrands: Record<string, { name: string; operator_ids: string[] }> = {},
  commercialCandidates: { candidates?: { provider: string; provider_id: string; technology?: string; rank?: number; order_href?: string; address_qualified?: boolean; status?: string }[] } | null = null,
): ProviderOption[] {
  if (!market) return [];
  const brandByOperator = new Map<string, { id: string; name: string }>();
  for (const [brandId, brand] of Object.entries(consumerBrands || {})) {
    for (const op of brand.operator_ids || []) brandByOperator.set(op, { id: brandId, name: brand.name });
  }
  const groups = new Map<string, ReportedNetwork[]>();
  market.networks.forEach((n) => groups.set(n.providerId, [...(groups.get(n.providerId) || []), n]));
  // An existing partner ZIP candidate earns prominent *address-check* placement,
  // never an invented orderable plan. FCC network identity remains independent.
  const partners = correctSpectrumTechnology(commercialCandidates?.candidates || [],market.dataStatus === "DIRECT" ? market.networks : []).filter(c=>localCandidateAllowed(c,market.state || "",market.zip));
  // Exact program names and retail identities come from the owner's archived
  // public 2026-11-14 ranked programs; never guess partner status from names.
  const candidateFor = (nets: ReportedNetwork[], brandId: string | null) =>
    partners.find(c => getProgramForCandidate(c, nets, brandId)) || null;
  const opts: ProviderOption[] = [...groups.entries()].map(([id, nets]) => {
    const offer = offers?.offers.find((o) => o.providerId === id) || null;
    const brand = brandByOperator.get(id) || (id === "0003469442" ? { id: "verizon", name: "Verizon" } : undefined);
    const partner = candidateFor(nets, brand?.id || null);
    const partnerProgram = partner ? getProgramForCandidate(partner, nets, brand?.id || null) : null;
    // Retain explicit service identity for different products under one company
    // (e.g. AT&T Internet Air vs fiber). Do not conflate source/map operator IDs.
    const serviceLabel = id === "att_air" ? "AT&T Internet Air"
      : id === "0003469442" && nets.some(n => n.technology === "fiber") ? "Verizon Fios"
      : brand?.id === "verizon" && nets.every(n => n.technology === "fixed_wireless") ? "Verizon 5G Home Internet"
      : null;
    return {
      providerId: id,
      consumerBrandId: brand?.id || null,
      name: serviceLabel || brand?.name || registry?.[id]?.name || nets[0].providerName,
      profile: registry?.[id] || null,
      networks: nets,
      technologies: [...new Set(nets.map((n) => n.technology))],
      maxDownMbps: maxOf(nets.map((n) => n.maxDownMbps)),
      maxUpMbps: maxOf(nets.map((n) => n.maxUpMbps)),
      reportedCoveragePct: maxOf(nets.map((n) => n.reportedCoveragePct)),
      offer,
      featured: Boolean(offer?.sellable === true && offers?.featuredProviderId === id),
      partnerCandidate: Boolean(partner),
      partnerCandidateName: partner?.provider || null,
      partnerPriority: partnerProgram ? candidateRank(partnerProgram,partner || {}) : Number.MAX_SAFE_INTEGER,
      commercialTechnology: commercialTechnology(partner?.technology),
      commercialCandidate: partner,
      partnerProgram,
      checkoutHref: partnerProgram ? getPublicCheckoutHref(partnerProgram, partner) : null,
    };
  });
  for(const o of opts)o.commercialReportedCoveragePct=market.dataStatus==="DIRECT"&&!market.isFixture?serviceReach(o.networks,providerCardTechnology(o)):null;
  // One unified featured list. Candidate-only rows use the same existing card;
  // no separate block may put low-tier DSL ahead of the Starlink handoff.
  const represented = new Set<string>();
  for (const option of [...opts].sort((a,b)=>(b.commercialReportedCoveragePct ?? -1)-(a.commercialReportedCoveragePct ?? -1))) {
    const id = option.partnerProgram?.id;
    if (!id) continue;
    if (represented.has(id)) {
      option.partnerProgram=null; option.partnerCandidate=false; option.partnerCandidateName=null;
      option.commercialCandidate=null; option.commercialTechnology=undefined; option.checkoutHref=null;
      option.partnerPriority=Number.MAX_SAFE_INTEGER;
    } else represented.add(id);
  }
  for (const c of partners) {
    const p = getProgramByName(c.provider);
    if (!p || represented.has(p.id)) continue;
    const checkoutHref = getPublicCheckoutHref(p,c);
    if (p.id === 'starlink' && !checkoutHref) continue;
    const technology = commercialTechnology(c.technology);
    const technologies = technology ? [technology as Technology] : [];
    opts.push({providerId:`candidate:${p.id}`,consumerBrandId:p.brandId,name:p.name,profile:null,networks:[],technologies,
      maxDownMbps:null,maxUpMbps:null,reportedCoveragePct:null,commercialReportedCoveragePct:null,offer:null,featured:false,partnerCandidate:true,
      partnerCandidateName:p.name,partnerPriority:candidateRank(p,c),partnerProgram:p,checkoutHref,
      commercialTechnology:technology,candidateOnly:true,commercialCandidate:c});
    represented.add(p.id);
  }
  // Keep the owner-approved commercial order: sellable offers first, then ranked
  // partner ZIP candidates, then other reported networks. Archived prices add
  // shopper information but never earn commercial priority.
  const category = (o: ProviderOption) => {
    if (o.partnerCandidate) return 1;
    if (o.offer?.sellable === true) return 0;
    const wired = o.technologies.some(t => t === "fiber" || t === "cable");
    if ((o.reportedCoveragePct ?? 0) < 1) return 8;
    if (wired) return o.consumerBrandId ? 2 : 3;
    const wireless = o.technologies.includes("fixed_wireless");
    if (wireless) return o.consumerBrandId ? 4 : 5;
    return o.consumerBrandId ? 6 : 7;
  };
  return opts.sort((a,b) => category(a)-category(b) || (a.partnerCandidate && b.partnerCandidate ? compareFeaturedReach(a,b) : Number(b.featured)-Number(a.featured)) || (a.partnerPriority ?? Number.MAX_SAFE_INTEGER)-(b.partnerPriority ?? Number.MAX_SAFE_INTEGER) || (b.reportedCoveragePct ?? -1)-(a.reportedCoveragePct ?? -1) || a.name.localeCompare(b.name));
}

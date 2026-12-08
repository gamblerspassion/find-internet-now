import {canonicalNavigation} from "@/seo/approvedNavigation.mjs";
import { zipShoppingMeta } from '@/content/commercialMetadata.mjs';
import { LocalProviderCompare,LocalShoppingSummary } from "@/components/providers/LocalShoppingControls";
import { phase4DestinationLinks } from "@/content/phase4ZipTransfer.mjs";
import { GeographicDestinationLinks } from "@/components/research/GeographicDestinationLinks";
import { LocalDecisionEvidence } from "@/components/research/LocalDecisionEvidence";
import { buildZipDecisionEvidence } from "@/content/localDecisionEvidence.mjs";
import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams, useLocation, Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { buildProviderOptions } from "@/data/adapters/shoppingAdapter";
import { SelectionProvider } from "@/hooks/useSelection";
import { Loading, EmptyState } from "@/components/layout/Primitives";
import { LocationSearch } from "@/components/search/LocationSearch";
import { Seo, ld } from "@/seo/Seo";
import { isZipIndexEligible } from "@/seo/indexEligibility";
import { stateName, slugify } from "@/config/states";
import { marketFAQs } from "@/content/marketContent";
import { zipLocalIntro, zipLocalMeta } from "@/content/localEditorialIntro.mjs";
import { providerPageRequestOffer, regionalRequestOffer, getProviderPlanExamples } from "@/content/providerPlans.mjs";
import { getProgramByName, PARTNER_PROGRAMS } from "@/data/commercial/partnerCatalog.mjs";
import { isBrandInSalesMarket, spectrumZipIsInSalesMarket } from "@/content/territoryVisibility.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";

import { ZipMappedAreaLinks } from "@/components/research/ZipMappedAreaLinks";
import { ZipHero } from "./ZipHero";
import { ZipSections, SectionNav } from "./ZipSections";
import { OnlineRequestDialog } from "@/components/checkout/DeferredRequestDialog";

function NotInRelease({ zip, message, requestedBrand = "", requestedIntent = "" }) {
  const [open,setOpen]=useState(false);
  const brand = requestedBrand === "spectrum" && !spectrumZipIsInSalesMarket(zip) ? "" : requestedBrand;
  const brandName = PARTNER_PROGRAMS.find(p => p.brandId === brand)?.name || (brand ? brand.replaceAll("-", " ") : "");
  const offer = brand ? providerPageRequestOffer(brand, brandName) : null;
  return (
    <div className="fin-container py-20" data-testid="zip-not-found">
      <Seo title={`Internet Plans for ZIP ${zip} — Compare Your Options`} description={`Find internet options for ZIP ${zip}. Send your address and get help selecting a plan.`} path={`/zip/${zip}`} noindex />
      <EmptyState icon={SearchX} title={`Find internet plans for ZIP ${zip}`} body="Not seeing your ZIP in the listings? Send us your address and we’ll help find internet options for your home." testId="zip-not-found-message" />
      {brand && <p className="mt-3 text-sm font-semibold text-ink" data-testid="zip-not-found-brand">Interested in {brandName}? We can help you explore plans for your address.</p>}
      <button type="button" className="fin-btn-primary mt-5 min-h-11" onClick={()=>setOpen(true)} data-testid="zip-not-found-request">{brand ? `Check ${brandName} plans` : "Request Service"}</button>
      <OnlineRequestDialog open={open} onOpenChange={setOpen} zip={zip} provider={brandName} providerId={brand} offer={offer} intent={requestedIntent} />
      <div className="mt-6 max-w-xl"><LocationSearch variant="compact" testPrefix="notfound-search" preferredProvider={brand} preferredProviderName={brandName} /></div>
      <Link to="/" className="fin-link mt-6 inline-block">Back to national map</Link>
    </div>
  );
}

function MarketView({ market, offers, registry, blueprint, commercialCandidates, shoppingIntelligence, consumerBrands, editorialDecision, requestedBrand = "", requestedIntent = "", geographicLookup = null, zipDisposition = null, mappedAreaLinks = [] }) {
  const options = useMemo(() => buildProviderOptions(market, offers, registry, consumerBrands, commercialCandidates), [market, offers, registry, consumerBrands, commercialCandidates]);
  // A results-page denominator for conversion analytics (not an order or a sale).
  useEffect(() => { shopEvent("results_viewed", { zip:market.zip, state:market.state, page:"zip-results", intent:requestedIntent }); }, [market.zip, market.state, requestedIntent]);
  const featured = options.find((o) => o.featured) || null;
  const scopedBrand = requestedBrand && isBrandInSalesMarket(requestedBrand, market.state, market.zip) ? requestedBrand : "";
  const matchingRequested = options.find(o => scopedBrand && (o.consumerBrandId === scopedBrand || o.providerId === scopedBrand)) || null;
  // Never silently replace an explicitly requested brand with another provider.
  const preselected = scopedBrand ? matchingRequested : (featured || options[0] || null);
  const requestedProviderName = scopedBrand
    ? consumerBrands?.[scopedBrand]?.name || registry?.[scopedBrand]?.name || PARTNER_PROGRAMS.find(p => p.brandId === scopedBrand)?.name || scopedBrand
    : "";
  const needsRequestedAction = Boolean(scopedBrand && (!matchingRequested || options.indexOf(matchingRequested) >= 3));
  const [inquiry, setInquiry] = useState({ open: false, provider: "", providerId: "", offer: null });
  const providerNames = Object.fromEntries(options.map((o) => [o.providerId, o.name]));
  const evidenceDescription = zipLocalMeta(market, editorialDecision);
  const editorialIntro = zipLocalIntro(market, editorialDecision);
  const canonicalCityHub=canonicalNavigation.zipCity(zipDisposition?.cityHub,market.state);
  const crumbs = [
    { label: "Home", href: "/" },
    { label: stateName(market.state), href: `/internet/${market.state.toLowerCase()}` },
    ...(canonicalCityHub ? [{ label: market.city || 'City guide', href: canonicalCityHub }] : []),
    { label: market.zip, href: `/zip/${market.zip}` },
  ];
  const onCheck = (providerId) => {
    const option = options.find((o) => o.providerId === providerId);
    if (option?.candidateOnly && option.commercialCandidate) return onCandidateCheck(option.commercialCandidate);
    const brandId = option?.consumerBrandId || (providerId === scopedBrand ? scopedBrand : "");
    const providerName = option?.partnerProgram?.name || option?.name || (brandId ? requestedProviderName : "Internet options");
    const programId = option?.partnerProgram?.id;
    const brandPlans = brandId ? getProviderPlanExamples(brandId, market.state, option?.commercialTechnology) : [];
    const programPlans = programId ? brandPlans.filter(p => p.programId === programId) : brandPlans;
    const brandOffer = brandId ? providerPageRequestOffer(brandId, providerName, programPlans) : null;
    const scopedBrandOffer = programId && brandId ? regionalRequestOffer(brandId,providerName,programPlans,{programIds:[programId],technologies:[option?.commercialTechnology].filter(Boolean),zips:[market.zip]}) : brandOffer;
    const chosenOffer = option?.commercialTechnology === "dsl" ? scopedBrandOffer : option?.offer?.sellable===true && option?.offer?.plans?.length ? option.offer : scopedBrandOffer;
    setInquiry({
      open:true,
      provider:providerName,
      providerId:chosenOffer?.providerId || brandId || providerId || "",
      offer:chosenOffer || null,
    });
  };
  const onCandidateCheck = candidate => {
    const program = getProgramByName(candidate?.provider);
    const brandId = program?.brandId || candidate?.provider_id || "";
    // Keep plan families separate: AT&T Internet Air must not offer fiber tiers.
    const allPlans = program ? getProviderPlanExamples(brandId, market.state, candidate?.technology) : [];
    const ownPlans = allPlans.filter(p => p.programId === program?.id);
    const plans = ownPlans.length ? ownPlans : (brandId === "tmobile" ? allPlans : []);
    const selectedOffer = program ? regionalRequestOffer(brandId,candidate.provider,plans,{programIds:[program.id],technologies:[candidate?.technology].filter(Boolean),zips:[market.zip]}) : null;
    shopEvent("request_opened", { zip:market.zip, state:market.state, providerId:brandId, programId:program?.id || "", page:"zip-candidate", intent:requestedIntent });
    setInquiry({ open:true, provider:candidate?.provider || "Internet options", providerId:brandId, offer:selectedOffer });
  };
  return (
    <SelectionProvider zip={market.zip} initialProviderId={preselected?.providerId} routeKey={`${market.zip}:${requestedBrand}`} explicitSelection={Boolean(matchingRequested)}>
      <Seo title={market.seo.title} shopping={zipShoppingMeta(market,options)} description={evidenceDescription} path={market.seo.canonicalPath} jsonLd={[ld.breadcrumbs(crumbs), ld.faq([...market.research.faqs, ...marketFAQs(blueprint, market)])]} noindex={zipDisposition?.seoRole !== "INDEPENDENT_ZIP_DETAIL" || !isZipIndexEligible(market, shoppingIntelligence, editorialDecision)} />
      <ZipHero market={market} offers={offers} options={options} geographicLookup={geographicLookup} featured={featured} crumbs={crumbs} onCheck={onCheck} commercialCandidates={commercialCandidates} onInquiry={onCandidateCheck} localInsight={editorialIntro} requestedBrand={needsRequestedAction ? scopedBrand : ""} requestedProviderName={requestedProviderName} requestedProviderActionId={matchingRequested?.providerId || scopedBrand} />
      <LocalShoppingSummary options={options} place={market.areaLabel}/>
      <LocalProviderCompare key={market.zip} options={options} place={market.areaLabel} zip={market.zip} state={market.state} intent={requestedIntent} onCheck={onCheck}/>
      <SectionNav market={market} options={options} blueprint={blueprint} shoppingIntelligence={shoppingIntelligence} onCheck={onCheck} />
      <div className="fin-local-research-flow">
      <LocalDecisionEvidence name={market.areaLabel} zipEvidence={buildZipDecisionEvidence(market.source)} />
      <ZipSections market={market} options={options} providerNames={providerNames} blueprint={blueprint} shoppingIntelligence={shoppingIntelligence} editorialDecision={editorialDecision} editorialIntro={editorialIntro} onCheck={onCheck} />
      {zipDisposition?.cityHub && <nav className="fin-container fin-local-city-guide" aria-label="Related city internet guide" data-testid="zip-canonical-city-hub">
        <Link to={zipDisposition.cityHub} className="text-sm font-bold text-electric-deep underline underline-offset-2 hover:text-ink">
          Explore internet in {market.city || 'the nearby city'} →
        </Link>
      </nav>}
      <GeographicDestinationLinks zip={market.zip} destinations={phase4DestinationLinks(zipDisposition,market.zip)} />
      <ZipMappedAreaLinks zip={market.zip} areas={mappedAreaLinks} />
      </div>
      <OnlineRequestDialog open={inquiry.open} onOpenChange={(open) => setInquiry((v) => ({ ...v, open }))}
        zip={market.zip} city={market.city || market.areaLabel} state={market.state}
        provider={inquiry.provider} providerId={inquiry.providerId} offer={inquiry.offer} intent={requestedIntent} />
    </SelectionProvider>
  );
}

export default function ZipPage() {
  const { zip } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const geographicLookup = location.state?.geographicLookupZip === zip ? location.state : null;
  const requestedBrand = String(searchParams.get("provider") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const res = useResource(loaders.zip(zip));
  if (res.status === "loading") return <Loading />;
  if (res.status === "error") return <NotInRelease zip={zip} message={res.message} requestedBrand={requestedBrand} requestedIntent={searchParams.get("intent") || ""} />;
  const { market, offers, registry, blueprint, commercialCandidates, shoppingIntelligence, consumerBrands, editorialDecision, zipDisposition, mappedAreaLinks } = res.data;
  if (market.status !== "success" && market.status !== "partial") return <NotInRelease zip={zip} message={market.message} requestedBrand={requestedBrand} />;
  return <MarketView market={market.data} offers={offers} registry={registry} blueprint={blueprint} commercialCandidates={commercialCandidates} shoppingIntelligence={shoppingIntelligence} consumerBrands={consumerBrands} editorialDecision={editorialDecision} requestedBrand={requestedBrand} requestedIntent={searchParams.get("intent") || ""} geographicLookup={geographicLookup} zipDisposition={zipDisposition} mappedAreaLinks={mappedAreaLinks} />;
}

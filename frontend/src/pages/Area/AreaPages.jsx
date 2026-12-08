import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import {MarketPeerLinks} from '@/components/research/MarketPeerLinks';
import { areaShoppingMeta, stateShoppingMeta, localGuideShoppingMeta } from '@/content/commercialMetadata.mjs';
import { LocalShoppingSeo } from '@/components/providers/LocalShoppingSeo';
import { localGuidePath, localGuideReady, localGuidePresentation, localShoppingEvidence, exactTechnologyPrograms, localTopicEvidence, LOCAL_TOPICS } from '@/content/localShoppingSeo.mjs';
import { AreaShopping,AreaProviderCompare } from "@/components/providers/AreaShopping";
import {cityFirstSourceEvidence} from "@/seo/cityFirstEvidence.mjs";
import { cityCheckoutZip } from "@/content/localShoppingPresentation.mjs";
import { orderFeaturedStateCities } from "@/content/geographicPagePriority.mjs";
import { chooseVisibleDecisionContext, chooseVisibleNetworkContrast } from "@/content/localResearchPresentation.mjs";
import { LocalNetworkContrast } from "@/components/research/LocalNetworkContrast";
import { LocalDecisionEvidence } from "@/components/research/LocalDecisionEvidence";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { MapPinned } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Loading, Section, EmptyState, DemoBadge } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { LocationSearch } from "@/components/search/LocationSearch";
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { StaticShoppingMap } from "@/components/map/static/StaticShoppingMap";
import { HBarChart } from "@/components/charts/Charts";
import { ProviderMark, TechTag, fmtMbps } from "@/components/providers/ProviderMark";
import { Seo, ld } from "@/seo/Seo";
import { isCityIndexEligible, isProviderCityIndexEligible, isStateIndexEligible } from "@/seo/indexEligibility";
import { stateName, US_STATES } from "@/config/states";
import { useEffect, useState } from "react";
import { partnerBrandRank } from "@/config/providerDisplayOrder";
import { getInformationalPrice } from "@/data/commercial/informationalPricing.mjs";
import { regionalRequestOffer, getProviderPlanExamples } from "@/content/providerPlans.mjs";
import { OnlineRequestDialog } from "@/components/checkout/DeferredRequestDialog";
import { LocalOfferCards, LocalShoppingFaq, localShoppingFaqData } from "@/components/providers/LocalOfferCards";
import { CensusCityResearch, CitySupplementResearch } from "@/components/research/CensusCityResearch";
import { CityResearchSections } from "@/components/research/CityResearchSections";
import { CityZipDeepDive } from "@/components/research/CityZipDeepDive";
import { NationalLocalAreaDirectory } from "@/components/research/NationalLocalAreaDirectory";
import { StateCityDirectory } from "@/components/research/StateCityDirectory";
import { areaLocalIntro, areaLocalMeta } from "@/content/localEditorialIntro.mjs";
import { citySourceDescription, citySourceFaqs } from "@/content/citySourceSeo.mjs";
import { selectCityShoppingBrands } from "@/content/cityShoppingBrands.mjs";
import { selectCityPartnerPrograms } from "@/content/cityPartnerPrograms.mjs";
import { cityFirstZipMapDestination } from "@/content/cityFirstMapRouting.mjs";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";

function CitySectionNavigation({research,hasPartnerPrograms,namedAreasCount=0,hasDeepDive=false}) {
  const links=[
    [hasPartnerPrograms?'city-shopping-plans':'local-offers','Internet options'],
    ...(research?.research_status==='SOURCE_BACKED'?[['city-research','Local research']]:[]),
    ...(research?.residential_zip_count>1 && research?.zip_profiles?.length ? [['city-zip-comparison','ZIP comparisons']]:[]),
    ...(hasDeepDive ? [['city-all-zip-deepdives','ZIP research']]:[]),
    ...(research?.local_areas?.length ? [['city-local-areas','Explore areas']]:[]),
    ...(namedAreasCount>0 ? [['named-local-areas','Neighborhoods']]:[]),
    ...(research?.speed_examples?.length ? [['city-speed-evidence','Speeds']]:[]),
    ...(research ? [['city-faq','FAQs']] : []),
    ...(research?.research_status==='SOURCE_BACKED'||research?.comparisons?.length ? [['city-source-notes','Sources']] : []),
  ];
  return <nav className="fin-local-section-nav sticky top-16 z-30 border-b border-line bg-white/95 shadow-sm" aria-label="On this city page" data-testid="city-section-navigation">
    <div className="fin-container flex min-w-0 gap-2 overflow-x-auto py-2">
      <span className="hidden shrink-0 items-center pr-2 text-xs font-bold uppercase tracking-wider text-dim sm:inline-flex">Jump to</span>
      {links.map(([id,label])=><a key={id} href={`#${id}`} className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-ice focus-visible:outline-2 focus-visible:outline-electric">{label}</a>)}
    </div>
  </nav>;
}

function AreaView({ overview, registry, kind, cityBrands = {}, consumerBrands = {}, partnerCityEvidence = {}, approvedCitySlugs = [], approvedProviderStateBrands = [], stateBrandZipCounts = {}, stateCityDirectory = null, cityContent = null, namedAreas = [], zipDeepDive = null, censusGuide = null, citySupplement = null, localNetworkRows = [], localShoppingZips = [], localGuide = '', peerLinks = [] }) {
  const navigate = useNavigate();
  const location = useLocation();
  const routeParams = useParams();
  const [zipLimit, setZipLimit] = useState(8);
  const [networkLimit, setNetworkLimit] = useState(24);
  const [chosenZip, setSelectedZip] = useState(null);
  const selectedZip = kind === "city" && overview.zips.some(z => z.zip === chosenZip) ? chosenZip : null;
  // A merged ZIP must open the same city guide focused on the requested ZIP.
  // We accept only ZIPs actually associated with this city, never an arbitrary
  // query-string ZIP that could suggest unsupported availability.
  useEffect(() => {
    const queryZip=new URLSearchParams(location.search).get('zip');
    const valid=queryZip && overview.zips.some(z=>z.zip===queryZip);
    setSelectedZip(valid ? queryZip : null);
  }, [overview.state, overview.citySlug, overview.zips, location.search]);
  const [request, setRequest] = useState({open:false, brand:null, planId:''});
  const place = kind === "city" ? `${overview.city}, ${overview.state}` : overview.stateName;
  const cityPath = kind === "city" ? `/internet/${overview.state.toLowerCase()}/${overview.citySlug}` : `/internet/${overview.state.toLowerCase()}`;
  const path=localGuide?localGuidePath(overview.state,overview.citySlug,localGuide):cityPath;
  const crumbs = [{ label: "Home", href: "/" }, { label: overview.stateName, href: `/internet/${overview.state.toLowerCase()}` }, ...(kind === "city" ? [{ label: overview.city, href: cityPath }] : []), ...(localGuide?[{label:LOCAL_TOPICS[localGuide].label,href:path}]:[])];
  const total = overview.zips.length || 1;
  const approvedStateCities = kind === "state" ? orderFeaturedStateCities(overview.cities, approvedCitySlugs, stateCityDirectory, overview.state).filter(c=>canonicalNavigation.has(`/internet/${overview.state.toLowerCase()}/${c.slug}`)) : [];
  // On city pages, satellite is a genuine category of local internet options.
  // A Starlink-led city must not display an empty "no networks" block merely
  // because it has no wired FCC reporters.
  const allMajor = overview.networkRollup.filter((r) => r.technologies.some((t) =>
    (kind === 'city' ? ["fiber", "cable", "dsl", "fixed_wireless", "satellite"] :
      ["fiber", "cable", "dsl", "fixed_wireless"]).includes(t)));
  const major = allMajor.slice(0, networkLimit);
  // City shopping includes every qualified consumer provider, not only brands
  // with separately indexable local editorial articles. Each link is routed
  // independently: approved local page if available, provider overview otherwise.
  const cityBrandSelection = kind !== 'city' ? {brands: [], mode: 'none'}
    : selectCityShoppingBrands(cityBrands);
  const cityPrograms = kind === 'city' ? selectCityPartnerPrograms(partnerCityEvidence, overview.zips, overview.state,localNetworkRows) : [];
  const activeCityPrograms = kind === 'city' && selectedZip
    ? selectCityPartnerPrograms(partnerCityEvidence, [selectedZip], overview.state,localNetworkRows) : cityPrograms;
  const localRank = id => partnerCityEvidence[id]?.[0]?.rank ?? 1000;
  const localBrands = [...cityBrandSelection.brands].sort((a,b) =>
    localRank(a.brand_id) - localRank(b.brand_id) ||
    Number(b.technologies.some(t=>t==='fiber'||t==='cable')) - Number(a.technologies.some(t=>t==='fiber'||t==='cable')) ||
    b.reported_zip_count-a.reported_zip_count || a.brand_name.localeCompare(b.brand_name));
  const cityBrandHref = brand => isProviderCityIndexEligible(brand)
    ? `${cityPath}/${brand.brand_id}` : `/providers/${brand.brand_id}`;
  const localBrandFor = operatorId => localBrands.find(b => (b.operator_ids || []).includes(operatorId));
  const stateBrands = Object.entries(consumerBrands).map(([brandId,b]) => {
    const reported = overview.networkRollup.filter(n => (b.operator_ids || []).includes(n.providerId));
    return { brandId, brandName:b.name, reportedZips:stateBrandZipCounts[brandId] ?? 0, operatorId:reported[0]?.providerId, technologies:[...new Set(reported.flatMap(n=>n.technologies))] };
  }).filter(b=>b.reportedZips > 0).sort((a,b)=>partnerBrandRank(a.brandId)-partnerBrandRank(b.brandId) || b.reportedZips-a.reportedZips);
  const shopperBrands = kind === 'city' ? localBrands.map(b=>({
    id:b.brand_id, name:b.brand_name, technology:cityPrograms.find(p=>p.brandId===b.brand_id)?.technology, href:cityBrandHref(b),
    subtitle:`Reported in ${b.reported_zip_count} ZIP areas`,
  })) : stateBrands.map(b=>({
    id:b.brandId, name:b.brandName,
    href:approvedProviderStateBrands.includes(b.brandId)?`/providers/${b.brandId}/${overview.state.toLowerCase()}`:`/providers/${b.brandId}`,
    subtitle:`Reported in ${b.reportedZips} unique ZIP areas`,
  }));
  const exactPrograms=kind==='city'?exactTechnologyPrograms(partnerCityEvidence,localShoppingZips,overview.state):[];
  const chooseLocal = (b,planId='') => setRequest({open:true, brand:b, planId});
  const selectMapZip = zip => {
    const normalized = String(zip || '');
    if (kind === 'city' && overview.zips.some(z => z.zip === normalized)) {
      // Zoom the active city map to this local ZIP instead of navigating
      // straight back to the same city URL after its ZIP page is merged.
      setSelectedZip(normalized);
      return;
    }
    cityFirstZipMapDestination(normalized).then(navigate);
  };
  const localFaq = [...localShoppingFaqData(place), ...(kind === 'city' ? citySourceFaqs(overview,cityContent) : [])];
  // Count ZIP areas with a network report; a provider present in one ZIP is
  // NOT 100% service coverage of that ZIP. Never label marketCount / ZIP count
  // as an address-level or citywide coverage percentage.
  const rows = major.map((r) => ({key:r.providerId,
    label:`${registry[r.providerId]?.name || r.providerName} · ${r.technologies.join(", ").replace(/_/g," ")}`,
    value:r.marketCount, unit:r.marketCount === 1 ? 'ZIP area' : 'ZIP areas'}));
  if(localGuide){const topic=LOCAL_TOPICS[localGuide],e=localShoppingEvidence(exactPrograms,localNetworkRows,localShoppingZips,overview.state);const ready=localGuideReady(e,localGuide)&&!censusGuide?.newOverview,presentation=localGuidePresentation(e,localGuide)||topic;return <><Seo shopping={ready?localGuideShoppingMeta(localGuide,place,localTopicEvidence(e,localGuide).priced):null} title={`${presentation.label} in ${place} | ${presentation.heading}`} description={`${presentation.label} in ${place}. ${presentation.heading}. Check internet availability and available offers at your address.`} path={path} noindex={!ready} jsonLd={[ld.breadcrumbs(crumbs)]}/><section className="fin-guide-hero bg-ink text-white py-10"><div className="fin-container"><Breadcrumbs items={crumbs} onDark/><p className="mt-4 text-sm font-bold" style={{color:'#a8f1d4'}}>LOCAL INTERNET SHOPPING REPORT</p><h1 className="mt-3 text-4xl font-extrabold" style={{color:'#fff'}}>{presentation.label} in {place}</h1><p className="mt-3 max-w-2xl text-slate-200">{presentation.heading}. Check the service address and offer terms before ordering.</p><div className="mt-5 max-w-xl rounded-xl bg-white p-4 text-ink"><LocationSearch variant="compact" placeholder="Enter service address or ZIP" buttonLabel="Check availability"/></div><Link className="mt-4 inline-block underline text-white" to={cityPath}>All local providers and coverage map →</Link></div></section><LocalShoppingSeo place={place} state={overview.state} citySlug={overview.citySlug} programs={exactPrograms} rows={localNetworkRows} zips={localShoppingZips} onChoose={chooseLocal} topic={localGuide}/><Section title="Compare more than the monthly price" eyebrow="Buying guidance" tone="mist"><p>{['cheap-internet','internet-deals'].includes(localGuide)?'Check the introductory rate, regular rate, equipment, installation and required discounts. Use the calculator with your quoted terms.':localGuide==='fiber-internet'?'Confirm fiber runs to your residence rather than only to a nearby node. Compare upload speeds and equipment before selecting a tier.':localGuide==='cable-internet'?'Confirm coaxial service at your address. Compare upload speeds, data policies, modem requirements and regular rates.':'Match the advertised download and upload tiers to your equipment and household use. Actual performance depends on the connection and local conditions.'}</p><Link className="fin-link mt-4 inline-block" to={cityPath}>Explore the full local network report →</Link></Section><OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(r=>({...r,open}))} provider={request.brand?.name||''} providerId={request.brand?.id||''} state={overview.state} city={overview.city} zip={cityCheckoutZip(kind,null,overview.zips)} offer={request.brand?.id?regionalRequestOffer(request.brand.id,request.brand.name,getProviderPlanExamples(request.brand.id,overview.state,request.brand.technology).filter(p=>p.programId===request.brand.programId),{programIds:[request.brand.programId],technologies:[request.brand.technology].filter(Boolean),zips:exactPrograms.find(p=>p.id===request.brand.programId&&p.technology===request.brand.technology)?.zips||[]}):null} initialPlanId={request.planId}/></>;}
  return (
    <>
      <Seo shopping={kind==="city"?areaShoppingMeta(place,cityPrograms,overview.state):stateShoppingMeta(place,overview.state,stateBrands)} title={`Internet Providers in ${place} | Compare Home WiFi Plans`}
        description={censusGuide?.newOverview ? `Explore FCC network reports for ZIP areas overlapping ${overview.city}, ${overview.state}. Compare options and request an address check.` : kind === 'city' && cityContent?.comparisons?.length
          ? `Compare internet providers in ${overview.city}, ${overview.state}. ${cityContent.comparisons[0].technology.replaceAll('_',' ')} network reports differ between ZIP ${cityContent.comparisons[0].lower.zip} and ${cityContent.comparisons[0].higher.zip}. Explore plans and local areas.`
          : kind === 'city' ? citySourceDescription(overview,cityContent,areaLocalMeta(overview,kind)) : areaLocalMeta(overview, kind)}
        path={path} jsonLd={[ld.breadcrumbs(crumbs), ld.faq(localFaq)]} noindex={kind === "city" ? !(isCityIndexEligible(overview, cityContent, cityPrograms) || cityFirstSourceEvidence(overview,cityContent,censusGuide,citySupplement)) : !isStateIndexEligible(overview)} />
      <section className={`fin-area-hero fin-map-hero ${kind === "city" ? "fin-city-shopping-hero" : ""}`} data-testid={`${kind}-hero`} id={kind === "city" ? "city-shopping-plans" : undefined}>
        <div className="fin-map-hero-header min-w-0">
          <div className="fin-city-hero-heading-row fin-map-hero-heading-row">
            <Breadcrumbs items={crumbs} />
          </div>
          <h1 className="font-display font-extrabold text-ink">Internet providers in {place}</h1>
          <p className="fin-area-lead text-slate" data-testid={`${kind}-local-editorial-intro`}>
            {kind === 'city' ? (cityPrograms.length === 1
              ? `Shop ${cityPrograms[0].name} in ${overview.city}. Choose a plan to get started.`
              : cityPrograms.length > 1
                ? `Compare ${cityPrograms.slice(0, 2).map(p => p.name).join(' and ')}${cityPrograms.length > 2 ? ', plus more internet options' : ''} in ${overview.city}.`
                : `Explore internet plans in ${overview.city}.`)
              : `Compare internet providers in ${overview.stateName}. Check plans for your address.`}
          </p>
          {overview.markets.some((m) => m.isFixture) && <DemoBadge />}
        <a className="fin-mobile-coverage-link" href="#local-coverage-map">View local map ↓</a>
        </div>
        <div className="fin-map-hero-shopping min-w-0 space-y-4">
          {kind !== "city" && <div className="fin-featured-heading-row"><h2 className="fin-results-list-heading">Internet options</h2><div className="fin-inline-location" data-testid="shopping-location-row"><MapHeroLocationSearch testId={`${kind}-hero-change-location`} label="Change location"><LocationSearch variant="compact" placeholder="Enter address or ZIP code" buttonLabel="Find plans" testPrefix={`${kind}-search`} /></MapHeroLocationSearch></div></div>}
          {kind === "city" && <AreaShopping locationControl={<div className="fin-inline-location" data-testid="shopping-location-row"><MapHeroLocationSearch testId={`${kind}-hero-change-location`} label="Change location"><LocationSearch variant="compact" placeholder="Enter address or ZIP code" buttonLabel="Find plans" testPrefix={`${kind}-search`} /></MapHeroLocationSearch></div>} key={`${place}:${selectedZip||""}`} place={place} state={overview.state} programs={activeCityPrograms} rows={localNetworkRows} zips={selectedZip?[selectedZip]:localShoppingZips} onChoose={chooseLocal} selectedZip={selectedZip} onClearZip={()=>setSelectedZip(null)}/>}
          {kind === "city" && selectedZip && activeCityPrograms.length === 0 &&
            <div className="rounded-xl border border-line bg-white p-4 text-sm text-ink">
              <p className="font-bold">Explore more internet options in {overview.city}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" className="fin-results-order-button" onClick={() => chooseLocal(null,'')}>Request Service →</button><button type="button" className="fin-link font-semibold" onClick={() => setSelectedZip(null)}>See all city options →</button></div>
            </div>}


          {kind === "city" && cityPrograms.length === 0 && localBrands.length === 0 &&
            <div className="fin-area-featured border-t border-line pt-3" data-testid="city-standalone-programs">
              <h2 className="font-display text-lg font-extrabold text-ink">Find an internet plan in {overview.city}</h2>
              <button type="button" className="fin-results-order-button mt-3" onClick={() => chooseLocal({id:'',name:'',programId:''})}>{censusGuide?.newOverview ? "Request Service →" : "Get Connected →"}</button>
            </div>}
          {kind === "city" && cityPrograms.length === 0 && localNetworkRows.length === 0 && localBrands.length > 0 && <div data-testid="city-shopping-brands" className="fin-area-featured border-t border-line pt-3">
            <button type="button" className="fin-results-order-button mb-3" onClick={() => chooseLocal(null,'')} data-testid="city-research-address-check">Request Service →</button>
            <div className="mb-3 flex items-baseline justify-between gap-2"><h2 className="font-display text-lg font-extrabold text-ink">Explore providers in {overview.city}</h2><span className="text-xs text-slate">{localBrands.length} brands</span></div>
            <ul className="fin-area-brand-grid grid gap-2 sm:grid-cols-2" data-testid="city-brand-links">
              {localBrands.slice(0,4).map(b=><li key={b.brand_id}>
                <Link to={cityBrandHref(b)} style={providerBrandCssVars(b.brand_id)} className="fin-area-brand-link flex items-center gap-3 rounded-lg border border-line bg-white p-3 text-ink" data-testid={`city-brand-${b.brand_id}`}>
                  <ProviderMark profile={{id:b.brand_id,name:b.brand_name}} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{b.brand_name}</span><span className="block text-xs text-slate">{b.reported_zip_count} ZIP areas</span></span><span className="sr-only">{isProviderCityIndexEligible(b) ? 'Local details →' : 'Provider overview →'}</span><span className="fin-area-brand-arrow" aria-hidden="true">→</span>
                </Link>
              </li>)}
            </ul>
            {localBrands.length>4 && <details className="fin-area-more-brands mt-3" data-testid="city-more-provider-links">
              <summary className="cursor-pointer text-sm font-bold text-electric-deep">See all {localBrands.length} providers in {overview.city}</summary>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{localBrands.slice(4).map(b=><li key={b.brand_id}>
                <Link to={cityBrandHref(b)} style={providerBrandCssVars(b.brand_id)} className="fin-area-brand-link flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-ink" data-testid={`city-brand-${b.brand_id}`}>
                  <ProviderMark profile={{id:b.brand_id,name:b.brand_name}} size="sm" /><span className="min-w-0 flex-1 truncate text-sm font-bold">{b.brand_name}</span><span className="sr-only">{isProviderCityIndexEligible(b) ? 'Local details →' : 'Provider overview →'}</span><span aria-hidden="true">→</span>
                </Link>
              </li>)}</ul>
            </details>}
          </div>}
          {kind === "state" && stateBrands.length > 0 && <div className="fin-area-featured border-t border-line pt-3" data-testid="state-provider-shortlist">
            <h2 className="mb-3 font-display text-lg font-extrabold text-ink">Explore providers in {overview.stateName}</h2>
            <ul className="fin-area-brand-grid grid gap-2 sm:grid-cols-2">
              {stateBrands.slice(0,6).map(b=><li key={b.brandId}><Link to={approvedProviderStateBrands.includes(b.brandId) ? `/providers/${b.brandId}/${overview.state.toLowerCase()}` : `/providers/${b.brandId}`} style={providerBrandCssVars(b.brandId)} className="fin-area-brand-link flex items-center gap-3 rounded-lg border border-line bg-white p-3 text-ink" data-testid={`state-provider-${b.brandId}`}>
                <ProviderMark profile={{id:b.brandId,name:b.brandName}} size="sm"/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{b.brandName}</span><span className="block text-xs text-slate">{b.reportedZips} ZIP areas</span></span><span aria-hidden="true">→</span>
              </Link></li>)}
            </ul>
            {stateBrands.length>6 && <details className="fin-area-more-brands mt-3" data-testid="state-more-provider-links"><summary className="cursor-pointer text-sm font-bold text-electric-deep">See all {stateBrands.length} providers</summary><ul className="mt-3 grid gap-2 sm:grid-cols-2">{stateBrands.slice(6).map(b=><li key={b.brandId}><Link to={approvedProviderStateBrands.includes(b.brandId) ? `/providers/${b.brandId}/${overview.state.toLowerCase()}` : `/providers/${b.brandId}`} style={providerBrandCssVars(b.brandId)} className="fin-area-brand-link flex items-center gap-3 rounded-lg border border-line bg-white px-3 py-2.5 text-ink" data-testid={`state-provider-${b.brandId}`}><ProviderMark profile={{id:b.brandId,name:b.brandName}} size="sm"/><span className="min-w-0 flex-1 truncate text-sm font-bold">{b.brandName}</span><span aria-hidden="true">→</span></Link></li>)}</ul></details>}
          </div>}
          {kind === "state" && approvedStateCities.length > 0 && <div data-testid="state-shopping-cities">
            <h2 className="pt-2 text-sm font-bold uppercase tracking-wider text-ink">Shop internet by city</h2>
            <div className="mt-2 flex flex-wrap gap-2">{approvedStateCities.slice(0,5).map(c=><Link key={c.slug} to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="fin-state-city-chip rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-electric">{c.city}</Link>)}</div>
          </div>}
          {kind === "city" && !censusGuide?.newOverview && !cityContent && overview.zips.length > 0 && <details className="border-t border-line pt-2" data-testid="city-zip-directory">
            <summary className="cursor-pointer text-xs font-bold text-electric-deep">Explore all {overview.zips.length} ZIP areas in {overview.city}</summary>
            <ul className="mt-2 grid max-h-44 grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3" data-testid="city-zip-compact-list">
              {overview.zips.map(z=><li key={z.zip}><Link to={`/zip/${z.zip}`} className="block rounded border border-line px-2.5 py-1.5 text-xs font-semibold hover:border-electric" data-testid={`${kind}-zip-${z.zip}`}>{z.zip}</Link></li>)}
            </ul>
          </details>}
        </div>
        <div id="local-coverage-map" className="fin-area-map fin-map-hero-map relative min-h-0">
          <StaticShoppingMap zip={kind === "city" ? selectedZip : null} state={overview.state} citySlug={kind === "city" ? routeParams.city : null} displayName={place} testId={`${kind}-map`} />
        </div>
      </section>
      {kind === "city" && <AreaProviderCompare place={place} state={overview.state} programs={activeCityPrograms} rows={localNetworkRows} zips={selectedZip?[selectedZip]:localShoppingZips} onChoose={chooseLocal} selectedZip={selectedZip}/>}
      <div className="fin-local-research-flow">
      {kind === "state" && <section className="fin-container py-6"><h2 className="font-display text-xl font-bold">Local network research in {overview.stateName}</h2><p className="mt-2 text-sm text-slate">{areaLocalIntro(overview, kind)}</p>
          {kind === "state" && isStateIndexEligible(overview) && overview.marketIntelligence?.exampleLocalFindings?.[0] &&
            <div className="mt-3 rounded-md border-l-4 border-electric bg-white px-4 py-3 text-sm" data-testid="state-evidence-below-shopping">
              <strong>Local network finding:</strong> {overview.marketIntelligence.exampleLocalFindings[0].headline} in ZIP {overview.marketIntelligence.exampleLocalFindings[0].zip}. <Link className="font-semibold text-electric-deep underline" to={`/zip/${overview.marketIntelligence.exampleLocalFindings[0].zip}`}>Explore the ZIP evidence</Link>.
              <p className="mt-1 text-xs text-slate">Source: FCC broadband network reports for the local ZIP area.</p>
            </div>}
      </section>}
      {kind==="city"&&<LocalShoppingSeo place={place} state={overview.state} citySlug={overview.citySlug} programs={exactPrograms} rows={localNetworkRows} zips={selectedZip?[selectedZip]:localShoppingZips} onChoose={chooseLocal}/>}

      {kind === 'state' && <StateCityDirectory state={overview.state} stateName={overview.stateName} directory={stateCityDirectory} />}
      {kind === 'city' && !censusGuide?.newOverview && <CitySectionNavigation research={cityContent} hasPartnerPrograms={cityPrograms.length>0} namedAreasCount={namedAreas.length} hasDeepDive={Boolean(zipDeepDive?.zips?.length)} />}
      {kind === 'city' && cityPrograms.length === 0 && <LocalOfferCards place={place} brands={shopperBrands} state={overview.state} onChoose={chooseLocal} />}
      {kind === 'city' && <LocalDecisionEvidence name={overview.city} context={chooseVisibleDecisionContext([censusGuide?.phase5Decision,cityContent?.phase5Decision,citySupplement?.phase5Decision],selectedZip)} scopedZip={selectedZip||''} onRequest={()=>chooseLocal(null,'')} />}
      {kind === 'city' && <LocalNetworkContrast name={overview.city} contrast={chooseVisibleNetworkContrast([censusGuide?.phase5Contrast,cityContent?.phase5Contrast,citySupplement?.phase5Contrast],selectedZip)} scopedZip={selectedZip||''} />}
      {kind === 'city' && censusGuide && <CensusCityResearch guide={censusGuide} onRequest={()=>chooseLocal(null,'')} />}
      {kind === 'city' && citySupplement && <CitySupplementResearch content={citySupplement} onRequest={()=>chooseLocal(null,'')} />}
      {kind === 'city' && cityContent && <CityResearchSections content={cityContent} stateName={overview.stateName} programs={cityPrograms} onSelectZip={selectMapZip} />}
      {kind === 'city' && zipDeepDive && <CityZipDeepDive content={zipDeepDive} canSelectZip={z=>overview.zips.some(x=>x.zip===z)} onSelectZip={z=>{selectMapZip(z);document.getElementById("city-shopping-plans")?.scrollIntoView({behavior:"smooth"});}} actionLabel="Compare plans for this ZIP" />}
      {kind === 'state' && <MarketPeerLinks links={peerLinks} title="Explore standalone ZIP reports and local communities"/>}
      {kind === 'city' && <MarketPeerLinks links={peerLinks} title="Explore internet in related cities and communities"/>}
      {kind === 'city' && namedAreas.length>0 && <NationalLocalAreaDirectory city={overview.city} areas={namedAreas} onSelectZip={selectMapZip} />}
      {(kind !== 'city' || rows.length > 0) && <Section id="networks" eyebrow="Local network research" title={`Reported internet networks around ${place}`}
        lede={kind === 'city' ? `Networks reported by ZIP area${total>1?` across ${total} city-associated ZIP areas`:''}. Explore providers and connection types below.` : 'Explore reported connections across the state, then review the shopping options above.'}>
        {rows.length ? <div className="grid gap-8 lg:grid-cols-2">{total>1 && <div className="rounded-lg border-2 border-ink p-6"><HBarChart rows={rows} max={total} testId={`${kind}-network-chart`} /></div>}
          <ul className="divide-y divide-line">{allMajor.map((r,i) => <li data-fin-disclosure-item="" hidden={i>=networkLimit} data-testid={`area-network-${r.providerId}`} key={r.providerId} className="flex items-center gap-3 py-3"><ProviderMark profile={registry[r.providerId]} name={r.providerName} size="sm" />{(() => {
              const mappedCityBrand = kind === "city" ? localBrandFor(r.providerId) : null;
              const mappedStateBrand = kind === "state" ? stateBrands.find(b => b.operatorId === r.providerId || (consumerBrands[b.brandId]?.operator_ids || []).includes(r.providerId)) : null;
              const brand = mappedCityBrand || mappedStateBrand;
              const label = mappedCityBrand?.brand_name || mappedStateBrand?.brandName || registry[r.providerId]?.name || r.providerName;
              return brand ? <Link to={mappedCityBrand ? cityBrandHref(mappedCityBrand) : (approvedProviderStateBrands.includes(mappedStateBrand.brandId) ? `/providers/${mappedStateBrand.brandId}/${overview.state.toLowerCase()}` : `/providers/${mappedStateBrand.brandId}`)} className="flex-1 font-semibold text-ink hover:text-electric">{label}</Link>
                : <span className="flex-1 text-sm text-slate" title="FCC reporting identity; no verified consumer brand mapping">{/^\d{8,12}$/.test(String(r.providerId)) ? "FCC reporting operator" : label} </span>;
            })()}{(() => { const price = getInformationalPrice(r, overview.state); return price ? <span className="fin-area-network-price min-w-0 text-right text-xs text-slate" title={`${price.retailBrand} · ${price.note}`} data-testid={`area-informational-price-${r.providerId}`}>{price.label}<strong className="block text-sm text-ink">${Number(price.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}/mo</strong><span className="block text-[10px]">{price.retailBrand} · {price.note}</span></span> : null; })()}<span className="hidden gap-1 sm:flex">{r.technologies.map((t) => <TechTag key={t} tech={t} />)}</span><span className="fin-mono-num fin-area-network-speed shrink-0 w-20 text-right text-sm text-ink">{fmtMbps(r.maxDownMbps)}</span></li>)}</ul>{allMajor.length>networkLimit && <button type="button" onClick={()=>setNetworkLimit(n=>Math.min(n+50,allMajor.length))} className="fin-btn-secondary mt-4">Show more networks ({allMajor.length.toLocaleString()} listed)</button>}</div>
          : <EmptyState icon={MapPinned} title="No published market records for this area yet." body="ZIP pages appear here as the data release covers this area." testId={`${kind}-empty`} />}
      </Section>}
      {kind === "city" && !cityContent && overview.geo18Comparison && (
        <Section id="city-measured-contrast" eyebrow="Local network differences" title={`How reported fiber coverage differs across ${overview.city} ZIP areas`}
          lede="Compare reported fiber network footprints in two local ZIP areas.">
          <div className="grid gap-4 sm:grid-cols-2" data-testid="city-geo18-source-comparison">
            {[[overview.geo18Comparison.higher_zip, overview.geo18Comparison.higher_pct],
              [overview.geo18Comparison.lower_zip, overview.geo18Comparison.lower_pct]].map(([zip,pct],idx)=>(
              <Link key={zip} to={`/zip/${zip}`} className="rounded-lg border-2 border-line bg-white p-5 hover:border-electric">
                <p className="text-xs font-semibold text-dim">{idx===0?"Higher reported ZIP footprint":"Lower reported ZIP footprint"} · ZIP {zip}</p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">{Number(pct).toFixed(1)}%</p>
                <span className="fin-link mt-3 block text-sm">Compare options in this ZIP →</span>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate">Source: FCC {overview.geo18Comparison.source_period} broadband reports · {overview.geo18Comparison.comparable_direct_zip_count} ZIP areas compared · largest reported fiber network in each ZIP.</p>
        </Section>
      )}
      {kind === "city" && !cityContent && !overview.geo18Comparison && overview.cityNetworkComparison && (
        <Section id="city-network-decision" eyebrow="Compare local connections" title={`Two networks worth comparing around ${overview.city}`}
          lede={overview.cityNetworkComparison.connection_types_differ === false
            ? "Both providers report internet networks in some of the same ZIP areas. Compare their plans and request the option that fits your address."
            : "These providers report different connection technologies in some of the same ZIP areas. Compare their plans and request available options."}>
          <div className="grid gap-3 sm:grid-cols-2" data-testid="city-source-brand-comparison">
            {[[overview.cityNetworkComparison.a_id,overview.cityNetworkComparison.a_name,overview.cityNetworkComparison.a_technologies],
              [overview.cityNetworkComparison.b_id,overview.cityNetworkComparison.b_name,overview.cityNetworkComparison.b_technologies]].map(([id,name,techs])=>(
              <Link key={id} to={isProviderCityIndexEligible(cityBrands[id]) ? `${path}/${id}` : `/providers/${id}`} className="rounded-lg border-2 border-line bg-white p-5 hover:border-electric">
                <h3 className="font-display text-xl font-bold text-ink">{name}</h3>
                <p className="mt-2 text-sm text-slate">Reported connection types: {techs.map(t=>t.replaceAll("_"," ")).join(", ")}</p>
                <span className="fin-link mt-3 block text-sm">{isProviderCityIndexEligible(cityBrands[id]) ? `Review this provider in ${overview.city}` : 'View provider overview'} →</span>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate">Source: FCC {overview.cityNetworkComparison.source_period} network reporting. Both brands appear in {overview.cityNetworkComparison.shared_reported_zip_count} of the same city-associated ZIP areas.</p>
        </Section>
      )}
      {kind === "city" && !cityContent && !overview.geo18Comparison && !overview.cityNetworkComparison && overview.cityLocalChoice && (
        <Section id="city-local-choice" eyebrow="Local internet comparison" title={`How internet options differ across ${overview.city} ZIP codes`}
          lede={overview.cityLocalChoice.kind === 'wired_choice_count'
            ? `The number of wired internet networks reported in different parts of ${overview.city} isn't the same.`
            : `See how reported ${overview.cityLocalChoice.metric} coverage compares in two ${overview.city} ZIP areas.`}>
          <div className="grid gap-4 sm:grid-cols-2" data-testid="city-original-local-comparison">
            {[[overview.cityLocalChoice.lower, 'ZIP with lower reported coverage'], [overview.cityLocalChoice.higher, 'ZIP with higher reported coverage']].map(([row, label]) => (
              <Link key={row.zip} to={`/zip/${row.zip}`} className="rounded-lg border-2 border-line bg-white p-5 hover:border-electric">
                <p className="text-xs font-semibold text-dim">{label} · {row.zip}</p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">{overview.cityLocalChoice.kind === 'wired_choice_count'
                  ? Number(row.value).toLocaleString() : `${Number(row.value).toFixed(1)}%`}</p>
                <p className="mt-2 text-sm text-slate">{overview.cityLocalChoice.kind === 'wired_choice_count'
                  ? 'Wired internet networks reported' : `${overview.cityLocalChoice.metric} coverage reported in this ZIP area`}</p>
                <span className="fin-link mt-3 block text-sm">Explore internet plans →</span>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate">Source: FCC network reports · {overview.cityLocalChoice.source_period}.</p>
        </Section>
      )}
      {kind === "city" && !cityContent && overview.cityZipNetworkSnapshot?.length > 1 && (
        <Section id="city-zip-network-snapshot" eyebrow="Compare ZIP areas" title={`Where internet network options differ around ${overview.city}`}
          lede="Compare the network reach reported for individual ZIP areas, then see plans for your address.">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="city-unique-zip-network-details">
            {overview.cityZipNetworkSnapshot.map(item => <Link to={`/zip/${item.zip}`} key={item.zip} className="rounded-lg border border-line bg-white p-4 hover:border-electric">
              <h3 className="text-sm font-bold text-ink">ZIP {item.zip}</h3>
              <p className="mt-1 font-display text-2xl font-extrabold">{item.reported_pct.toFixed(1)}%</p>
              <p className="mt-1 text-sm text-slate">{item.provider} · {item.network_type.replace(/_/g," ")} · {Number(item.reported_locations).toLocaleString()} reported locations</p>
              <span className="fin-link mt-2 inline-block text-sm">Compare plans in {item.zip} →</span>
            </Link>)}
          </div>
        </Section>
      )}
      {overview.marketIntelligence && (kind !== "city" || !cityContent) && (
        <Section id="area-research" eyebrow="Local details" title={`How internet options vary across ${place}`} lede={overview.marketIntelligence.sourceNote}>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border-2 border-line bg-white p-5"><p className="text-xs text-dim">ZIP codes</p><p className="mt-1 text-3xl font-bold text-ink">{overview.marketIntelligence.zipMarketCount?.toLocaleString()}</p></div>
            <div className="rounded-lg border-2 border-line bg-white p-5"><p className="text-xs text-dim">Locations with provider information</p><p className="mt-1 text-3xl font-bold text-ink">{overview.marketIntelligence.directEvidenceZipCount?.toLocaleString()}</p></div>
            <div className="rounded-lg border-2 border-line bg-white p-5"><p className="text-xs text-dim">Areas with detailed research</p><p className="mt-1 text-3xl font-bold text-ink">{overview.marketIntelligence.researchZipCount?.toLocaleString()}</p></div>
          </div>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {(overview.marketIntelligence.exampleLocalFindings || []).slice(0, 6).map((f) => <li key={f.zip} className="rounded-lg border-2 border-line bg-white p-5"><p className="font-mono text-xs text-electric">{f.zip} · {f.areaLabel}</p><p className="mt-1 font-semibold text-ink">{f.headline}</p><Link className="fin-link mt-2 inline-block" to={`/zip/${f.zip}`}>Explore the local report</Link></li>)}
          </ul>
        </Section>
      )}
      <LocalShoppingFaq place={place} providersCount={kind === "city" && cityPrograms.length ? cityPrograms.length : shopperBrands.length} zipCount={censusGuide?.newOverview ? undefined : overview.zips.length}
        onRequest={() => chooseLocal({id:'',name:'Not sure yet'},'')} />
      {kind === "state" && approvedStateCities.length > 0 && (
        <Section id="cities" eyebrow="City navigation" title={`Explore local markets in ${overview.stateName}`} tone="mist">
          <ul className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">{approvedStateCities.slice(0,24).map((c) => <li key={c.slug}><Link to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="flex justify-between rounded-md border-2 border-line bg-white px-4 py-3 font-semibold text-ink hover:border-electric" data-testid={`state-city-${c.slug}`}>{c.city}<span className="fin-mono-num text-sm text-dim">{c.zipCount}</span></Link></li>)}</ul>
          {approvedStateCities.length > 24 && <details className="mt-5 rounded-md border border-line bg-white p-3" data-testid="state-more-approved-city-links"><summary className="cursor-pointer text-sm font-semibold text-electric-deep">More local city reports ({approvedStateCities.length - 24})</summary><ul className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">{approvedStateCities.slice(24).map(c => <li key={c.slug}><Link to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="block rounded border border-line p-2 text-sm font-semibold text-ink hover:border-electric">{c.city}</Link></li>)}</ul></details>}
        </Section>
      )}
      </div>
      <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(r=>({...r,open}))}
        provider={request.brand?.name||''} providerId={request.brand?.id||''}
        state={overview.state} city={kind==='city'?overview.city:''}
        zip={cityCheckoutZip(kind, selectedZip, overview.zips)}
        offer={request.brand?.id ? regionalRequestOffer(request.brand.id,request.brand.name,getProviderPlanExamples(request.brand.id,overview.state,request.brand.technology)
            .filter(p=>!request.brand.programId || p.programId===request.brand.programId),{programIds:[request.brand.programId],technologies:[request.brand.technology].filter(Boolean),zips:kind==='city'?(request.brand.matchedZips|| (selectedZip?[selectedZip]:localShoppingZips)):[]}) : null}
        initialPlanId={request.planId}/>
    </>
  );
}

export function StatePage() {
  const { state } = useParams();
  const st = state.toUpperCase();
  const res = useResource(loaders.state(st));
  if (!US_STATES[st]) return <div className="fin-container py-20"><EmptyState title="Unknown state." testId="state-unknown" /></div>;
  if (res.status !== "success") return <Loading />;
  return <AreaView overview={res.data.overview} registry={res.data.registry} consumerBrands={res.data.consumerBrands} approvedCitySlugs={res.data.approvedCitySlugs} approvedProviderStateBrands={res.data.approvedProviderStateBrands} stateBrandZipCounts={res.data.stateBrandZipCounts} stateCityDirectory={res.data.stateCityDirectory} peerLinks={res.data.peerLinks} kind="state" />;
}

export function CityPage({localGuide=false}={}) {
  const { state, city, topic } = useParams();
  const guideTopic=localGuide?topic:'';
  const res = useResource(loaders.city(state.toUpperCase(), city));
  if (res.status !== "success") return <Loading />;
  if (!res.data.overview) return <div className="fin-container py-20"><EmptyState title={`No markets found for this city in ${stateName(state)}.`} testId="city-not-found" /></div>;
  if(localGuide&&(!guideTopic||!localGuidePath(state,city,guideTopic)))return <div className="fin-container py-20"><EmptyState title="Local shopping guide not found." /></div>;
  return <AreaView key={`${state}/${city}/${guideTopic}`} localGuide={guideTopic} overview={res.data.overview} registry={res.data.registry} cityBrands={res.data.cityBrands} partnerCityEvidence={res.data.partnerCityEvidence} cityContent={res.data.cityContent} namedAreas={res.data.namedAreas||[]} zipDeepDive={res.data.zipDeepDive} censusGuide={res.data.censusGuide} citySupplement={res.data.citySupplement} localNetworkRows={res.data.localNetworkRows} localShoppingZips={res.data.localShoppingZips} peerLinks={res.data.peerLinks} kind="city" />;
}

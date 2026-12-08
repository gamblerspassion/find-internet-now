import { providerAreaShoppingMeta } from '@/content/commercialMetadata.mjs';
import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowRight, Wifi } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Loading, EmptyState, Section } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import {canonicalNavigation} from "@/seo/approvedNavigation.mjs";
import { ProviderMark, TechTag, fmtMbps } from "@/components/providers/ProviderMark";
import { LocationSearch } from "@/components/search/LocationSearch";
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { OnlineRequestDialog } from "@/components/checkout/DeferredRequestDialog";
import { Seo, ld } from "@/seo/Seo";
import { isProviderCityIndexEligible } from "@/seo/indexEligibility";
import { stateName } from "@/config/states";
import { localProviderAnswer, providerCityEvidenceInsight, providerCityDifferenceSampleQuality, providerCityDisplayName } from "@/content/providerCityContent";
import { localProviderMetaDescription } from "@/content/localEditorialIntro.mjs";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { StaticShoppingMap } from "@/components/map/static/StaticShoppingMap";
import { selectCityPartnerPrograms } from "@/content/cityPartnerPrograms.mjs";
import { getProgramById } from "@/data/commercial/partnerCatalog.mjs";
import { PartnerCheckoutLink } from "@/components/providers/PartnerCheckoutLink";
import { RegionalProviderMetrics, RegionalProviderPlans } from "@/components/providers/RegionalProviderShopping";
import { scopedPublishedPlans } from "@/content/providerCommercePresentation.mjs";
import { LocalShoppingFaq, localShoppingFaqData } from "@/components/providers/LocalOfferCards";
import { regionalRequestOffer, getProviderPlanExamples } from "@/content/providerPlans.mjs";

/** One city/provider shopping route, created only from explicit brand-to-network identity links. */
export default function ProviderCityPage() {
  const { state, city, brand } = useParams();
  const data = useResource(loaders.providerCity(state.toUpperCase(), city, brand));
  const [open, setOpen] = useState(false);
  const [selectedPlanId,setSelectedPlanId]=useState('');
  const choose=(_,planId='')=>{setSelectedPlanId(planId);setOpen(true);};
  const [zipLimit, setZipLimit] = useState(36);
  if (data.status === "loading") return <Loading />;
  if (data.status !== "success" || !data.data.record)
    return <div className="fin-container py-20"><Seo title="Local provider not found" path={`/internet/${state}/${city}/${brand}`} description="This provider does not have a documented local network profile for this city." noindex /><EmptyState title="We couldn't find a local provider profile for this city." body="Search your ZIP code to compare providers near your home." testId="provider-city-missing" /><div className="mt-6 max-w-xl"><LocationSearch variant="compact" /></div></div>;
  const { record: r, profile, partnerCityPrograms = [], eligibleAlternativeBrandIds = [] } = data.data;
  const eligibleAlternativeSet = new Set(eligibleAlternativeBrandIds);
  const path = `/internet/${state}/${city}/${brand}`;
  const displayCity = providerCityDisplayName(r.city);
  const displayRecord = displayCity===r.city ? r : {...r,city:displayCity};
  const area = `${displayCity}, ${r.state}`;
  const cityPath = `/internet/${state}/${city}`;
  const stateProviderPath=canonicalNavigation.providerState(r.brand_id,state);
  const crumbs = [{ label: "Home", href: "/" }, { label: stateName(r.state), href: `/internet/${state}` }, { label: displayCity, href: cityPath }, { label: r.brand_name, href: path }];
  const zips = r.reported_zips || [];
  const types = r.technologies || [];
  const localPrograms = selectCityPartnerPrograms({[r.brand_id]:partnerCityPrograms},zips,r.state);
  const localProgram = localPrograms[0];
  const partnerProgram = getProgramById(localProgram?.id);
  const localCandidateZips = localProgram?.zips || [];
  const maxDown = r.max_reported_download_mbps;
  const variation = r.local_zip_difference || null;
  const variationQuality = providerCityDifferenceSampleQuality(r);
  const localAnswer = localProviderAnswer(displayRecord);
  const evidenceInsight = providerCityEvidenceInsight(displayRecord);
  const examplePlans=localPrograms.length ? localPrograms.flatMap(program=>getProviderPlanExamples(r.brand_id,r.state,program.technology).filter(p=>p.programId===program.id)) : getProviderPlanExamples(r.brand_id,r.state);
  const displayPlans=scopedPublishedPlans(examplePlans,{brandId:r.brand_id,technologies:types}).filter(p=>!localPrograms.length||localPrograms.some(program=>program.id===p.programId&&scopedPublishedPlans([p],{brandId:r.brand_id,technologies:[program.technology].filter(Boolean)}).length));
  const offer=regionalRequestOffer(r.brand_id,r.brand_name,displayPlans,{programIds:localPrograms.map(p=>p.id),technologies:types,zips});
  const faqs=localShoppingFaqData(area,r.brand_name);
  return <>
    <Seo shopping={localPrograms.length?providerAreaShoppingMeta(r.brand_name,area,localPrograms,r.state):null} title={`${r.brand_name} Internet in ${area} — Coverage & Availability`}
      description={localProviderMetaDescription(displayRecord)}
      path={path} noindex={!isProviderCityIndexEligible(r)} jsonLd={[ld.breadcrumbs(crumbs),ld.faq(faqs)]} />
    <section className="fin-provider-city-hero fin-map-hero fin-regional-buy-first" style={providerBrandCssVars(r.brand_id)} data-testid="provider-city-hero">
      <div className="fin-map-hero-header min-w-0">
          <div className="fin-city-hero-heading-row fin-map-hero-heading-row"><Breadcrumbs items={crumbs} /><MapHeroLocationSearch testId="provider-city-hero-change-location"><LocationSearch variant="compact" placeholder="City, neighborhood, ZIP or address" buttonLabel="Search" testPrefix="provider-city-search" preferredProvider={r.brand_id} preferredProviderName={r.brand_name} preferredState={r.state} /></MapHeroLocationSearch></div>
          <div className="fin-provider-display-logo mt-3 flex items-center gap-3"><ProviderMark profile={profile} name={r.brand_name} size="lg" /><p className="fin-eyebrow">Internet options in {area}</p></div>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">{r.brand_name} Internet in {area}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate">{localAnswer || `Check ${r.brand_name} service at your address and compare the internet options available in ${displayCity}.`}</p>
      <a className="fin-mobile-coverage-link" href="#local-coverage-map">View local map ↓</a>
        </div>
          <div className="fin-map-hero-shopping min-w-0" data-testid="provider-city-shopping-panel">
          <CommissionDisclosure/>
          <RegionalProviderPlans compact state={r.state} profile={profile||{id:r.brand_id,name:r.brand_name}} place={area} plans={displayPlans} onChoose={choose} id="city-provider-plans" program={partnerProgram} directCheckout={localCandidateZips.length>0}/>
          <RegionalProviderMetrics plans={displayPlans} zipCount={r.reported_zip_count} technologies={types} priceTestId="provider-city-starting-price"/>
          <div className="mt-4 flex flex-wrap gap-2">
            {partnerProgram?.id === "starlink" && localCandidateZips.length ? <PartnerCheckoutLink program={partnerProgram} className="fin-btn-primary fin-btn-lg">Order Starlink</PartnerCheckoutLink> : <button type="button" className="fin-btn-primary fin-btn-lg" onClick={() => choose(null,'')} data-testid="provider-city-check">Request {r.brand_name} Service <ArrowRight className="h-4 w-4" /></button>}
            <Link className="fin-btn-secondary" to={cityPath}>Compare other providers</Link>
          </div>
        <p className="mt-2 text-xs text-slate">{r.reported_zip_count} ZIP areas · {maxDown ? `Up to ${fmtMbps(maxDown)} reported` : "Check available speeds"}</p>
      </div>
      <div id="local-coverage-map" className="fin-map-hero-map relative min-h-0" data-testid="provider-city-map-region">
            <StaticShoppingMap state={r.state} citySlug={city} displayName={area} testId="provider-city-signal-map" />
          </div>
    </section>
    <Section id="local-coverage" eyebrow="Local availability" title={`Where ${r.brand_name} is reported around ${displayCity}`}
      lede={`Our network records include ${r.brand_name} in ${zips.length} ZIP areas associated with ${displayCity}. Your specific address may have different choices.`}>
      <div className="grid gap-7 lg:grid-cols-[1fr_300px]">
        <div>
          <h3 className="mb-4 font-display text-xl font-bold text-ink">Explore ZIP areas</h3>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5" data-testid="provider-city-zip-links">
            {zips.map((z,i) => <Link data-fin-disclosure-item="" hidden={i>=zipLimit} key={z} to={`/zip/${z}?provider=${encodeURIComponent(r.brand_id)}`} className="flex items-center justify-between rounded-md border border-line bg-white px-2.5 py-2 text-sm font-semibold text-ink hover:border-electric"><span>{z}</span><ArrowRight className="h-4 w-4 text-electric" /></Link>)}
          </div>
          {zips.length > zipLimit && <button type="button" className="fin-btn-secondary mt-4" onClick={() => setZipLimit(n => Math.min(zips.length, n+72))}>Show more ZIP areas ({zips.length.toLocaleString()} total)</button>}
        </div>
        <div className="rounded-lg border-2 border-line bg-ice p-5">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-ink"><Wifi className="h-5 w-5" /> Connection options</h3>
          <div className="mt-4 flex flex-wrap gap-2">{types.map(t=><TechTag key={t} tech={t} />)}</div>
          {r.service_note && <p className="mt-4 text-sm text-slate">{r.service_note}</p>}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2"><Link className="fin-link inline-flex items-center gap-1 text-sm" to={`/providers/${r.brand_id}`} data-testid="provider-city-national-guide">Explore {r.brand_name} plans and coverage <ArrowRight className="h-4 w-4" /></Link>{stateProviderPath&&<Link className="fin-link inline-flex items-center gap-1 text-sm" to={stateProviderPath} data-testid="provider-city-state-guide">{r.brand_name} coverage in {stateName(r.state)} <ArrowRight className="h-4 w-4" /></Link>}</div>
          {partnerProgram?.id === "starlink" && localCandidateZips.length ? <PartnerCheckoutLink program={partnerProgram} className="fin-btn-primary mt-5 inline-flex w-full justify-center">Check on Starlink</PartnerCheckoutLink> : <button type="button" className="fin-btn-primary mt-5 w-full" onClick={() => choose(null,'')}>Check {r.brand_name}</button>}
        </div>
      </div>
    </Section>
    {variation && <Section id="local-differences" eyebrow="What changes across town" title={`Why ${r.brand_name} options can differ by ZIP`}>
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-lg border-2 border-ink bg-white p-6">
          {variationQuality?.limited ? (
          <div data-testid="provider-city-sparse-variation-context">
            <p className="text-base leading-relaxed text-slate">FCC {variation.source_period} records show {r.brand_name} {variation.technology.replace(/_/g," ")} networks in ZIP {variation.higher_zip} and ZIP {variation.lower_zip}. Explore the reported network-location counts in each ZIP.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[[variation.higher_zip, variationQuality.counts.higher], [variation.lower_zip, variationQuality.counts.lower]].map(([zip, sample]) => <Link key={zip} to={`/zip/${zip}?provider=${encodeURIComponent(r.brand_id)}`} className="rounded-lg border border-line p-3 hover:border-electric"><p className="font-semibold text-ink">ZIP {zip}</p><p className="mt-1 text-sm text-slate">{Number(sample.reported_locations).toLocaleString()} of {Number(sample.source_location_universe).toLocaleString()} FCC source locations</p><span className="fin-link mt-2 block text-sm">Explore this ZIP</span></Link>)}
            </div>
            <p className="mt-4 text-xs text-dim">Review the local ZIP reports and explore plans above.</p>
          </div>
          ) : (<>
          <p className="text-base leading-relaxed text-slate">In the {variation.source_period} network reports, {r.brand_name}'s {variation.technology.replace(/_/g," ")} footprint differs between two ZIP areas associated with {r.city}. Compare the reported figures for both ZIP areas below.</p>
          <div className="mt-6 grid grid-cols-2 gap-4" data-testid="provider-city-original-comparison">
            <Link to={`/zip/${variation.higher_zip}?provider=${encodeURIComponent(r.brand_id)}`} className="rounded-lg border-2 border-line p-4 hover:border-electric"><p className="text-sm font-semibold text-dim">ZIP {variation.higher_zip}</p><p className="mt-1 font-display text-3xl font-bold text-ink">{variation.higher_pct}%</p><span className="fin-link mt-2 block text-sm">Explore this ZIP</span></Link>
            <Link to={`/zip/${variation.lower_zip}?provider=${encodeURIComponent(r.brand_id)}`} className="rounded-lg border-2 border-line p-4 hover:border-electric"><p className="text-sm font-semibold text-dim">ZIP {variation.lower_zip}</p><p className="mt-1 font-display text-3xl font-bold text-ink">{variation.lower_pct}%</p><span className="fin-link mt-2 block text-sm">Explore this ZIP</span></Link>
          </div>
          <p className="mt-4 text-xs text-dim">Source: FCC broadband network data by ZIP area.</p>
          </>)}
        </div>
        <div className="rounded-lg bg-ice p-6"><h3 className="font-display text-xl font-bold text-ink">Check your exact address</h3><p className="mt-3 text-sm text-slate">Explore the next step for this provider.</p><button type="button" onClick={()=>choose(null,'')} className="fin-btn-primary mt-5">Request Service <ArrowRight className="h-4 w-4" /></button></div>
      </div>
    </Section>}
    {r.local_coverage_examples?.length >= 2 && <Section id="zip-by-zip-reported-coverage" eyebrow="Compare local areas" title={`${r.brand_name} coverage across ZIP areas near ${displayCity}`} lede={evidenceInsight ? "Explore the provider’s reported network footprint in ZIP areas around the city." : "Compare local ZIP areas with stronger and weaker reach in reported network footprints."}>
      {evidenceInsight && <div className="mb-4 rounded-lg border border-line bg-ice p-4" data-testid="provider-city-evidence-insight">
        <p className="text-sm leading-relaxed text-ink">{evidenceInsight.insight}</p>
        {evidenceInsight.sparseNote && <p className="mt-2 text-xs text-slate" data-testid="provider-city-sparse-source-warning">{evidenceInsight.sparseNote}</p>}
      </div>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="provider-city-local-coverage-examples">
        {r.local_coverage_examples.map(entry => <Link key={entry.zip} to={`/zip/${entry.zip}?provider=${encodeURIComponent(r.brand_id)}`} className="rounded-lg border border-line bg-white p-4 hover:border-electric">
          <p className="text-sm font-bold text-ink">ZIP {entry.zip}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-ink">{Number(entry.reported_footprint_pct)>0 && Number(entry.reported_footprint_pct)<0.05 ? '<0.1%' : `${Number(entry.reported_footprint_pct).toFixed(1)}%`}</p>
          <p className="mt-1 text-xs font-semibold text-dim">Reported ZIP-area footprint</p>
          <p className="text-xs text-slate">{String(entry.technology).replace(/_/g," ")} · {Number(entry.reported_locations).toLocaleString()}{Number(entry.reported_location_universe)>0 ? ` of ${Number(entry.reported_location_universe).toLocaleString()}` : ''} FCC-reported locations · Source {entry.source_period}</p>
          {(Number(entry.reported_locations)<10 || Number(entry.reported_location_universe)<100) && <p className="mt-2 text-xs font-semibold text-slate" data-testid="provider-city-limited-location-count">FCC source location count</p>}
          <span className="fin-link mt-2 inline-block text-sm">Compare internet in {entry.zip} →</span>
        </Link>)}
      </div>
    </Section>}
    {(variation || types.length > 1) && <div className="fin-container pb-5" data-testid="provider-city-research-link">
      <Link className="fin-link text-sm" to={variation ? "/research/broadband-differences-across-neighboring-zips" : "/research/fiber-vs-cable-zip-footprint-comparison"}>See the original research behind local network differences →</Link>
    </div>}
    {r.alternatives?.length > 0 && <Section id="alternatives" eyebrow="Compare providers" title={`Other internet options to check in ${displayCity}`} tone="mist" lede="Explore other internet providers with reported networks around the city.">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {r.alternatives.slice(0,6).map(a=>{const local=eligibleAlternativeSet.has(a.brand_id);return <Link key={a.brand_id} to={local ? `/internet/${state}/${city}/${a.brand_id}` : `/providers/${a.brand_id}`} className="rounded-lg border border-line bg-white p-3 transition-colors hover:border-electric" data-testid={`provider-city-alternative-${a.brand_id}`}><div className="flex items-center gap-3"><ProviderMark profile={{id:a.brand_id,name:a.name}} size="md"/><h3 className="font-display text-base font-bold text-ink">{a.name}</h3></div><p className="mt-2 text-sm text-slate">Reported in {a.reported_zip_count} ZIP areas</p><div className="mt-3 flex flex-wrap gap-1.5">{a.technologies.map(t=><TechTag key={t} tech={t} />)}</div><span className="fin-link mt-4 inline-flex items-center gap-1">{local ? 'View local options' : 'View provider overview'} <ArrowRight className="h-4 w-4" /></span></Link>})}
      </div>
    </Section>}
    <LocalShoppingFaq place={area} provider={r.brand_name} providersCount={1} zipCount={zips.length} onRequest={()=>choose(null,'')} />
    <Section id="choose" eyebrow="Next step" title={`Check ${r.brand_name} service at your home`}>
      <div className="rounded-lg border-2 border-ink bg-white p-6 sm:flex sm:items-center sm:justify-between sm:gap-6"><p className="max-w-xl text-slate">Enter your street address to request a service check. We'll confirm the next steps by email. This does not place an order.</p><button type="button" onClick={()=>choose(null,'')} className="fin-btn-primary mt-5 shrink-0 sm:mt-0" data-testid="provider-city-bottom-check">Request Service <ArrowRight className="h-4 w-4" /></button></div>
    </Section>
    <OnlineRequestDialog open={open} onOpenChange={setOpen} provider={r.brand_name} providerId={r.brand_id} state={r.state} city={r.city} eligibleZips={zips} operatorIds={r.operator_ids} offer={offer} initialPlanId={selectedPlanId} />
  </>;
}

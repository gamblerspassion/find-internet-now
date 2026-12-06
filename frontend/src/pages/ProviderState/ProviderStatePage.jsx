import { providerShoppingMeta } from '@/content/commercialMetadata.mjs';
import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useResource } from '@/hooks/useResource';
import { loaders } from '@/data/routeLoaders';
import { Loading, EmptyState, Section } from '@/components/layout/Primitives';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { LocationSearch } from '@/components/search/LocationSearch';
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { ProviderMark, TechTag } from '@/components/providers/ProviderMark';
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { StaticShoppingMap } from '@/components/map/static/StaticShoppingMap';
import { Seo, ld } from '@/seo/Seo';
import { isProviderStateIndexEligible } from '@/seo/indexEligibility';
import { stateName } from '@/config/states';
import { getProviderPlanExamples, regionalRequestOffer } from '@/content/providerPlans.mjs';
import { OnlineRequestDialog } from '@/components/checkout/DeferredRequestDialog';
import { RegionalProviderMetrics, RegionalProviderPlans } from "@/components/providers/RegionalProviderShopping";
import { scopedPublishedPlans } from "@/content/providerCommercePresentation.mjs";
import { LocalShoppingFaq, localShoppingFaqData } from '@/components/providers/LocalOfferCards';
import { providerStateEvidenceMeta, providerStateEvidenceIntro } from '@/content/nationalPageFamilyContent.mjs';
import { providerStateCityLink } from '@/content/providerStateCityLink.mjs';

/** Provider by state: direct-source geographic research, not a statewide offer. */
export default function ProviderStatePage() {
  const { providerId, state } = useParams();
  const { status, data } = useResource(loaders.providerState(providerId, state));
  const [cityLimit, setCityLimit] = useState(24);
  const [request,setRequest]=useState({open:false,planId:''});
  const path = `/providers/${providerId}/${state}`;
  if (status === 'loading') return <Loading />;
  const record=data?.record, profile=data?.profile;
  if (status!=='success' || !record || !profile)
    return <div className="fin-container py-16"><Seo title="Provider state guide not available" description="Search a ZIP code to see local internet network reports." path={path} noindex /><EmptyState title="No supported provider-state guide for this location." body="Try a ZIP code to see available local comparisons." /><LocationSearch variant="compact" /></div>;
  const area=stateName(record.state), provider=record.brand_name;
  const crumbs=[{label:'Home',href:'/'},{label:'Providers',href:'/providers'},{label:provider,href:`/providers/${providerId}`},{label:area,href:path}];
  const isIndexCandidate=record.seo_publication_approved===true && isProviderStateIndexEligible(record,profile);
  const reliableZipVariations=(record.within_city_variations||[]).filter(v=>v.sample_status==='supported');
  const planExamples=getProviderPlanExamples(record.brand_id,record.state);
  const displayPlans=scopedPublishedPlans(planExamples,{brandId:record.brand_id,technologies:record.technologies});
  const offer=regionalRequestOffer(record.brand_id,provider,displayPlans,{technologies:record.technologies});
  const choose=(_,planId='')=>setRequest({open:true,planId});
  const faqs=localShoppingFaqData(area,provider);
  return <>
    <Seo shopping={displayPlans.some(p=>p.sourceType==="PROVIDER_PUBLISHED_OFFER"&&!p.isHistoricalExample)?providerShoppingMeta(provider,displayPlans,area):null} title={`${provider} Internet in ${area} — Cities & Availability`}
      description={providerStateEvidenceMeta(record,area)}
      path={path} noindex={!isIndexCandidate} jsonLd={[ld.breadcrumbs(crumbs),ld.faq(faqs)]}/>
    <section className="fin-provider-state-hero fin-map-hero fin-regional-buy-first" style={providerBrandCssVars(record.brand_id)} data-testid="provider-state-hero">
      <div className="fin-map-hero-header min-w-0">
          <div className="fin-city-hero-heading-row fin-map-hero-heading-row"><Breadcrumbs items={crumbs}/><MapHeroLocationSearch id="provider-state-location-search" testId="provider-state-hero-change-location"><LocationSearch variant="compact" placeholder="City, neighborhood, ZIP or address" buttonLabel="Search" testPrefix="provider-state-search" preferredProvider={record.brand_id} preferredProviderName={provider} preferredState={record.state} /></MapHeroLocationSearch></div>
          <div className="fin-provider-display-logo mt-4 flex items-center gap-3"><ProviderMark profile={profile} size="lg"/><p className="fin-eyebrow">Internet options in {area}</p></div>
          <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">{provider} Internet in {area}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate" data-testid="provider-state-source-intro">{providerStateEvidenceIntro(record,area)}</p>
      <a className="fin-mobile-coverage-link" href="#local-coverage-map">View local map ↓</a>
        </div>
        <div className="fin-map-hero-shopping min-w-0">
          <CommissionDisclosure/>
          <RegionalProviderPlans compact state={record.state} profile={profile} place={area} plans={displayPlans} onChoose={choose} id="state-plan-options"/>
          <RegionalProviderMetrics plans={displayPlans} zipCount={record.reported_zip_count} technologies={record.technologies} priceTestId="provider-state-starting-price"/>
          <div className="mt-4" data-testid="provider-state-address-search"><button type="button" className="fin-btn-primary" onClick={()=>choose(null,'')}>Request {provider} Service</button></div>
          {isIndexCandidate && reliableZipVariations[0] && <div className="mt-3 rounded-md border-l-4 border-electric bg-white px-4 py-3 text-sm" data-testid="provider-state-evidence-above-fold">
            <strong>Measured local difference:</strong> In {reliableZipVariations[0].city}, reported {reliableZipVariations[0].technology.replaceAll('_',' ')} coverage differs between ZIP {reliableZipVariations[0].higher_zip} ({reliableZipVariations[0].higher_pct}%) and ZIP {reliableZipVariations[0].lower_zip} ({reliableZipVariations[0].lower_pct}%).
            <p className="mt-1 text-xs text-slate">FCC {reliableZipVariations[0].source_period} ZIP-area observations, not household availability.</p>
          </div>}
          <Link className="fin-link mt-4 inline-flex items-center gap-1 text-sm" to={`/internet/${state}`}>Explore all reported internet networks in {area} <ArrowRight className="h-4 w-4"/></Link>
      </div>
      <div id="local-coverage-map" className="fin-map-hero-map relative min-h-0" data-testid="provider-state-map-region"><StaticShoppingMap state={record.state} displayName={area} testId="provider-state-signal-map" /></div>
    </section>
    {isIndexCandidate && record.multi_city_source_evidence?.length>=2 && <Section id="regional-reported-zip-evidence"
      eyebrow="Statewide comparison from local reports" title={`How ${provider} network reports vary across ${area}`}
      lede="These are two ZIP-area examples from separate city areas with documented FCC locations. They are not household availability or statewide coverage percentages.">
      <div className="grid gap-4 md:grid-cols-2" data-testid="provider-state-multi-city-evidence">
        {record.multi_city_source_evidence.slice(0,2).map(e=><div key={`${e.city_slug}-${e.zip}`} className="rounded-lg border-2 border-line bg-white p-5">
          <h3 className="font-display text-xl font-bold text-ink">{e.city}</h3>
          <p className="mt-1 text-sm text-slate">ZIP {e.zip} · {e.technology.replaceAll('_',' ')} network report</p>
          <p className="mt-3 font-display text-2xl font-bold text-ink">{Number(e.reported_footprint_pct).toFixed(1)}%</p>
          <p className="mt-1 text-xs text-slate">{Number(e.reported_locations).toLocaleString()} of {Number(e.reported_location_universe).toLocaleString()} reported locations in this ZIP area.</p>
          <Link to={`/zip/${e.zip}`} className="fin-link mt-3 inline-flex items-center gap-1 text-sm">Explore ZIP {e.zip} <ArrowRight className="h-4 w-4"/></Link>
        </div>)}
      </div>
      <p className="mt-3 text-xs text-slate">FCC network reporting period: {record.source_period}.</p>
    </Section>}
    {isIndexCandidate && record.multi_city_evidence_case==='multiple_city_network_overlaps' && record.multi_city_overlap_evidence?.length>=2 && <Section
      id="multi-city-network-options" eyebrow="Local competition" title={`Other network reports near ${provider} in ${area}`}
      lede="See which network operators report service in the same ZIP areas.">
      <div className="grid gap-4 md:grid-cols-2" data-testid="provider-state-multi-city-overlap">
        {record.multi_city_overlap_evidence.slice(0,2).map(e=><div key={e.city_slug} className="rounded-lg border border-line bg-white p-4">
          <h3 className="font-display text-lg font-bold text-ink">{e.city}</h3>
          <p className="mt-2 text-sm">{e.alternative_name} also has reports in {e.shared_zip_count} ZIP areas associated with this city, including ZIP {e.example_zip}.</p>
          <Link to={`/zip/${e.example_zip}`} className="fin-link mt-3 inline-flex">Compare local internet choices</Link>
        </div>)}
      </div>
    </Section>}
    <Section id="cities" eyebrow="City-level network evidence" title={`Where ${provider} is reported in ${area}`}
      lede="Explore local city reports and internet options across the state.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="provider-state-city-links">
        {record.cities.map((c,i)=>{
          const link=providerStateCityLink(record.state,c.city_slug,providerId,c.shopper_link_kind);
          return <Link data-fin-disclosure-item="" hidden={i>=cityLimit} key={c.city_slug} to={link.href} data-destination-kind={link.kind} className="rounded-lg border border-line bg-white p-4 transition-colors hover:border-electric hover:bg-ice">
            <h3 className="font-display text-lg font-bold text-ink">{c.city} <ArrowRight className="ml-1 inline h-4 w-4 text-electric"/></h3>
            <p className="mt-1 text-sm text-slate">{c.reported_zip_count} associated ZIP areas with a network report</p>
            <p className="mt-2 text-xs font-semibold text-electric-deep">{link.label}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{c.technologies.map(t=><TechTag key={t} tech={t}/>)}</div>
          </Link>;
        })}
      </div>
      {cityLimit<record.cities.length && <button type="button" className="fin-btn-secondary mt-5" onClick={()=>setCityLimit(n=>Math.min(n+48,record.cities.length))}>Show more cities ({record.cities.length.toLocaleString()} total)</button>}
    </Section>
    {reliableZipVariations.length>0 && <Section id="differences" eyebrow="What changes locally" title={`Reported ${provider} coverage can vary within ${area}`}
      lede="Compare FCC-reported network footprints across nearby ZIP areas." tone="mist">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="provider-state-source-comparisons">
        {reliableZipVariations.slice(0,3).map(v=><div key={v.city_slug} className="rounded-lg border-2 border-line bg-white p-5">
          <h3 className="font-display text-xl font-bold text-ink">{v.city}</h3>
          <p className="mt-2 text-sm text-slate">Reported {v.technology.replace(/_/g,' ')} network footprint differs by {v.difference_points.toFixed(1)} percentage points between these ZIP areas.</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link to={`/zip/${v.higher_zip}`} className="rounded-md border border-line p-3 hover:border-electric"><span className="text-xs font-semibold text-dim">ZIP {v.higher_zip}</span><strong className="mt-1 block font-display text-2xl text-ink">{v.higher_pct}%</strong></Link>
            <Link to={`/zip/${v.lower_zip}`} className="rounded-md border border-line p-3 hover:border-electric"><span className="text-xs font-semibold text-dim">ZIP {v.lower_zip}</span><strong className="mt-1 block font-display text-2xl text-ink">{v.lower_pct}%</strong></Link>
          </div>
          <p className="mt-4 text-xs text-dim">Source: FCC {v.source_period}; {v.higher_reported_locations?.toLocaleString()} and {v.lower_reported_locations?.toLocaleString()} provider-reported locations in these ZIP areas. These figures are not retail plan availability.</p>
        </div>)}
      </div>
    </Section>}

    <LocalShoppingFaq place={area} provider={provider} providersCount={1} zipCount={record.reported_zip_count} onRequest={()=>choose(null,'')}/>
    <Section id="next" eyebrow="Next step" title={`Find current ${provider} service in ${area}`}>
      <div className="rounded-lg border-2 border-ink bg-white p-6 sm:flex sm:items-center sm:justify-between sm:gap-6"><p className="max-w-xl text-slate">Choose a ZIP and check your address to see which internet options can actually be ordered. Our network research is only a starting point.</p><button type="button" onClick={() => choose(null,'')} className="fin-btn-primary mt-4 inline-flex shrink-0 items-center gap-2 sm:mt-0" data-testid="provider-state-bottom-check">Request {provider} Service <ArrowRight className="h-4 w-4"/></button></div>
    </Section>
    <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(r=>({...r,open}))}
      provider={provider} providerId={record.brand_id} state={record.state}
      offer={offer} initialPlanId={request.planId}/>
  </>;
}

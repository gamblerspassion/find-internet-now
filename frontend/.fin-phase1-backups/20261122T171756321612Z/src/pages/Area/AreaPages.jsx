import { useParams, Link, useNavigate } from "react-router-dom";
import { MapPinned } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Loading, Section, EmptyState, DemoBadge } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { LocationSearch } from "@/components/search/LocationSearch";
import { RegionalMap } from "@/components/map/RegionalMap";
import { HBarChart } from "@/components/charts/Charts";
import { ProviderMark, TechTag, fmtMbps } from "@/components/providers/ProviderMark";
import { Seo, ld } from "@/seo/Seo";
import { isCityIndexEligible, isProviderCityIndexEligible, isStateIndexEligible } from "@/seo/indexEligibility";
import { stateName, US_STATES } from "@/config/states";
import { useMemo, useState } from "react";
import { partnerBrandRank } from "@/config/providerDisplayOrder";
import { providerPageRequestOffer, getProviderPlanExamples } from "@/content/providerPlans.mjs";
import { OnlineRequestDialog } from "@/components/checkout/OnlineRequestDialog";
import { LocalOfferCards, LocalShoppingFaq, localShoppingFaqData } from "@/components/providers/LocalOfferCards";
import { areaLocalIntro, areaLocalMeta } from "@/content/localEditorialIntro.mjs";
import { selectCityShoppingBrands } from "@/content/cityShoppingBrands.mjs";

function AreaView({ overview, registry, kind, cityBrands = {}, consumerBrands = {}, partnerCityEvidence = {}, approvedCitySlugs = [], approvedProviderStateBrands = [], stateBrandZipCounts = {} }) {
  const navigate = useNavigate();
  const [zipLimit, setZipLimit] = useState(8);
  const [networkLimit, setNetworkLimit] = useState(24);
  const [request, setRequest] = useState({open:false, brand:null, planId:''});
  const place = kind === "city" ? `${overview.city}, ${overview.state}` : overview.stateName;
  const path = kind === "city" ? `/internet/${overview.state.toLowerCase()}/${overview.citySlug}` : `/internet/${overview.state.toLowerCase()}`;
  const crumbs = [{ label: "Home", href: "/" }, { label: overview.stateName, href: `/internet/${overview.state.toLowerCase()}` }, ...(kind === "city" ? [{ label: overview.city, href: path }] : [])];
  const pins = useMemo(() => overview.markets.filter((m) => m.camera.center).map((m) => ({ id: m.zip, center: m.camera.center, label: m.zip, sublabel: m.areaLabel })), [overview]);
  const camera = overview.center ? { center: overview.center, zoom: kind === "city" ? 10 : 6 } : null;
  const total = overview.zips.length || 1;
  const approvedStateCities = kind === "state" ? overview.cities.filter(c => approvedCitySlugs.includes(c.slug)) : [];
  const allMajor = overview.networkRollup.filter((r) => r.technologies.some((t) => ["fiber", "cable", "dsl", "fixed_wireless"].includes(t)));
  const major = allMajor.slice(0, networkLimit);
  // City shopping includes every qualified consumer provider, not only brands
  // with separately indexable local editorial articles. Each link is routed
  // independently: approved local page if available, provider overview otherwise.
  const cityBrandSelection = kind !== 'city' ? {brands: [], mode: 'none'}
    : selectCityShoppingBrands(cityBrands);
  const localRank = id => partnerCityEvidence[id]?.[0]?.rank ?? 1000;
  const localBrands = cityBrandSelection.brands.sort((a,b) =>
    localRank(a.brand_id) - localRank(b.brand_id) ||
    Number(b.technologies.some(t=>t==='fiber'||t==='cable')) - Number(a.technologies.some(t=>t==='fiber'||t==='cable')) ||
    b.reported_zip_count-a.reported_zip_count || a.brand_name.localeCompare(b.brand_name));
  const cityBrandHref = brand => isProviderCityIndexEligible(brand)
    ? `${path}/${brand.brand_id}` : `/providers/${brand.brand_id}`;
  const localBrandFor = operatorId => localBrands.find(b => (b.operator_ids || []).includes(operatorId));
  const stateBrands = Object.entries(consumerBrands).map(([brandId,b]) => {
    const reported = overview.networkRollup.filter(n => (b.operator_ids || []).includes(n.providerId));
    return { brandId, brandName:b.name, reportedZips:stateBrandZipCounts[brandId] ?? 0, operatorId:reported[0]?.providerId, technologies:[...new Set(reported.flatMap(n=>n.technologies))] };
  }).filter(b=>b.reportedZips > 0).sort((a,b)=>partnerBrandRank(a.brandId)-partnerBrandRank(b.brandId) || b.reportedZips-a.reportedZips);
  const shopperBrands = kind === 'city' ? localBrands.map(b=>({
    id:b.brand_id, name:b.brand_name, href:cityBrandHref(b),
    subtitle:`Reported in ${b.reported_zip_count} ZIP areas`,
  })) : stateBrands.map(b=>({
    id:b.brandId, name:b.brandName,
    href:approvedProviderStateBrands.includes(b.brandId)?`/providers/${b.brandId}/${overview.state.toLowerCase()}`:`/providers/${b.brandId}`,
    subtitle:`Reported in ${b.reportedZips} unique ZIP areas`,
  }));
  const chooseLocal = (b,planId='') => setRequest({open:true, brand:b, planId});
  const localFaq = localShoppingFaqData(place);
  const rows = major.map((r) => ({ key: r.providerId, label: `${registry[r.providerId]?.name || r.providerName} · ${r.technologies.join(", ").replace(/_/g, " ")}`, value: Math.round((r.marketCount / total) * 100), unit: "%" }));
  return (
    <>
      <Seo title={`Internet Providers in ${place}`} description={areaLocalMeta(overview, kind)} path={path} jsonLd={[ld.breadcrumbs(crumbs), ld.faq(localFaq)]} noindex={kind === "city" ? !isCityIndexEligible(overview) : !isStateIndexEligible(overview)} />
      <section className="border-b-2 border-ink lg:grid lg:min-h-[540px] lg:grid-cols-[minmax(0,50%)_minmax(0,50%)]" data-testid={`${kind}-hero`}>
        <div className="min-w-0 space-y-3 bg-white px-4 py-5 sm:px-6 lg:border-r-2 lg:border-ink">
          <Breadcrumbs items={crumbs} />
          <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-4xl">Internet providers in {place}</h1>
          <p className="text-sm leading-relaxed text-slate" data-testid={`${kind}-local-editorial-intro`}>{areaLocalIntro(overview, kind)}</p>
          {kind === "state" && isStateIndexEligible(overview) && overview.marketIntelligence?.exampleLocalFindings?.[0] &&
            <div className="mt-3 rounded-md border-l-4 border-electric bg-white px-4 py-3 text-sm" data-testid="state-evidence-above-fold">
              <strong>Local network finding:</strong> {overview.marketIntelligence.exampleLocalFindings[0].headline} in ZIP {overview.marketIntelligence.exampleLocalFindings[0].zip}. <Link className="font-semibold text-electric-deep underline" to={`/zip/${overview.marketIntelligence.exampleLocalFindings[0].zip}`}>Explore the ZIP evidence</Link>.
              <p className="mt-1 text-xs text-slate">Source: FCC provider-reported ZIP-area market evidence; this does not confirm an offer at a particular address.</p>
            </div>}
          {overview.markets.some((m) => m.isFixture) && <DemoBadge />}
          <LocationSearch variant="compact" testPrefix={`${kind}-search`} />
          {kind === "city" && localBrands.length > 0 && <div data-testid="city-shopping-brands" className="border-t border-line pt-3">
            <div className="mb-2 flex items-baseline justify-between gap-2"><h2 className="font-display text-base font-extrabold text-ink">Providers reported in {overview.city}</h2><span className="text-xs text-slate">{localBrands.length} brands</span></div>
            <ul className="grid gap-1.5 sm:grid-cols-2" data-testid="city-brand-links">
              {localBrands.map(b=><li key={b.brand_id}>
                <Link to={cityBrandHref(b)} className="flex items-center gap-2 rounded-md border border-line bg-white px-2.5 py-2 text-ink hover:border-electric hover:bg-ice" data-testid={`city-brand-${b.brand_id}`}>
                  <ProviderMark profile={registry[(b.operator_ids || []).find(id => registry[id])]} name={b.brand_name} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold">{b.brand_name}</span><span className="block text-[11px] text-slate">{b.reported_zip_count} ZIP areas{(() => {const plans=getProviderPlanExamples(b.brand_id);return plans.length ? ` · Listed plan example from $${plans[0].priceMonthly.toFixed(2)}/mo (not address-qualified)` : "";})()}</span></span><span className="text-xs font-semibold text-electric-deep">{isProviderCityIndexEligible(b) ? 'Local details →' : 'Provider overview →'}</span>
                </Link>
              </li>)}
            </ul>
          </div>}
          {kind === "state" && stateBrands.length > 0 && <div className="border-t border-line pt-3" data-testid="state-provider-shortlist">
            <h2 className="mb-2 font-display text-base font-extrabold text-ink">Internet networks in {overview.stateName}</h2>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {stateBrands.slice(0,8).map(b=><li key={b.brandId}><Link to={approvedProviderStateBrands.includes(b.brandId) ? `/providers/${b.brandId}/${overview.state.toLowerCase()}` : `/providers/${b.brandId}`} className="flex items-center gap-2 rounded-md border border-line px-2.5 py-2 hover:border-electric hover:bg-ice" data-testid={`state-provider-${b.brandId}`}>
                <ProviderMark profile={registry[b.operatorId]} name={b.brandName} size="sm" /><span className="min-w-0 flex-1 truncate text-[13px] font-bold">{b.brandName}</span><span className="text-[11px] font-semibold text-slate">{b.reportedZips} unique ZIPs</span>
              </Link></li>)}
            </ul>
          </div>}
          {kind === "state" && approvedStateCities.length > 0 && <div data-testid="state-shopping-cities">
            <h2 className="pt-2 text-sm font-bold uppercase tracking-wider text-ink">Shop internet by city</h2>
            <div className="mt-2 flex flex-wrap gap-2">{approvedStateCities.slice(0,8).map(c=><Link key={c.slug} to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-electric">{c.city}</Link>)}</div>
          </div>}
          {kind === "city" && overview.zips.length > 0 && <details className="border-t border-line pt-2" data-testid="city-zip-directory">
            <summary className="cursor-pointer text-xs font-bold text-electric-deep">Explore all {overview.zips.length} ZIP areas in {overview.city}</summary>
            <ul className="mt-2 grid max-h-44 grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3" data-testid="city-zip-compact-list">
              {overview.zips.map(z=><li key={z.zip}><Link to={`/zip/${z.zip}`} className="block rounded border border-line px-2.5 py-1.5 text-xs font-semibold hover:border-electric" data-testid={`${kind}-zip-${z.zip}`}>{z.zip}</Link></li>)}
            </ul>
          </details>}
        </div>
        <div className="relative h-[280px] min-h-0 border-t-2 border-ink sm:h-[350px] lg:h-auto lg:border-t-0">
          <RegionalMap camera={camera} focus={kind === "city" ? { city: overview.city, state: overview.state } : { state: overview.state }} pins={pins} onPinClick={(p) => navigate(`/zip/${p.id}`)} testId={`${kind}-map`} />
        </div>
      </section>
      <LocalOfferCards place={place} brands={shopperBrands} onChoose={chooseLocal} />
      <Section id="networks" eyebrow="Find providers" title={`Explore internet networks across ${place}`} lede="See how internet networks reach different parts of the area, then choose an offer from the providers above.">
        {rows.length ? <div className="grid gap-8 lg:grid-cols-2"><div className="rounded-lg border-2 border-ink p-6"><HBarChart rows={rows} max={100} testId={`${kind}-network-chart`} /></div>
          <ul className="divide-y divide-line">{major.map((r) => <li key={r.providerId} className="flex items-center gap-3 py-3"><ProviderMark profile={registry[r.providerId]} name={r.providerName} size="sm" />{(() => {
              const mappedCityBrand = kind === "city" ? localBrandFor(r.providerId) : null;
              const mappedStateBrand = kind === "state" ? stateBrands.find(b => b.operatorId === r.providerId || (consumerBrands[b.brandId]?.operator_ids || []).includes(r.providerId)) : null;
              const brand = mappedCityBrand || mappedStateBrand;
              const label = mappedCityBrand?.brand_name || mappedStateBrand?.brandName || registry[r.providerId]?.name || r.providerName;
              return brand ? <Link to={mappedCityBrand ? cityBrandHref(mappedCityBrand) : (approvedProviderStateBrands.includes(mappedStateBrand.brandId) ? `/providers/${mappedStateBrand.brandId}/${overview.state.toLowerCase()}` : `/providers/${mappedStateBrand.brandId}`)} className="flex-1 font-semibold text-ink hover:text-electric">{label}</Link>
                : <span className="flex-1 text-sm text-slate" title="FCC reporting identity; no verified consumer brand mapping">{/^\d{8,12}$/.test(String(r.providerId)) ? "FCC reporting operator" : label} <span className="text-xs">(research only)</span></span>;
            })()}<span className="hidden gap-1 sm:flex">{r.technologies.map((t) => <TechTag key={t} tech={t} />)}</span><span className="fin-mono-num w-20 text-right text-sm text-ink">{fmtMbps(r.maxDownMbps)}</span></li>)}</ul>{allMajor.length>networkLimit && <button type="button" onClick={()=>setNetworkLimit(n=>Math.min(n+50,allMajor.length))} className="fin-btn-secondary mt-4">Show more networks ({allMajor.length.toLocaleString()} listed)</button>}</div>
          : <EmptyState icon={MapPinned} title="No published market records for this area yet." body="ZIP pages appear here as the data release covers this area." testId={`${kind}-empty`} />}
      </Section>
      {kind === "city" && overview.geo18Comparison && (
        <Section id="city-measured-contrast" eyebrow="Local network differences" title={`How reported fiber coverage differs across ${overview.city} ZIP areas`}
          lede="These are two ZIP-area source measurements, not an exact citywide coverage percentage or a guarantee at an address.">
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
          <p className="mt-4 text-xs text-slate">Source: FCC {overview.geo18Comparison.source_period} ZIP-area network records, compared across {overview.geo18Comparison.comparable_direct_zip_count} documented city-associated ZIP areas. Each number is the largest single fiber network footprint for its ZIP; different providers may lead. Coverage reports are not address-level service checks.</p>
        </Section>
      )}
      {kind === "city" && !overview.geo18Comparison && overview.cityNetworkComparison && (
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
          <p className="mt-4 text-xs text-slate">Source: FCC {overview.cityNetworkComparison.source_period} network reporting. Both brands appear in {overview.cityNetworkComparison.shared_reported_zip_count} of the same city-associated ZIP areas; this is not a citywide home-coverage statistic or an address-level service confirmation.</p>
        </Section>
      )}
      {kind === "city" && !overview.geo18Comparison && !overview.cityNetworkComparison && overview.cityLocalChoice && (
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
          <p className="mt-4 text-xs text-slate">Based on provider network reports from {overview.cityLocalChoice.source_period}. Plans and service options depend on your address.</p>
        </Section>
      )}
      {kind === "city" && overview.cityZipNetworkSnapshot?.length > 1 && (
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
      {overview.marketIntelligence && (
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
      <LocalShoppingFaq place={place} providersCount={shopperBrands.length} zipCount={overview.zips.length}
        onRequest={() => chooseLocal({id:'',name:'Not sure yet'},'')} />
      {kind === "state" && approvedStateCities.length > 0 && (
        <Section id="cities" eyebrow="City navigation" title={`Explore local markets in ${overview.stateName}`} tone="mist">
          <ul className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">{approvedStateCities.slice(0,24).map((c) => <li key={c.slug}><Link to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="flex justify-between rounded-md border-2 border-line bg-white px-4 py-3 font-semibold text-ink hover:border-electric" data-testid={`state-city-${c.slug}`}>{c.city}<span className="fin-mono-num text-sm text-dim">{c.zipCount}</span></Link></li>)}</ul>
          {approvedStateCities.length > 24 && <details className="mt-5 rounded-md border border-line bg-white p-3" data-testid="state-more-approved-city-links"><summary className="cursor-pointer text-sm font-semibold text-electric-deep">More local city reports ({approvedStateCities.length - 24})</summary><ul className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">{approvedStateCities.slice(24).map(c => <li key={c.slug}><Link to={`/internet/${overview.state.toLowerCase()}/${c.slug}`} className="block rounded border border-line p-2 text-sm font-semibold text-ink hover:border-electric">{c.city}</Link></li>)}</ul></details>}
        </Section>
      )}
      <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(r=>({...r,open}))}
        provider={request.brand?.name||''} providerId={request.brand?.id||''}
        state={overview.state} city={kind==='city'?overview.city:''}
        offer={request.brand?.id ? providerPageRequestOffer(request.brand.id,request.brand.name,getProviderPlanExamples(request.brand.id)) : null}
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
  return <AreaView overview={res.data.overview} registry={res.data.registry} consumerBrands={res.data.consumerBrands} approvedCitySlugs={res.data.approvedCitySlugs} approvedProviderStateBrands={res.data.approvedProviderStateBrands} stateBrandZipCounts={res.data.stateBrandZipCounts} kind="state" />;
}

export function CityPage() {
  const { state, city } = useParams();
  const res = useResource(loaders.city(state.toUpperCase(), city));
  if (res.status !== "success") return <Loading />;
  if (!res.data.overview) return <div className="fin-container py-20"><EmptyState title={`No markets found for this city in ${stateName(state)}.`} testId="city-not-found" /></div>;
  return <AreaView overview={res.data.overview} registry={res.data.registry} cityBrands={res.data.cityBrands} partnerCityEvidence={res.data.partnerCityEvidence} kind="city" />;
}

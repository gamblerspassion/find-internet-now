import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import {expansionDirectoryPath,serviceLinks,BRAND_EXPANSION_PATHS,expansionPage} from "@/content/providerExpansion.mjs";
import { DIRECTORY_FACETS } from "@/content/providerDirectoryFacets.mjs";
import { US_STATES } from "@/config/states";
import { useParams, Link } from "react-router-dom";
import "../NationalShopping.css";
import { useState } from "react";
import { ArrowRight, ExternalLink } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Loading, Section, EmptyState, DemoBadge } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { LocationSearch } from "@/components/search/LocationSearch";
import { ProviderMark, TechTag, fmtMbps, fmtPct } from "@/components/providers/ProviderMark";
import { Seo, ld } from "@/seo/Seo";
import { isConsumerProviderIndexEligible } from "@/seo/indexEligibility";
import { featuredDirectoryProviders } from "@/content/providerDirectoryMerchandising.mjs";
import { getProgramForBrand } from "@/data/commercial/partnerCatalog.mjs";
import { PartnerCheckoutLink } from "@/components/providers/PartnerCheckoutLink";
import { OnlineRequestDialog } from "@/components/checkout/DeferredRequestDialog";
import { ProviderPlanCards, ProviderBuyingGuide, ProviderComparisons, ProviderFaq } from "@/components/providers/ProviderShoppingSections";
import { groupProviderPlans, providerRetailTechnologies } from "@/content/providerServiceFamilies.mjs";
import { providerBrandCssVars, providerProfilePresentation } from "@/content/providerVisualTheme.mjs";
import { providerShoppingContent } from "@/content/providerShoppingContent.mjs";
import { publishedPlanSummary } from "@/content/providerCommercePresentation.mjs";
import { providerEvidenceMeta } from "@/content/nationalPageFamilyContent.mjs";
import { shoppingPrice } from "@/data/commercial/shoppingPriceCatalog.mjs";
import { getProviderPlanExamples, providerPageRequestOffer, providerPriceHeadline } from "@/content/providerPlans.mjs";

/**
 * Lightweight national directory: one list of established retail provider brands
 * and regional broadband operators with observed fixed-broadband network filings.
 * Entries without a researched consumer profile remain plain list entries rather
 * than linking to thin or held-from-indexing provider pages.
 */
export function ProvidersPage() {
  const res = useResource(loaders.providers());
  const [query,setQuery]=useState(""),[directoryTech,setDirectoryTech]=useState(""),[directoryState,setDirectoryState]=useState(""),[priceMode,setPriceMode]=useState("");
  if (res.status !== "success") return <Loading label="Loading provider directory…" />;

  const providers = res.data?.providers || [];
  const featured = featuredDirectoryProviders(providers);
  const groups = new Map();
  const facets=p=>DIRECTORY_FACETS[p.registryId]||{technologies:p.technologies||[],states:[]};
  const reference=p=>{const expanded=expansionPage(expansionDirectoryPath(p.name));if(expanded&&(!expanded.ready||expanded.transition))return null;return shoppingPrice({providerId:p.registryId,technologies:facets(p).technologies},directoryState,{includeResearch:true});};
  const matchFacets=p=>(!directoryTech||facets(p).technologies.includes(directoryTech))&&(!directoryState||facets(p).states.includes(directoryState))&&(!priceMode||(priceMode==='published'?Boolean(p.profileId&&publishedPlanSummary(getProviderPlanExamples(p.profileId,directoryState)).from!==null):Boolean(reference(p)?.informationalOnly)));

  for (const provider of providers.filter(p=>p.name.toLowerCase().includes(query.trim().toLowerCase())).filter(matchFacets)) {
    const first = provider.name?.trim().charAt(0)?.toUpperCase() || "#";
    const letter = /^[A-Z]$/.test(first) ? first : "#";
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter).push(provider);
  }
  const directoryGroups = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([letter, entries]) => [letter, [...entries].sort((a,b) => a.name.localeCompare(b.name, "en", {numeric:true}))]);

  return (
    <>
      <Seo
        title="Internet Service Providers in the U.S. — A–Z Directory"
        description={`Browse ${providers.length.toLocaleString()} national and regional internet providers. Compare plans, prices and local network options.`}
        path="/providers"
        jsonLd={[ld.breadcrumbs([{label:"Home",href:"/"},{label:"Internet providers",href:"/providers"}])]}
      />
      <div className="bg-white" data-testid="national-provider-directory">
        <section className="fin-national-hero border-b-2 border-electric bg-ink text-white" data-testid="provider-directory-shopping-hero">
          <div className="fin-container py-9 sm:py-12">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-electric">Internet providers nationwide</p>
            <h1 className="mt-3 max-w-4xl font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              Explore internet providers in the U.S.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Compare popular internet providers or browse the complete directory.
            </p>
            <div className="mt-7 max-w-3xl rounded-xl border border-white/20 bg-white p-4 text-ink shadow-lg sm:p-5" data-testid="provider-directory-check-availability">
              <p className="mb-2 text-sm font-bold text-ink sm:text-base">See which internet options are available at your address</p>
              <LocationSearch variant="hero" placeholder="Enter your address or ZIP code" buttonLabel="See My Options" testPrefix="provider-directory-availability" />
            </div>
          </div>
        </section>

        <div className="fin-container py-8 sm:py-12">
          <Breadcrumbs items={[{label:"Home",href:"/"},{label:"Internet providers",href:"/providers"}]} />

          <section className="mt-8" aria-labelledby="featured-internet-providers" data-testid="provider-directory-featured">
            <div className="mb-5">
              <p className="fin-eyebrow">Start here</p>
              <h2 id="featured-internet-providers" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                Featured internet providers
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate">
                Compare plans and prices from featured providers. Offers vary by address.
              </p>
              <CommissionDisclosure/>
            </div>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4" data-testid="provider-directory-featured-list">
              {featured.map(provider => {const summary=publishedPlanSummary(getProviderPlanExamples(provider.profileId));return (
                <li key={provider.profileId}>
                  <Link to={`/providers/${provider.profileId}`}
                        style={providerBrandCssVars(provider.profileId)} className="fin-directory-featured-card"
                        data-testid={`featured-provider-${provider.profileId}`}>
                    <ProviderMark profile={{id:provider.profileId||provider.registryId,name:provider.name,logoUrl:provider.logoUrl||null,website:provider.domain||null}} size="hero" />
                    <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-ink sm:text-base">{provider.name}</span>
                    <span className="fin-directory-price">{summary.from!==null?`From $${summary.from.toFixed(2)}/mo`:"Explore plans"}</span><span className="fin-directory-cta">View plans <ArrowRight aria-hidden="true" size={15}/></span>
                  </Link>
                </li>
              );})}
            </ul>
          </section>

          <section className="mt-11 border-t border-line pt-9" aria-labelledby="all-internet-providers" data-testid="provider-directory-all-providers">
            <div className="mb-6">
              <p className="fin-eyebrow">The national directory</p>
              <h2 id="all-internet-providers" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                All internet providers A–Z
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate sm:text-base">
                Browse {providers.length.toLocaleString()} provider and regional network names compiled from our consumer-brand catalog and FCC network filings.
                The directory includes companies outside our shopping programs.
              </p>
            </div>
            <div className="fin-directory-filter-panel"><label className="fin-directory-search">Find a provider by name<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search providers" /></label><label>Reported connection<select value={directoryTech} onChange={e=>setDirectoryTech(e.target.value)}><option value="">All connections</option>{[['fiber','Fiber'],['cable','Cable'],['fixed_wireless','Fixed wireless'],['dsl','DSL'],['satellite','Satellite']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Reported state or territory<select value={directoryState} onChange={e=>setDirectoryState(e.target.value)}><option value="">All areas</option>{Object.entries(US_STATES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Pricing information<select value={priceMode} onChange={e=>setPriceMode(e.target.value)}><option value="">All providers</option><option value="published">Published plan examples</option><option value="research">Informational price research</option></select></label><p>Network filings indicate reported presence, not serviceability or authorized sales at an address.</p></div>
            <p role="status" className="text-sm text-slate">{directoryGroups.reduce((n,[,entries])=>n+entries.length,0)} providers found</p>
            <nav className="my-6 flex flex-wrap gap-1.5 sm:gap-2" aria-label="Jump to provider names by letter" data-testid="provider-directory-letters">
              {directoryGroups.map(([letter]) => (
                <a key={letter} href={`#provider-letter-${letter === '#' ? 'numbers' : letter.toLowerCase()}`}
                   className="grid h-9 min-w-9 place-items-center rounded-md border border-line-strong bg-white px-1.5 text-sm font-bold text-ink transition-colors hover:border-electric hover:bg-mist focus-visible:outline-electric"
                   aria-label={letter === '#' ? 'Jump to numeric provider names' : `Jump to ${letter} providers`}>
                  {letter}
                </a>
              ))}
            </nav>

            <div className="space-y-9" data-testid="provider-directory-list">
              {!directoryGroups.length&&<p>No providers match your search.</p>}
              {directoryGroups.map(([letter, entries]) => (
                <section key={letter} id={`provider-letter-${letter === '#' ? 'numbers' : letter.toLowerCase()}`}
                         className="scroll-mt-8" aria-labelledby={`provider-heading-${letter === '#' ? 'numbers' : letter.toLowerCase()}`}>
                  <div className="mb-3 flex items-center gap-3 border-b-2 border-ink pb-2.5">
                    <h3 id={`provider-heading-${letter === '#' ? 'numbers' : letter.toLowerCase()}`}
                        className="font-display text-xl font-extrabold text-ink sm:text-2xl">{letter}</h3>
                    <span className="text-xs font-medium text-slate">{entries.length} providers</span>
                  </div>
                  <ul className="grid grid-cols-1 gap-x-7 sm:grid-cols-2" data-testid={`provider-letter-group-${letter}`}>
                    {entries.map(provider => {
                      const profile = {id:provider.profileId||provider.registryId,name:provider.name,logoUrl:provider.logoUrl||null,website:provider.domain||null};
                      const priceReference=reference(provider);
                      const expandedPath=expansionDirectoryPath(provider.name);
                      const content = <>
                        <ProviderMark profile={profile} size="md" />
                        <span className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug text-ink sm:text-[15px]">{provider.name}{priceReference?.informationalOnly&&<span className="fin-research-price-label block">Research example ${priceReference.amount.toFixed(2)}/mo · {priceReference.marketScope}</span>}</span>
                        {(provider.profileId||expandedPath) && <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-electric-deep" />}
                      </>;
                      return <li key={provider.registryId} className="border-b border-line" data-testid="provider-directory-entry">
                        {(provider.profileId||expandedPath) ? (
                          <Link to={provider.profileId?`/providers/${provider.profileId}`:expandedPath}
                                className="flex min-h-[64px] items-center gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-mist focus-visible:bg-mist"
                                data-testid={`providers-row-${provider.profileId}`}>
                            {content}
                          </Link>
                        ) : (
                          <div className="flex min-h-[64px] items-center gap-3 px-2 py-2">{content}</div>
                        )}
                      </li>;
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </section>

          <section className="mt-10"><h2 className="font-display text-2xl font-bold">Independent provider research</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{BRAND_EXPANSION_PATHS.map(p=><Link key={p} to={p} className="rounded-xl border border-line bg-mist p-4 font-semibold">{expansionPage(p).name} →</Link>)}</div></section>
          <div className="mt-12 rounded-xl border border-line bg-mist p-5 text-sm leading-relaxed text-slate" data-testid="provider-directory-methodology">
            <h2 className="font-display text-base font-bold text-ink">About this provider list</h2>
            <p className="mt-2">
              Shop our featured providers first, then explore the broader directory of network operators reported in FCC broadband filings.
            </p>
            <p className="mt-3 font-semibold text-ink">Looking for service? Enter your address above to explore local options.</p>
          </div>
        </div>
      </div>
    </>
  );
}

export function ProviderPage() {
  const { providerId } = useParams();
  const [cityLimit, setCityLimit] = useState(24);
  const [citySearch, setCitySearch] = useState("");
  const [request, setRequest] = useState({ open:false, planId:"" });
  const res = useResource(loaders.provider(providerId));
  if (res.status !== "success") return <Loading />;
  const { profile, markets, fullMarket, providerInsight, localCities = [], stateGuideCodes = [], consumerComparisons = [] } = res.data;
  const editorialCities = localCities.filter(c => c.seo_eligible === true);
  if (!profile) return <div className="fin-container py-20"><EmptyState title="Provider not found in the registry." testId="provider-not-found" /></div>;
  const crumbs = [{ label: "Home", href: "/" }, { label: "Providers", href: "/providers" }, { label: profile.name, href: `/providers/${profile.id}` }];
  const partnerProgram = getProgramForBrand(profile.id, profile.technologies || []);
  const content = providerShoppingContent(profile.id, profile.name);
  const priceExamples = getProviderPlanExamples(profile.id);
  const currentExamples = priceExamples.filter(p=>!p.isHistoricalExample && !p.marketSpecificPromotion && !p.isDemo);
  const priceHeadline = providerPriceHeadline(currentExamples);
  const shoppingExamples = priceExamples.filter(p=>!p.isHistoricalExample && !p.isDemo);
  const productFamilies = groupProviderPlans(shoppingExamples, profile.id);
  const presentation = providerProfilePresentation(profile.id);
  const maxPublishedSpeed = Math.max(0,...currentExamples.map(p=>Number(p.downloadMbps)||0));
  const retailTechnologies = providerRetailTechnologies(profile, priceExamples);
  const offerForRequest = providerPageRequestOffer(profile.id, profile.name, priceExamples);
  const choose = (planId = "") => setRequest({ open:true, planId });
  const faqs = [...content.faq, [
    `How can I request ${profile.name} internet plans for my address?`,
    `Choose an advertised plan example if one is listed, or use the address request form to compare ${profile.name} with local alternatives. We will follow up with the available options.`
  ]];
  return (
    <>
      <Seo title={`${profile.name} Internet Plans, Prices & Availability`} description={providerEvidenceMeta(profile,fullMarket,providerInsight)} path={`/providers/${profile.id}`} jsonLd={[ld.breadcrumbs(crumbs), ld.faq(faqs.map(([q,a]) => ({q,a})))]} noindex={!isConsumerProviderIndexEligible(profile)} />
      <section className="fin-provider-hero fin-provider-profile-hero" style={presentation.style} data-brand={profile.id} data-tone={presentation.mode} data-testid="provider-hero">
        <div className="fin-container fin-profile-wrap">
          <div className="fin-profile-breadcrumb"><Breadcrumbs items={crumbs} /></div>
          <div className="fin-profile-grid">
            <div className="fin-profile-main">
              <div className="fin-profile-identity"><ProviderMark profile={profile} size="hero"/><span>INTERNET PLANS &amp; COVERAGE</span></div>
              <h1>{profile.name}<span> Internet Plans &amp; Prices</span></h1>
              <p className="fin-profile-lead fin-profile-shopping-intro">Compare plans and check availability at your address.</p>
              <div className="fin-profile-tech" aria-label="Retail service types">{retailTechnologies.map(t=><TechTag key={t} tech={t}/>)}{profile.isFixture&&<DemoBadge/>}</div>
              <div className="fin-profile-stats">
                <div data-testid="provider-hero-price"><span>{priceHeadline?'Advertised plans from':'Plan pricing'}</span><strong>{priceHeadline?`$${priceHeadline.from.toFixed(2)}`:'Request pricing'}{priceHeadline&&<small>/mo</small>}</strong></div>
                <div><span>Advertised speeds up to</span><strong>{maxPublishedSpeed?fmtMbps(maxPublishedSpeed):'Varies'}</strong></div>
                <div><span>Availability</span><strong>By address</strong></div>
              </div>
              {priceHeadline&&<p className="fin-profile-price-note">Prices and offers vary by address.</p>}
              <div className="fin-profile-actions"><button type="button" className="fin-profile-primary" onClick={()=>choose()} data-testid="provider-hero-request">Request {profile.name} Service <ArrowRight size={19}/></button><a href="#plans" className="fin-profile-secondary">Explore plans ↓</a></div>
              <CommissionDisclosure dark/>{profile.website&&<a href={profile.website} target="_blank" rel="noopener noreferrer" className="fin-profile-official" data-testid="provider-website">Official provider website <ExternalLink size={14}/></a>}
            </div>
            <div className="fin-profile-side">
              <div className="fin-profile-service-panel">
                <span className="fin-profile-panel-kicker">FIND PLANS AT YOUR ADDRESS</span>
                {productFamilies.length>0?<div className="fin-profile-families">{productFamilies.map(f=><a key={f.key} href={`#provider-family-${f.key}`} className="fin-profile-family"><div><strong>{f.label}</strong><span>{f.plans.length} plan {f.plans.length===1?'example':'examples'} · Compare options</span></div><ArrowRight size={19}/></a>)}</div>:<p className="fin-profile-empty">Compare internet options at your address.</p>}
                <div className="fin-provider-hero-search fin-profile-search"><h2>Find {profile.name} near you</h2><p>Search your address or ZIP code.</p><LocationSearch variant="hero" placeholder="Address or ZIP code" buttonLabel="See My Options" testPrefix="provider-search" preferredProvider={profile.id} preferredProviderName={profile.name}/><small>Plans vary by address.</small>{partnerProgram?.id==='starlink'&&<PartnerCheckoutLink program={partnerProgram} className="fin-btn-primary mt-4 inline-flex w-full justify-center">Check Starlink directly</PartnerCheckoutLink>}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <nav className="fin-provider-section-nav border-b border-line bg-white" style={providerBrandCssVars(profile.id)} aria-label="Provider page sections" data-testid="provider-section-navigation"><div className="fin-container flex flex-wrap gap-x-6 gap-y-2 py-3 text-xs font-semibold text-electric-deep sm:text-sm"><a href="#plans">Plans & prices</a><a href="#buyer-guide">Buying guide</a><a href="#compare">Compare providers</a><a href="#geography">Local coverage</a><a href="#questions">FAQs</a></div></nav>
      {serviceLinks(profile.id).length>0&&<Section title="Explore specific internet services" eyebrow="Separate products"><div className="grid gap-3 sm:grid-cols-2">{serviceLinks(profile.id).map(p=><Link key={p.path} to={p.path} className="rounded-xl border border-line p-4 font-semibold text-electric-deep">{p.name} →</Link>)}</div></Section>}
      <ProviderPlanCards key={profile.id} profile={profile} plans={shoppingExamples} program={partnerProgram} onChoose={choose} />
      <Section title={`About ${profile.name} internet`} eyebrow="Provider overview"><p data-testid="provider-editorial-intro" className="text-slate leading-relaxed">{content.lead}</p></Section>
      {priceExamples.some(p=>p.isHistoricalExample)&&<Section id="past-prices" eyebrow="Pricing research" title="Previous advertised plans"><details className="rounded-lg border border-line p-4"><summary className="cursor-pointer font-semibold">View previous prices</summary><p className="mt-3 text-sm text-slate">Past advertised prices, not current offers.</p><ul className="mt-3 divide-y divide-line">{priceExamples.filter(p=>p.isHistoricalExample).map(p=><li key={p.planId} className="py-3"><strong>{p.shortName}</strong> · ${p.priceMonthly}/mo · {p.checkedOn}<p className="text-sm text-slate">{p.terms}</p></li>)}</ul></details></Section>}
      <ProviderBuyingGuide profile={profile} content={content} onChoose={choose} />
      <ProviderComparisons profile={profile} comparisons={consumerComparisons} />
      {providerInsight && <Section id="connections" eyebrow="Connection types" title={`Which internet connections ${profile.name} reports`} lede="Use the connection type to compare what may be available. A provider can use different technologies in different communities.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="provider-national-tech-summary">
          {Object.entries(providerInsight.technology_zip_counts || {}).map(([tech,count]) => <div key={tech} className="rounded-lg border border-line bg-white p-3">
            <p className="text-sm font-semibold text-ink">{tech === "dsl" ? "DSL" : tech.replace(/_/g," ")}</p>
            <p className="mt-1 font-display text-xl font-bold text-electric-deep">{count.toLocaleString()}</p>
            <p className="mt-0.5 text-xs text-slate">ZIP areas reporting this connection</p>
          </div>)}
        </div>
        <p className="mt-4 text-sm text-slate">These numbers describe reported networks, not verified home availability. Search your address for actual options.</p>
      </Section>}
      <Section id="geography" eyebrow="Explore coverage" title={`States where ${profile.name} has reported network coverage`} lede={`Network reports include ${(fullMarket?.zips.length ?? profile.marketZipCount ?? profile.marketZips.length).toLocaleString()} ZIP areas. Service at your home still needs an address check.`}>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" data-testid="provider-state-directory">
          {Object.entries(fullMarket?.states || {}).sort((a, b) => b[1] - a[1]).map(([state, count]) => (
            <Link key={state} to={stateGuideCodes.includes(state) ? `/providers/${profile.id}/${state.toLowerCase()}` : `/internet/${state.toLowerCase()}`} className="rounded-md border border-line bg-white p-3 hover:border-electric hover:bg-ice">
              <p className="font-display text-lg font-bold text-ink">{state}</p>
              <p className="text-xs text-slate">{count.toLocaleString()} ZIP areas</p>
            </Link>
          ))}
        </div>
      </Section>
      {editorialCities.length > 0 && <Section id="local-cities" eyebrow="Find service nearby" title={`${profile.name} internet by city`} lede="Explore the ZIP areas where this provider reports its network, then check your address for available service.">
        <label htmlFor="provider-city-search" className="block text-sm font-semibold text-ink">Find a city or state</label>
        <input id="provider-city-search" value={citySearch} onChange={e => {setCitySearch(e.target.value);setCityLimit(24)}} className="fin-input mb-5 mt-2 max-w-xl" placeholder="Enter a city or state" data-testid="provider-city-directory-search" />
        {(() => {
          const filtered = editorialCities.filter(c => !citySearch || `${c.city} ${c.state}`.toLowerCase().includes(citySearch.trim().toLowerCase()));
          return <><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{filtered.map((c,i)=><Link data-fin-disclosure-item="" hidden={i>=cityLimit} key={`${c.state}-${c.city_slug}`} className="rounded-md border border-line p-3 text-sm font-semibold text-ink hover:border-electric hover:bg-ice" to={`/internet/${c.state.toLowerCase()}/${c.city_slug}/${profile.id}`}>{c.city}, {c.state}<span className="mt-1 block text-sm font-normal text-slate">{c.reported_zip_count} ZIP areas</span></Link>)}</div>
          {filtered.length > cityLimit && <button type="button" className="fin-btn-secondary mt-5" onClick={() => setCityLimit(n => Math.min(filtered.length,n+48))}>Show more cities ({filtered.length.toLocaleString()} matches)</button>}
          {filtered.length === 0 && <p className="mt-4 text-sm text-slate">No cities match that search. Try the state or ZIP search above.</p>}</>;
        })()}
      </Section>}
      <Section id="markets" eyebrow="Find internet locally" title={`Explore ${profile.name} near you`} lede={`Use the state links above or search any ZIP code. The locations below help you explore network reports; available plans require an address check.`}>
        {markets.length ? (
          <div className="overflow-x-auto rounded-lg border-2 border-ink"><table className="fin-table min-w-[640px]" data-testid="provider-markets-table">
            <thead><tr><th>ZIP area</th><th>Technology</th><th>Max down</th><th>Max up</th><th>Reported reach</th></tr></thead>
            <tbody>{markets.flatMap((m) => m.networks.filter((n) => (profile.sourceOperatorIds || [profile.id]).includes(n.providerId)).map((n) => (
              <tr key={`${m.zip}-${n.technology}`}><td><Link to={`/zip/${m.zip}`} className="font-semibold text-electric hover:underline">{m.zip} · {m.areaLabel}, {m.state}</Link></td><td><TechTag tech={n.technology} /></td><td className="fin-mono-num !text-ink">{fmtMbps(n.maxDownMbps)}</td><td className="fin-mono-num !text-ink">{fmtMbps(n.maxUpMbps)}</td><td className="fin-mono-num !text-ink">{fmtPct(n.reportedCoveragePct)}</td></tr>)))}</tbody>
          </table></div>
        ) : <EmptyState title={`${profile.name} is not reported in any market of the current release.`} testId="provider-no-markets" />}
      </Section>
      <ProviderFaq profile={profile} faqs={faqs} onChoose={choose} />
      <OnlineRequestDialog open={request.open} onOpenChange={(open) => setRequest(r => ({ ...r, open }))}
        provider={profile.name} providerId={profile.id} operatorIds={profile.sourceOperatorIds || []}
        offer={offerForRequest} initialPlanId={request.planId} />
    </>
  );
}

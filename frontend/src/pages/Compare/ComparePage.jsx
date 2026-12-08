import {comparisonDecisionLinks} from '@/content/researchShoppingLinks.mjs';
import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import { comparisonShoppingMeta } from '@/content/commercialMetadata.mjs';
import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import {PRODUCT_COMPARISON_PATHS,expansionPage} from "@/content/providerExpansion.mjs";
import { planComparisonFacts } from "@/content/providerCommercePresentation.mjs";
import {isCurrentShoppingPlan} from "@/content/commercialPlanSelection.mjs";
import { comparisonEvidenceMeta } from '@/content/nationalPageFamilyContent.mjs';
import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, GitCompare } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders, parsePair } from "@/data/routeLoaders";
import { Loading, Section, EmptyState } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { VersusChart } from "@/components/charts/Charts";
import { ProviderMark, TechTag } from "@/components/providers/ProviderMark";
import { Seo, ld } from "@/seo/Seo";
import { LocationSearch } from "@/components/search/LocationSearch";
import { OnlineRequestDialog } from "@/components/checkout/DeferredRequestDialog";
import { getProviderPlanExamples, providerPageRequestOffer } from "@/content/providerPlans.mjs";
import { comparisonPath, isComparisonIndexEligible, comparisonPlanHighlights, labelSpeed } from "@/content/comparisonSeo.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { comparisonBrandTheme } from "@/content/comparisonVisualTheme.mjs";
import "./CompareMatchup.css";

function Picker({ providers, a, b }) {
  const navigate = useNavigate();
  const [selectedA, setSelectedA] = useState(a || "");
  const [selectedB, setSelectedB] = useState(b || "");
  useEffect(() => { setSelectedA(a || ""); setSelectedB(b || ""); }, [a, b]);
  const choose = (side, value) => {
    const na = side === "a" ? value : selectedA;
    const nb = side === "b" ? value : selectedB;
    setSelectedA(na);
    setSelectedB(nb);
    if (na && nb && na !== nb) navigate(comparisonPath(na, nb));
  };
  const sel = (val, onChange, label, testId, color) => (
    <label className="flex-1">
      <span className="flex items-center gap-2 text-sm font-semibold text-ink"><span className="h-3 w-3 rounded-sm" style={{ background: color }} />{label}</span>
      <select className="fin-input mt-1.5" value={val || ""} onChange={(e) => onChange(e.target.value)} data-testid={testId}>
        <option value="">Choose a provider</option>
        {providers.map((p) => <option key={p.id} value={p.id} disabled={p.id===(testId==='compare-select-a'?selectedB:selectedA)}>{p.name}</option>)}
      </select>
    </label>
  );
  return (
    <div className="flex flex-col gap-3 rounded-lg border-2 border-ink bg-white p-5 sm:flex-row sm:items-end" data-testid="compare-picker">
      {sel(selectedA, (v) => choose("a", v), "Provider A", "compare-select-a", comparisonBrandTheme(selectedA).accent)}
      <span className="hidden pb-3 font-mono font-bold text-dim sm:block">VS</span>
      {sel(selectedB, (v) => choose("b", v), "Provider B", "compare-select-b", comparisonBrandTheme(selectedB).accent)}
    </div>
  );
}

const priceText = plans => comparisonPlanHighlights(plans)[0]
  ? `$${Number(comparisonPlanHighlights(plans)[0].priceMonthly).toFixed(2)}/mo` : "Request pricing";
const quickLine = (profile,plans) => plans.length
  ? `${profile.name} has ${plans.length} internet plan ${plans.length===1?'option':'options'} to explore, starting at ${priceText(plans)}.`
  : `Explore internet plans from ${profile.name} for your address.`;

function MatchupCorner({ profile, plans, side, onChoose }) {
  const theme = comparisonBrandTheme(profile.id);
  const lowest = comparisonPlanHighlights(plans)[0];
  const maxSpeed = Math.max(0, ...plans.map(p => Number(p.downloadMbps) || 0));
  return <article
    className={`fin-matchup-corner fin-matchup-corner--${side}`}
    style={{ "--fin-match-accent": theme.accent, "--fin-match-soft": theme.soft }}
    data-testid={`compare-matchup-corner-${profile.id}`}>
    <span className="fin-matchup-corner-kicker">{side === "a" ? "01 / CORNER A" : "02 / CORNER B"}</span>
    <div className="fin-matchup-brand-logo"><ProviderMark profile={profile} size="hero" /></div>
    <h2>{profile.name}</h2>
    <p className="fin-matchup-tech">{profile.technologies?.slice(0, 3).join(" · ") || "Internet service"}</p>
    <div className="fin-matchup-corner-stats">
      <div><span>Plans from</span><strong>{lowest ? `$${Number(lowest.priceMonthly).toFixed(2)}` : "Get pricing"}<small>{lowest ? "/mo" : ""}</small></strong></div>
      <div><span>Top listed tier</span><strong>{maxSpeed ? labelSpeed(maxSpeed) : "See plans"}</strong></div>
    </div>
    <button type="button" className="fin-matchup-cta" onClick={() => onChoose(profile, "")}
      data-testid={`compare-matchup-request-${profile.id}`}>
      Request {profile.name} Service <ArrowRight size={18} aria-hidden="true" />
    </button>
  </article>;
}

function MatchupHero({ pa, pb, aPlans, bPlans, sharedCount, providers, onChoose }) {
  return <section className="fin-matchup-hero" data-testid="compare-matchup-hero">
    <div className="fin-container fin-matchup-hero-inner">
      <div className="fin-matchup-eyebrow"><GitCompare size={16} aria-hidden="true" /> THE INTERNET MATCHUP</div>
      <h1 data-testid="compare-title"><span>{pa.name}</span><span className="fin-matchup-title-vs">vs</span><span>{pb.name}</span></h1>
      <p className="fin-matchup-subtitle" data-testid="compare-editorial-intro">
        Compare plans, prices, network types and local options. Both providers report networks in {sharedCount.toLocaleString()} shared ZIP {sharedCount===1?'area':'areas'}.{[pa.id,pb.id].includes('spectrum')?' Spectrum comparison coverage reflects the Cincinnati–Dayton, Ohio service territory shown on this site.':''}
      </p>
      <div className="fin-matchup-arena">
        <MatchupCorner profile={pa} plans={aPlans} side="a" onChoose={onChoose}/>
        <span className="fin-matchup-vs" aria-hidden="true">VS</span>
        <MatchupCorner profile={pb} plans={bPlans} side="b" onChoose={onChoose}/>
      </div>
      <CommissionDisclosure dark/>
      <details className="fin-matchup-address-disclosure" data-testid="compare-matchup-address-search"><summary>Check availability at your address</summary><div className="fin-matchup-search-panel">
        <div><h2>Which provider is right for your address?</h2><p>Enter your address or ZIP to explore internet options.</p></div>
        <LocationSearch variant="compact" buttonLabel="See My Options" testPrefix="compare-hero-search" />
      </div></details>
      <nav className="fin-matchup-jump-links" aria-label="Comparison page sections">
        <a href="#quick-compare">At a glance</a><a href="#plans">Compare plans</a><a href="#shared">Local coverage</a><a href="#faq">FAQs</a>
      </nav>
      <details className="fin-matchup-switchers"><summary>Compare a different pair of providers</summary>
        <Picker providers={providers} a={pa.id} b={pb.id}/>
      </details>
    </div>
  </section>;
}

function MatchupSpeedBars({pa, pb, topA, topB}) {
  const max = Math.max(topA, topB, 1);
  return <div className="fin-matchup-speed-bars" data-testid="compare-speed-visualization">
    <div className="fin-matchup-section-heading"><span>Advertised speed tiers</span><strong>Quick comparison</strong></div>
    {[{profile:pa,speed:topA},{profile:pb,speed:topB}].map(({profile,speed})=>{
      const theme = comparisonBrandTheme(profile.id);
      return <div className="fin-matchup-speed-row" key={profile.id}>
        <div className="fin-matchup-speed-label"><span>{profile.name}</span><strong>{speed ? labelSpeed(speed) : "Not listed"}</strong></div>
        <div className="fin-matchup-speed-track" role="img" aria-label={`${profile.name}: ${speed ? labelSpeed(speed) : "no listed tier"}`}>
          <span style={{width: `${speed ? 100*speed/max : 0}%`, background: theme.accent}}/>
        </div>
      </div>;
    })}
  </div>;
}

function ComparisonPlanCards({ profile, plans, onChoose }) {
  const selected = comparisonPlanHighlights(plans);
  return <article className="fin-matchup-plan-card rounded-xl border-2 border-line bg-white p-5"
    style={{"--fin-match-accent":comparisonBrandTheme(profile.id).accent}} data-testid={`compare-plans-${profile.id}`}>
    <div className="fin-matchup-plan-heading flex items-center gap-3"><ProviderMark profile={profile} size="hero" /><h3 className="font-display text-xl font-bold text-ink">{profile.name} plans & prices</h3></div>
    {selected.length ? <div className="mt-4 space-y-3">{selected.map((plan,index)=><div key={plan.planId} className="rounded-lg border border-line bg-mist p-4" data-testid={`compare-plan-${profile.id}-${index}`}>
      <span className="text-[11px] font-bold uppercase tracking-wide text-electric-deep">{index===0?'Starting price':'Fastest plan'}</span>
      <p className="mt-1 font-semibold text-ink">{plan.shortName}</p>
      <p className="mt-2 font-display text-2xl font-extrabold text-ink">${Number(plan.priceMonthly).toFixed(2)}<span className="ml-1 text-sm font-normal text-slate">/mo</span></p>
      <p className="mt-1 text-sm text-slate">{labelSpeed(plan.downloadMbps)} advertised download</p>
      {plan.terms && <p className="mt-2 text-xs text-slate">{plan.terms}</p>}
      <button type="button" className="fin-matchup-plan-cta mt-3 flex min-h-11 w-full items-center justify-center gap-2" onClick={()=>onChoose(profile,plan.planId)} data-testid={`compare-choose-${profile.id}-${plan.planId}`}>Request This Plan <ArrowRight className="h-4 w-4" /></button>
    </div>)}</div> : <p className="mt-4 text-sm text-slate">We can help compare {profile.name} options for your address, even without a listed plan price.</p>}
    <button type="button" className="fin-matchup-outline-cta mt-4 flex min-h-11 w-full items-center justify-center gap-2" onClick={()=>onChoose(profile,'')} data-testid={`compare-request-${profile.id}`}>Request {profile.name} Service <ArrowRight className="h-4 w-4"/></button>
    <Link to={`/providers/${profile.id}`} className="fin-link mt-3 block text-center text-sm">More about {profile.name}</Link>
  </article>;
}

function ShopperSummary({pa,pb,aPlans,bPlans,sharedCount,onChoose}) {
  const topA=Math.max(0,...aPlans.map(p=>p.downloadMbps||0));
  const topB=Math.max(0,...bPlans.map(p=>p.downloadMbps||0));
  const facts=planComparisonFacts(aPlans,bPlans);
  const entries=[
    ['Plans starting at',priceText(aPlans),priceText(bPlans)],
    ['Fastest listed plan',topA?labelSpeed(topA):'Ask about speeds',topB?labelSpeed(topB):'Ask about speeds'],
    ['Connection types reported',pa.technologies.join(', ') || 'See local network',pb.technologies.join(', ') || 'See local network'],
    ['Reported ZIP overlap',`${sharedCount.toLocaleString()} shared areas`,`${sharedCount.toLocaleString()} shared areas`]
  ];
  return <Section id="quick-compare" eyebrow="At a glance" title={`${pa.name} vs ${pb.name}: plans, speeds and coverage`} lede={`${quickLine(pa,aPlans)} ${quickLine(pb,bPlans)} Use the local search and request form below to narrow your options.`}>
    <div className="fin-matchup-decision-strip" data-testid="compare-decision-summary"><div><span>Published starting prices</span><strong>{facts.priceDifference===null?"Request pricing":facts.priceDifference===0?"Same listed starting price":`$${facts.priceDifference.toFixed(2)}/mo difference`}</strong><p>Compare complete offer terms.</p></div><div><span>Reported local overlap</span><strong>{sharedCount.toLocaleString()} ZIP areas</strong><p>Confirm options at your address.</p></div></div><MatchupSpeedBars pa={pa} pb={pb} topA={topA} topB={topB}/><div className="overflow-x-auto rounded-xl border-2 border-line bg-white" data-testid="compare-shopping-summary"><table className="fin-table min-w-[540px]"><thead><tr><th>Compare</th><th>{pa.name}</th><th>{pb.name}</th></tr></thead><tbody>
      {entries.map(([label,v1,v2])=><tr key={label}><td className="font-semibold text-ink">{label}</td><td>{v1}</td><td>{v2}</td></tr>)}
    </tbody></table></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      {[pa,pb].map(p=><button key={p.id} type="button" className="fin-btn-primary flex min-h-12 items-center justify-center gap-2" onClick={()=>onChoose(p,'')} data-testid={`compare-hero-request-${p.id}`}>Request {p.name} Service <ArrowRight className="h-4 w-4"/></button>)}
    </div>
    <p className="mt-3 text-xs text-slate">Prices shown are advertised examples. Plans and promotions vary by address.</p>
  </Section>;
}

function ComparableTiers({pa,pb,aPlans,bPlans}) {
  const valid=plans=>plans.filter(p=>Number.isFinite(p.downloadMbps)&&p.downloadMbps>0&&Number.isFinite(p.priceMonthly)&&p.priceMonthly>0);
  const a=valid(aPlans),b=valid(bPlans);
  const speeds=[...new Set([...a,...b].map(p=>p.downloadMbps))].sort((x,y)=>x-y);
  const cheapest=(plans,speed)=>plans.filter(p=>p.downloadMbps===speed).sort((x,y)=>x.priceMonthly-y.priceMonthly)[0];
  const display=p=>p?<><strong>${'{pa,pb,aPlans,bPlans,sharedStates,onChoose}) {
  const aMin=comparisonPlanHighlights(aPlans)[0]?.priceMonthly ?? null;
  const bMin=comparisonPlanHighlights(bPlans)[0]?.priceMonthly ?? null;
  const budgetTip=aMin!==null && bMin!==null
    ? `${aMin<bMin?pa.name:bMin<aMin?pb.name:'Both providers'} ${aMin===bMin?'have the same listed starting price':`has the lower listed starting price ($${Math.min(aMin,bMin).toFixed(2)}/mo)`}. Compare the complete plan terms before choosing.`
    : `Explore plans for your area, then choose the price and speed that fit your budget.`;
  return <Section id="which-to-choose" eyebrow="Shopping guide" title={`Which is better for your home: ${pa.name} or ${pb.name}?`} tone="mist">
    <div className="grid gap-4 md:grid-cols-3" data-testid="compare-shopping-guidance">
      {[
        ['For the lowest bill',budgetTip],
        ['For streaming and fast downloads',`Look at the connection technologies and available plan speeds. ${pa.name} and ${pb.name} may use different networks from one community to another.`],
        ['For moving or switching',`Both providers report networks in ${sharedStates} states or territories with some ZIP overlap. Start with your actual service address so we can check alternatives if your first choice is not a fit.`],
      ].map(([title,body])=><article key={title} className="rounded-lg border border-line bg-white p-5"><CheckCircle2 className="h-6 w-6 text-electric-deep"/><h3 className="mt-3 font-display text-lg font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate">{body}</p></article>)}
    </div>
    <button type="button" className="fin-btn-primary mt-6 inline-flex min-h-11 items-center gap-2" onClick={()=>onChoose(null,'')} data-testid="compare-ask-alternatives">Help me compare both providers <ArrowRight className="h-4 w-4" /></button>
  </Section>;
}

function comparisonFaqs(pa,pb,aPlans,bPlans,sharedCount) {
  const priceAnswer=aPlans.length&&bPlans.length
    ? `${pa.name} plans start at ${priceText(aPlans)} and ${pb.name} plans start at ${priceText(bPlans)} in our listings. Offers can vary by address.`
    : `Explore ${pa.name} and ${pb.name} plans for your home. We'll help compare your options.`;
  return [
    [`Which is cheaper, ${pa.name} or ${pb.name}?`,priceAnswer],
    [`Is ${pa.name} faster than ${pb.name}?`,`Compare the advertised plan tiers as well as the technology each provider uses near you. ZIP-area reported network speed is not the same as a plan speed available at every home.`],
    [`Can I get both ${pa.name} and ${pb.name} in my area?`,`Both providers have reported networks in ${sharedCount.toLocaleString()} of the same ZIP areas in our source data. Enter your address to request the best available options.`],
    [`How do I switch from ${pa.name} to ${pb.name}?`,`Select ${pb.name} or your preferred plan and submit the short request form. We'll contact you about the next steps and alternatives. Keep your current service active until the new installation is confirmed.`]
  ];
}

export default function ComparePage() {
  const { pair } = useParams();
  const [a,b] = parsePair(pair);
  const res=useResource(loaders.compare(a,b));
  // Hook must run before early render returns.
  const [request,setRequest]=useState({open:false,provider:null,planId:''});
  if(res.status!=="success") return <Loading />;
  const {providers,pa,pb,markets=[],sharedCount=0,sharedStates=0,sharedByState={},suggestedPairs=[],providerInsights=[]}=res.data;
  const priority=['/compare/verizon-vs-tmobile','/compare/att-vs-xfinity','/compare/hughesnet-vs-starlink','/compare/verizon-vs-xfinity','/compare/starlink-vs-tmobile','/compare/frontier-vs-brightspeed'];
  const order=p=>{const n=priority.indexOf(comparisonPath(p.a,p.b));return n<0?priority.length:n;};
  const publishedPairs=suggestedPairs.filter(({a,b})=>canonicalNavigation.has(comparisonPath(a,b))).sort((a,b)=>order(a)-order(b));
  const title=pa&&pb?`${pa.name} vs ${pb.name}`:'Compare internet providers';
  const aPlans=pa?getProviderPlanExamples(pa.id).filter(isCurrentShoppingPlan):[];
  const bPlans=pb?getProviderPlanExamples(pb.id).filter(isCurrentShoppingPlan):[];
  const canonical=pa&&pb?comparisonPath(pa.id,pb.id):'/compare';
  const indexEligible=pa&&pb?isComparisonIndexEligible(pa.id,pb.id,sharedCount):!pair;
  const faqs=pa&&pb?comparisonFaqs(pa,pb,aPlans,bPlans,sharedCount):[];
  const openRequest=(profile,planId='')=>{
    shopEvent('comparison_request_opened',{providerId:profile?.id||'',planId,compareA:pa?.id,compareB:pb?.id,page:'comparison-page'});
    setRequest({open:true,provider:profile,planId});
  };
  const choice=request.provider;
  const choicePlans=choice?getProviderPlanExamples(choice.id).filter(isCurrentShoppingPlan):[];
  const requestOffer=choice?providerPageRequestOffer(choice.id,choice.name,choicePlans):null;
  const crumbs=[{label:'Home',href:'/'},{label:'Compare',href:'/compare'},...(pa&&pb?[{label:title,href:canonical}]:[])];
  return <>
    <Seo shopping={comparisonShoppingMeta(pa?.name,pb?.name,aPlans,bPlans)} title={pa&&pb?`${pa.name} vs ${pb.name}: Plans, Prices & Availability`:'Compare Internet Providers'}
      description={pa&&pb?comparisonEvidenceMeta(pa,pb,sharedCount):'Compare popular home internet providers side by side. Review plans, starting prices, technology and options near your address.'}
      path={canonical} noindex={!indexEligible}
      jsonLd={[ld.breadcrumbs(crumbs),ld.faq(faqs.map(([q,a])=>({q,a})))]} />
    <div className="fin-matchup-breadcrumb-wrap"><div className="fin-container"><Breadcrumbs items={crumbs}/></div></div>
    {pa&&pb
      ? <MatchupHero pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedCount={sharedCount} providers={providers} onChoose={openRequest}/>
      : <div className="fin-matchup-discovery"><div className="fin-container py-12 sm:py-16">
          <div className="fin-matchup-eyebrow"><GitCompare size={16} aria-hidden="true"/> HEAD-TO-HEAD</div>
          <h1 data-testid="compare-title">Compare internet providers</h1>
          <p>Choose two providers to compare plan examples, advertised speeds and local network coverage.</p>
          <div className="mt-7 max-w-3xl"><Picker providers={providers} a={pa?.id} b={pb?.id}/></div>
        </div></div>}
    {!pair&&<Section title="Compare specific services and connection types" eyebrow="Shopping comparisons"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{PRODUCT_COMPARISON_PATHS.map(p=><Link key={p} to={p} className="rounded-xl border border-line p-4 font-semibold text-electric-deep">{expansionPage(p).name} →</Link>)}</div></Section>}
    {pa&&pb ? <>
      <ShopperSummary pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedCount={sharedCount} onChoose={openRequest}/>
      <Section id="plans" eyebrow="Compare prices" title={`${pa.name} and ${pb.name} internet plan examples`} tone="mist" lede="Compare published plans and check availability at your address.">
        <div className="grid gap-4 lg:grid-cols-2" data-testid="compare-price-cards">
          <ComparisonPlanCards profile={pa} plans={aPlans} onChoose={openRequest}/>
          <ComparisonPlanCards profile={pb} plans={bPlans} onChoose={openRequest}/>
        </div>
      </Section>
      <ComparableTiers pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans}/>
      <ComparisonGuidance pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedStates={sharedStates} onChoose={openRequest}/>
      <Section id="profiles" eyebrow="Connection types" title={`How ${pa.name} and ${pb.name} connect homes`}>
        <div className="grid gap-4 md:grid-cols-2">{[pa,pb].map((p,i)=><div key={p.id} className="fin-matchup-profile-card rounded-lg border-2 bg-white p-6" style={{"--fin-match-accent":comparisonBrandTheme(p.id).accent}}>
          <div className="flex items-center gap-3"><ProviderMark profile={p}/><Link to={`/providers/${p.id}`} className="font-display text-2xl font-bold hover:text-electric">{p.name}</Link></div>
          <div className="mt-3 flex flex-wrap gap-1.5">{p.technologies.map(t=><TechTag key={t} tech={t}/>)}</div>
          <p className="mt-4 text-sm text-slate">{quickLine(p,p.id===pa.id?aPlans:bPlans)}</p>
        </div>)}</div>
      </Section>
      {providerInsights[0]&&providerInsights[1]&&<Section id="connection-comparison" eyebrow="Connection technology" title="Compare reported network technologies" lede="Coverage reports show the connection types each network uses. Check a ZIP to see the local mix.">
        <div className="overflow-x-auto rounded-xl border-2 border-line bg-white" data-testid="compare-national-technology-table"><table className="fin-table min-w-[550px]"><thead><tr><th>Connection type</th><th>{pa.name} ZIP areas</th><th>{pb.name} ZIP areas</th></tr></thead>
          <tbody>{[...new Set([...Object.keys(providerInsights[0].technology_zip_counts||{}),...Object.keys(providerInsights[1].technology_zip_counts||{})])].sort().map(t=><tr key={t}><td className="font-semibold">{t==='dsl'?'DSL':t.replace(/_/g,' ')}</td><td className="fin-mono-num">{(providerInsights[0].technology_zip_counts?.[t]||0).toLocaleString()}</td><td className="fin-mono-num">{(providerInsights[1].technology_zip_counts?.[t]||0).toLocaleString()}</td></tr>)}</tbody>
        </table></div>
      </Section>}
      <Section id="shared" eyebrow="Local choices" title={`Where ${pa.name} and ${pb.name} both report networks`} tone="mist">
        <div className="mb-6 rounded-lg border-2 border-line bg-white p-5" data-testid="compare-full-market-count">
          <p className="font-display text-3xl font-bold text-ink">{sharedCount.toLocaleString()} shared ZIP areas</p>
          <p className="mt-2 text-sm text-slate">Both providers report networks in ZIP areas across {sharedStates} states or territories. See selected local examples and then check your service address.</p>
          {Object.keys(sharedByState).length>0&&<div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="compare-shared-state-directory">{Object.entries(sharedByState).filter(([state])=>canonicalNavigation.has(`/internet/${state.toLowerCase()}`)).sort((a,b)=>b[1]-a[1]).slice(0,24).map(([state,count])=><Link key={state} to={`/internet/${state.toLowerCase()}`} className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-electric-deep hover:border-electric">{state} · {count.toLocaleString()} ZIPs</Link>)}</div>}
        </div>
        {markets.length?<div className="grid gap-6 lg:grid-cols-2" data-testid="compare-markets">{markets.map(m=>{
          const pick=profile=>m.networks.filter(n=>(profile.sourceOperatorIds||[profile.id]).includes(n.providerId)).sort((x,y)=>(y.maxDownMbps??0)-(x.maxDownMbps??0))[0];
          const na=pick(pa),nb=pick(pb);
          const rows=[{key:'reach',label:'Reported reach',value:na?.reportedCoveragePct??null,compareValue:nb?.reportedCoveragePct??null,unit:'%'},{key:'down',label:'Max download',value:na?.maxDownMbps??null,compareValue:nb?.maxDownMbps??null,unit:'Mbps'},{key:'up',label:'Max upload',value:na?.maxUpMbps??null,compareValue:nb?.maxUpMbps??null,unit:'Mbps'}];
          return <article key={m.zip} className="rounded-lg border-2 border-ink bg-white p-6"><Link to={`/zip/${m.zip}`} className="font-display text-xl font-bold hover:text-electric">{m.zip} · {m.areaLabel}, {m.state}</Link><div className="mt-4"><VersusChart rows={rows} aLabel={pa.name} bLabel={pb.name} testId={`compare-versus-${m.zip}`}/></div></article>;
        })}</div>:<EmptyState title="These two networks are not both documented in the same local ZIP markets in our current records." testId="compare-no-shared"/>}
        <div className="mt-8 rounded-lg border-2 border-ink bg-white p-5" data-testid="compare-local-search">
          <h3 className="font-display text-xl font-bold text-ink">See internet options at your address</h3>
          <p className="my-2 text-sm text-slate">Search a ZIP or enter your address to start a request. We'll help you explore the options in your area.</p>
          <LocationSearch variant="compact" testPrefix="compare-local-search"/>
        </div>
      </Section>
      <Section title="Compare more internet options" eyebrow="Find the right plan"><div className="flex flex-wrap gap-3" data-testid="comparison-decision-links">{comparisonDecisionLinks([...(pa.technologies||[]),...(pb.technologies||[])],canonicalNavigation.has).map(([to,label])=><Link key={to} to={to} className="rounded-lg border border-line bg-white px-4 py-3 font-semibold text-electric-deep">{label} →</Link>)}</div></Section>
      <ComparisonAlternatives pa={pa} pb={pb} providers={providers}/>
      <Section id="faq" eyebrow="Frequently asked questions" title={`${pa.name} vs ${pb.name} FAQs`}>
        <div className="mx-auto max-w-4xl divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-testid="compare-faq-list">{faqs.map(([q,answer],i)=><details key={q} open={i===0} className="p-5"><summary className="cursor-pointer font-semibold text-ink">{q}</summary><p className="mt-3 text-sm leading-relaxed text-slate">{answer}</p></details>)}</div>
        <button type="button" className="fin-btn-primary mx-auto mt-6 flex min-h-11 items-center gap-2" onClick={()=>openRequest(null,'')}>Request Service <ArrowRight className="h-4 w-4"/></button>
      </Section>
    </>:<Section id="popular" eyebrow="Popular matchups" title="Compare popular internet providers" lede="Pick two providers to review their reported networks, advertised plan examples and local options.">
      <div data-testid="compare-approved-pairs">{[publishedPairs.slice(0,12),publishedPairs.slice(12)].map((group,i)=>{const cards=<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{group.map(({a,b,nameA,nameB,sharedCount})=><li key={a+b}>
        <Link to={comparisonPath(a,b)}
          className="fin-matchup-discovery-card block h-full rounded-xl border-2 border-line bg-white p-4 text-ink"
          style={{ "--fin-match-accent-a": comparisonBrandTheme(a).accent, "--fin-match-accent-b": comparisonBrandTheme(b).accent }}
          data-testid={`compare-discovery-${a}-${b}`}>
          <div className="fin-matchup-discovery-brands">
            <div className="fin-matchup-discovery-brand"><ProviderMark profile={providers.find(p=>p.id===a)||{id:a,name:nameA}} size="hero" /><span>{nameA}</span></div>
            <span className="fin-matchup-discovery-vs" aria-hidden="true">VS</span>
            <div className="fin-matchup-discovery-brand"><ProviderMark profile={providers.find(p=>p.id===b)||{id:b,name:nameB}} size="hero" /><span>{nameB}</span></div>
          </div>
          <span className="mt-3 block text-xs font-normal text-slate">{sharedCount.toLocaleString()} shared ZIP areas</span>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-ink">View head-to-head comparison <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </Link>
      </li>)}</ul>;return i===0?<div key={i}>{cards}</div>:group.length?<details key={i} className="mt-5 rounded-xl border border-line p-4"><summary className="cursor-pointer font-semibold text-electric-deep">Explore {group.length} more provider comparisons</summary><div className="mt-4">{cards}</div></details>:null;})}</div>
    </Section>}
    <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(v=>({...v,open}))}
      provider={choice?.name||''} providerId={choice?.id||''} operatorIds={choice?.sourceOperatorIds||[]}
      offer={requestOffer} initialPlanId={request.planId}/>
  </>;
}
}{p.priceMonthly.toLocaleString('en-US',{maximumFractionDigits:2})}/mo</strong>{p.shortName&&<span className="block text-xs text-slate">{p.shortName}</span>}{p.terms&&<span className="mt-1 block text-xs text-slate">{p.terms}</span>}{p.sourceUrl?.startsWith('https://')&&<a className="fin-link mt-1 block text-xs" href={p.sourceUrl} target="_blank" rel="noopener noreferrer">Plan source{p.checkedOn?' ('+p.checkedOn+')':''}</a>}</>:<span className="text-slate">No matching listed tier</span>;
  const matched=speeds.filter(speed=>cheapest(a,speed)&&cheapest(b,speed));
  return <Section title={`Compare ${pa.name} and ${pb.name} at the same download speed`} eyebrow="Side-by-side plan prices">
    <p className="mb-4 text-sm text-slate">{matched.length?`Our current plan listings include ${matched.length} matching advertised download speed ${matched.length===1?'tier':'tiers'}. Compare the monthly price and published terms for the same tier; upload speed and service technology may differ.`:'Our current listings do not show an identical advertised download tier for both providers. Compare the tiers below instead of treating different speeds as equivalent.'}</p>
    {speeds.length?<div className="overflow-x-auto rounded-xl border border-line"><table className="fin-table min-w-[540px]" data-testid="compare-equivalent-tiers"><thead><tr><th>Download speed</th><th>{pa.name}</th><th>{pb.name}</th><th>Listed monthly difference</th></tr></thead><tbody>{speeds.map(speed=>{const x=cheapest(a,speed),y=cheapest(b,speed);const gap=x&&y?Math.abs(x.priceMonthly-y.priceMonthly):null;return <tr key={speed}><td className="font-semibold">{labelSpeed(speed)}</td><td>{display(x)}</td><td>{display(y)}</td><td>{gap===null?'Not comparable':gap===0?'Same listed price':`${x.priceMonthly<y.priceMonthly?pa.name:pb.name} is ${gap.toFixed(2)} less`}</td></tr>;})}</tbody></table></div>:<p>Comparable published plan prices are not currently listed for this matchup. Check the providers at your address.</p>}
    <p className="mt-4 text-xs text-slate">These are advertised examples, not guaranteed quotes. Before ordering, verify eligibility, equipment and installation charges, promotional expiration, upload speeds, and data limits.</p>
  </Section>;
}

function ComparisonAlternatives({pa,pb,providers}) {
  const names=new Map(providers.map(p=>[p.id,p.name]));
  const group=(brand,other)=>providers.filter(p=>p.id!==brand.id&&p.id!==other.id).map(p=>({to:comparisonPath(brand.id,p.id),name:p.name})).filter(p=>canonicalNavigation.has(p.to));
  return <Section title="Compare other providers" eyebrow="Related provider matchups">
    <div className="grid gap-4 md:grid-cols-2">{[[pa,pb],[pb,pa]].map(([brand,other])=>{const links=group(brand,other);return links.length?<div key={brand.id} className="rounded-lg border border-line p-4"><h3 className="font-bold text-ink">{names.get(brand.id)||brand.name} alternatives</h3><ul className="mt-3 space-y-2">{links.map(p=><li key={p.to}><Link className="fin-link" to={p.to}>{brand.name} vs {p.name}</Link></li>)}</ul></div>:null;})}</div>
  </Section>;
}

function ComparisonGuidance({pa,pb,aPlans,bPlans,sharedStates,onChoose}) {
  const aMin=comparisonPlanHighlights(aPlans)[0]?.priceMonthly ?? null;
  const bMin=comparisonPlanHighlights(bPlans)[0]?.priceMonthly ?? null;
  const budgetTip=aMin!==null && bMin!==null
    ? `${aMin<bMin?pa.name:bMin<aMin?pb.name:'Both providers'} ${aMin===bMin?'have the same listed starting price':`has the lower listed starting price ($${Math.min(aMin,bMin).toFixed(2)}/mo)`}. Compare the complete plan terms before choosing.`
    : `Explore plans for your area, then choose the price and speed that fit your budget.`;
  return <Section id="which-to-choose" eyebrow="Shopping guide" title={`Which is better for your home: ${pa.name} or ${pb.name}?`} tone="mist">
    <div className="grid gap-4 md:grid-cols-3" data-testid="compare-shopping-guidance">
      {[
        ['For the lowest bill',budgetTip],
        ['For streaming and fast downloads',`Look at the connection technologies and available plan speeds. ${pa.name} and ${pb.name} may use different networks from one community to another.`],
        ['For moving or switching',`Both providers report networks in ${sharedStates} states or territories with some ZIP overlap. Start with your actual service address so we can check alternatives if your first choice is not a fit.`],
      ].map(([title,body])=><article key={title} className="rounded-lg border border-line bg-white p-5"><CheckCircle2 className="h-6 w-6 text-electric-deep"/><h3 className="mt-3 font-display text-lg font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate">{body}</p></article>)}
    </div>
    <button type="button" className="fin-btn-primary mt-6 inline-flex min-h-11 items-center gap-2" onClick={()=>onChoose(null,'')} data-testid="compare-ask-alternatives">Help me compare both providers <ArrowRight className="h-4 w-4" /></button>
  </Section>;
}

function comparisonFaqs(pa,pb,aPlans,bPlans,sharedCount) {
  const priceAnswer=aPlans.length&&bPlans.length
    ? `${pa.name} plans start at ${priceText(aPlans)} and ${pb.name} plans start at ${priceText(bPlans)} in our listings. Offers can vary by address.`
    : `Explore ${pa.name} and ${pb.name} plans for your home. We'll help compare your options.`;
  return [
    [`Which is cheaper, ${pa.name} or ${pb.name}?`,priceAnswer],
    [`Is ${pa.name} faster than ${pb.name}?`,`Compare the advertised plan tiers as well as the technology each provider uses near you. ZIP-area reported network speed is not the same as a plan speed available at every home.`],
    [`Can I get both ${pa.name} and ${pb.name} in my area?`,`Both providers have reported networks in ${sharedCount.toLocaleString()} of the same ZIP areas in our source data. Enter your address to request the best available options.`],
    [`How do I switch from ${pa.name} to ${pb.name}?`,`Select ${pb.name} or your preferred plan and submit the short request form. We'll contact you about the next steps and alternatives. Keep your current service active until the new installation is confirmed.`]
  ];
}

export default function ComparePage() {
  const { pair } = useParams();
  const [a,b] = parsePair(pair);
  const res=useResource(loaders.compare(a,b));
  // Hook must run before early render returns.
  const [request,setRequest]=useState({open:false,provider:null,planId:''});
  if(res.status!=="success") return <Loading />;
  const {providers,pa,pb,markets=[],sharedCount=0,sharedStates=0,sharedByState={},suggestedPairs=[],providerInsights=[]}=res.data;
  const priority=['/compare/verizon-vs-tmobile','/compare/att-vs-xfinity','/compare/hughesnet-vs-starlink','/compare/verizon-vs-xfinity','/compare/starlink-vs-tmobile','/compare/frontier-vs-brightspeed'];
  const order=p=>{const n=priority.indexOf(comparisonPath(p.a,p.b));return n<0?priority.length:n;};
  const publishedPairs=suggestedPairs.filter(({a,b})=>canonicalNavigation.has(comparisonPath(a,b))).sort((a,b)=>order(a)-order(b));
  const title=pa&&pb?`${pa.name} vs ${pb.name}`:'Compare internet providers';
  const aPlans=pa?getProviderPlanExamples(pa.id).filter(isCurrentShoppingPlan):[];
  const bPlans=pb?getProviderPlanExamples(pb.id).filter(isCurrentShoppingPlan):[];
  const canonical=pa&&pb?comparisonPath(pa.id,pb.id):'/compare';
  const indexEligible=pa&&pb?isComparisonIndexEligible(pa.id,pb.id,sharedCount):!pair;
  const faqs=pa&&pb?comparisonFaqs(pa,pb,aPlans,bPlans,sharedCount):[];
  const openRequest=(profile,planId='')=>{
    shopEvent('comparison_request_opened',{providerId:profile?.id||'',planId,compareA:pa?.id,compareB:pb?.id,page:'comparison-page'});
    setRequest({open:true,provider:profile,planId});
  };
  const choice=request.provider;
  const choicePlans=choice?getProviderPlanExamples(choice.id).filter(isCurrentShoppingPlan):[];
  const requestOffer=choice?providerPageRequestOffer(choice.id,choice.name,choicePlans):null;
  const crumbs=[{label:'Home',href:'/'},{label:'Compare',href:'/compare'},...(pa&&pb?[{label:title,href:canonical}]:[])];
  return <>
    <Seo shopping={comparisonShoppingMeta(pa?.name,pb?.name,aPlans,bPlans)} title={pa&&pb?`${pa.name} vs ${pb.name}: Plans, Prices & Availability`:'Compare Internet Providers'}
      description={pa&&pb?comparisonEvidenceMeta(pa,pb,sharedCount):'Compare popular home internet providers side by side. Review plans, starting prices, technology and options near your address.'}
      path={canonical} noindex={!indexEligible}
      jsonLd={[ld.breadcrumbs(crumbs),ld.faq(faqs.map(([q,a])=>({q,a})))]} />
    <div className="fin-matchup-breadcrumb-wrap"><div className="fin-container"><Breadcrumbs items={crumbs}/></div></div>
    {pa&&pb
      ? <MatchupHero pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedCount={sharedCount} providers={providers} onChoose={openRequest}/>
      : <div className="fin-matchup-discovery"><div className="fin-container py-12 sm:py-16">
          <div className="fin-matchup-eyebrow"><GitCompare size={16} aria-hidden="true"/> HEAD-TO-HEAD</div>
          <h1 data-testid="compare-title">Compare internet providers</h1>
          <p>Choose two providers to compare plan examples, advertised speeds and local network coverage.</p>
          <div className="mt-7 max-w-3xl"><Picker providers={providers} a={pa?.id} b={pb?.id}/></div>
        </div></div>}
    {!pair&&<Section title="Compare specific services and connection types" eyebrow="Shopping comparisons"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{PRODUCT_COMPARISON_PATHS.map(p=><Link key={p} to={p} className="rounded-xl border border-line p-4 font-semibold text-electric-deep">{expansionPage(p).name} →</Link>)}</div></Section>}
    {pa&&pb ? <>
      <ShopperSummary pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedCount={sharedCount} onChoose={openRequest}/>
      <Section id="plans" eyebrow="Compare prices" title={`${pa.name} and ${pb.name} internet plan examples`} tone="mist" lede="Compare published plans and check availability at your address.">
        <div className="grid gap-4 lg:grid-cols-2" data-testid="compare-price-cards">
          <ComparisonPlanCards profile={pa} plans={aPlans} onChoose={openRequest}/>
          <ComparisonPlanCards profile={pb} plans={bPlans} onChoose={openRequest}/>
        </div>
      </Section>
      <ComparisonGuidance pa={pa} pb={pb} aPlans={aPlans} bPlans={bPlans} sharedStates={sharedStates} onChoose={openRequest}/>
      <Section id="profiles" eyebrow="Connection types" title={`How ${pa.name} and ${pb.name} connect homes`}>
        <div className="grid gap-4 md:grid-cols-2">{[pa,pb].map((p,i)=><div key={p.id} className="fin-matchup-profile-card rounded-lg border-2 bg-white p-6" style={{"--fin-match-accent":comparisonBrandTheme(p.id).accent}}>
          <div className="flex items-center gap-3"><ProviderMark profile={p}/><Link to={`/providers/${p.id}`} className="font-display text-2xl font-bold hover:text-electric">{p.name}</Link></div>
          <div className="mt-3 flex flex-wrap gap-1.5">{p.technologies.map(t=><TechTag key={t} tech={t}/>)}</div>
          <p className="mt-4 text-sm text-slate">{quickLine(p,p.id===pa.id?aPlans:bPlans)}</p>
        </div>)}</div>
      </Section>
      {providerInsights[0]&&providerInsights[1]&&<Section id="connection-comparison" eyebrow="Connection technology" title="Compare reported network technologies" lede="Coverage reports show the connection types each network uses. Check a ZIP to see the local mix.">
        <div className="overflow-x-auto rounded-xl border-2 border-line bg-white" data-testid="compare-national-technology-table"><table className="fin-table min-w-[550px]"><thead><tr><th>Connection type</th><th>{pa.name} ZIP areas</th><th>{pb.name} ZIP areas</th></tr></thead>
          <tbody>{[...new Set([...Object.keys(providerInsights[0].technology_zip_counts||{}),...Object.keys(providerInsights[1].technology_zip_counts||{})])].sort().map(t=><tr key={t}><td className="font-semibold">{t==='dsl'?'DSL':t.replace(/_/g,' ')}</td><td className="fin-mono-num">{(providerInsights[0].technology_zip_counts?.[t]||0).toLocaleString()}</td><td className="fin-mono-num">{(providerInsights[1].technology_zip_counts?.[t]||0).toLocaleString()}</td></tr>)}</tbody>
        </table></div>
      </Section>}
      <Section id="shared" eyebrow="Local choices" title={`Where ${pa.name} and ${pb.name} both report networks`} tone="mist">
        <div className="mb-6 rounded-lg border-2 border-line bg-white p-5" data-testid="compare-full-market-count">
          <p className="font-display text-3xl font-bold text-ink">{sharedCount.toLocaleString()} shared ZIP areas</p>
          <p className="mt-2 text-sm text-slate">Both providers report networks in ZIP areas across {sharedStates} states or territories. See selected local examples and then check your service address.</p>
          {Object.keys(sharedByState).length>0&&<div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="compare-shared-state-directory">{Object.entries(sharedByState).filter(([state])=>canonicalNavigation.has(`/internet/${state.toLowerCase()}`)).sort((a,b)=>b[1]-a[1]).slice(0,24).map(([state,count])=><Link key={state} to={`/internet/${state.toLowerCase()}`} className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-electric-deep hover:border-electric">{state} · {count.toLocaleString()} ZIPs</Link>)}</div>}
        </div>
        {markets.length?<div className="grid gap-6 lg:grid-cols-2" data-testid="compare-markets">{markets.map(m=>{
          const pick=profile=>m.networks.filter(n=>(profile.sourceOperatorIds||[profile.id]).includes(n.providerId)).sort((x,y)=>(y.maxDownMbps??0)-(x.maxDownMbps??0))[0];
          const na=pick(pa),nb=pick(pb);
          const rows=[{key:'reach',label:'Reported reach',value:na?.reportedCoveragePct??null,compareValue:nb?.reportedCoveragePct??null,unit:'%'},{key:'down',label:'Max download',value:na?.maxDownMbps??null,compareValue:nb?.maxDownMbps??null,unit:'Mbps'},{key:'up',label:'Max upload',value:na?.maxUpMbps??null,compareValue:nb?.maxUpMbps??null,unit:'Mbps'}];
          return <article key={m.zip} className="rounded-lg border-2 border-ink bg-white p-6"><Link to={`/zip/${m.zip}`} className="font-display text-xl font-bold hover:text-electric">{m.zip} · {m.areaLabel}, {m.state}</Link><div className="mt-4"><VersusChart rows={rows} aLabel={pa.name} bLabel={pb.name} testId={`compare-versus-${m.zip}`}/></div></article>;
        })}</div>:<EmptyState title="These two networks are not both documented in the same local ZIP markets in our current records." testId="compare-no-shared"/>}
        <div className="mt-8 rounded-lg border-2 border-ink bg-white p-5" data-testid="compare-local-search">
          <h3 className="font-display text-xl font-bold text-ink">See internet options at your address</h3>
          <p className="my-2 text-sm text-slate">Search a ZIP or enter your address to start a request. We'll help you explore the options in your area.</p>
          <LocationSearch variant="compact" testPrefix="compare-local-search"/>
        </div>
      </Section>
      <Section title="Compare more internet options" eyebrow="Find the right plan"><div className="flex flex-wrap gap-3" data-testid="comparison-decision-links">{comparisonDecisionLinks([...(pa.technologies||[]),...(pb.technologies||[])],canonicalNavigation.has).map(([to,label])=><Link key={to} to={to} className="rounded-lg border border-line bg-white px-4 py-3 font-semibold text-electric-deep">{label} →</Link>)}</div></Section>
      <Section id="faq" eyebrow="Frequently asked questions" title={`${pa.name} vs ${pb.name} FAQs`}>
        <div className="mx-auto max-w-4xl divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-testid="compare-faq-list">{faqs.map(([q,answer],i)=><details key={q} open={i===0} className="p-5"><summary className="cursor-pointer font-semibold text-ink">{q}</summary><p className="mt-3 text-sm leading-relaxed text-slate">{answer}</p></details>)}</div>
        <button type="button" className="fin-btn-primary mx-auto mt-6 flex min-h-11 items-center gap-2" onClick={()=>openRequest(null,'')}>Request Service <ArrowRight className="h-4 w-4"/></button>
      </Section>
    </>:<Section id="popular" eyebrow="Popular matchups" title="Compare popular internet providers" lede="Pick two providers to review their reported networks, advertised plan examples and local options.">
      <div data-testid="compare-approved-pairs">{[publishedPairs.slice(0,12),publishedPairs.slice(12)].map((group,i)=>{const cards=<ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{group.map(({a,b,nameA,nameB,sharedCount})=><li key={a+b}>
        <Link to={comparisonPath(a,b)}
          className="fin-matchup-discovery-card block h-full rounded-xl border-2 border-line bg-white p-4 text-ink"
          style={{ "--fin-match-accent-a": comparisonBrandTheme(a).accent, "--fin-match-accent-b": comparisonBrandTheme(b).accent }}
          data-testid={`compare-discovery-${a}-${b}`}>
          <div className="fin-matchup-discovery-brands">
            <div className="fin-matchup-discovery-brand"><ProviderMark profile={providers.find(p=>p.id===a)||{id:a,name:nameA}} size="hero" /><span>{nameA}</span></div>
            <span className="fin-matchup-discovery-vs" aria-hidden="true">VS</span>
            <div className="fin-matchup-discovery-brand"><ProviderMark profile={providers.find(p=>p.id===b)||{id:b,name:nameB}} size="hero" /><span>{nameB}</span></div>
          </div>
          <span className="mt-3 block text-xs font-normal text-slate">{sharedCount.toLocaleString()} shared ZIP areas</span>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-ink">View head-to-head comparison <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
        </Link>
      </li>)}</ul>;return i===0?<div key={i}>{cards}</div>:group.length?<details key={i} className="mt-5 rounded-xl border border-line p-4"><summary className="cursor-pointer font-semibold text-electric-deep">Explore {group.length} more provider comparisons</summary><div className="mt-4">{cards}</div></details>:null;})}</div>
    </Section>}
    <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(v=>({...v,open}))}
      provider={choice?.name||''} providerId={choice?.id||''} operatorIds={choice?.sourceOperatorIds||[]}
      offer={requestOffer} initialPlanId={request.planId}/>
  </>;
}

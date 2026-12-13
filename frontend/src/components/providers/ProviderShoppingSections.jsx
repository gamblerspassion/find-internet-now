import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import { PromotionTerms } from './PromotionTerms';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronDown, GitCompare } from 'lucide-react';
import { Section } from '@/components/layout/Primitives';
import { PartnerCheckoutLink } from '@/components/providers/PartnerCheckoutLink';
import { shopEvent } from '@/analytics/shopEvents.mjs';
import { groupProviderPlans } from '@/content/providerServiceFamilies.mjs';
import { providerBrandCssVars } from '@/content/providerVisualTheme.mjs';
import { ProviderMark } from '@/components/providers/ProviderMark';
import { comparisonPath } from '@/content/comparisonSeo.mjs';

function speedLabel(value) {
  if (!Number.isFinite(value) || value <= 0) return 'Speed varies';
  return value >= 1000 ? `${value/1000} Gig` : `${value} Mbps`;
}

/** Standout plan picker is visible by default; it no longer hides in a <details>. */
export function ProviderPlanCards({ profile, plans = [], program = null, onChoose, sales = false }) {
  const [showAll, setShowAll] = useState(sales);
  const displayPlans=plans.filter(p=>!p.isHistoricalExample&&!p.isDemo);
  const groups=groupProviderPlans(displayPlans,profile.id);
  const hiddenCount=groups.reduce((n,g)=>n+Math.max(0,g.plans.length-3),0);
  const hasPlans = displayPlans.length > 0;
  return <Section id="plans" className={sales?"fin-sales-plans":""} eyebrow={sales?undefined:"Plans & prices"} title={sales?(hasPlans?"Choose your internet plan":"Request internet service"):`${profile.name} internet plans & prices`} lede={sales?undefined:hasPlans
    ? `Explore ${displayPlans.length} internet plan ${displayPlans.length===1?'option':'options'}, compare speeds and prices, and select the offer you like.`
    : `Explore ${profile.name} as a local internet option. Enter your address to request available providers and prices.`} tone="mist">
    {hasPlans ? <>
      <div className="fin-profile-plan-groups" data-testid="provider-plan-cards">
        {groups.map(group=><section key={group.key} id={`provider-family-${group.key}`} className="fin-profile-plan-family" style={providerBrandCssVars(profile.id)}><div className="fin-profile-family-heading"><h3>{group.label}</h3><span>{group.plans.length} plan {group.plans.length===1?"example":"examples"}</span></div><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{group.plans.map((p,i) => <article data-fin-disclosure-item="" hidden={!showAll && i>=3} key={p.planId} style={providerBrandCssVars(profile.id)} className="fin-premium-plan-card fin-profile-plan-card flex h-full flex-col bg-white p-5" data-testid={`provider-plan-${p.planId}`}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="fin-profile-plan-badge rounded px-2 py-1 text-[11px] font-bold">{p.programName}</span>
            {p.isHistoricalExample?<span className="rounded bg-mist px-2 py-1 text-[11px] font-bold text-slate">Earlier price example</span>:p.marketSpecificPromotion?<span className="rounded bg-mist px-2 py-1 text-[11px] font-bold text-slate">Select-market offer</span>:i===0 && !p.isHistoricalExample && p.priceMonthly === Math.min(...plans.filter(t=>!t.marketSpecificPromotion&&!t.isHistoricalExample&&t.priceMonthly>0).map(t=>t.priceMonthly)) && <span className="rounded bg-mist px-2 py-1 text-[11px] font-bold text-slate">Published starting price</span>}
          </div>
          <h4 className="mt-4 font-display text-xl font-extrabold leading-tight text-ink">{p.shortName}</h4>
          <div className="mt-3 flex items-baseline gap-1"><span className="fin-premium-plan-price font-display text-3xl font-extrabold text-ink">${Number(p.priceMonthly).toFixed(2)}</span><span className="text-sm text-slate">/mo</span></div>
          <p className="mt-2 text-sm font-semibold text-electric-deep">{p.cardHeadline || `${speedLabel(p.downloadMbps)} advertised download speed`}</p>
          {p.priceNote&&<p className="mt-1 text-xs text-slate">{p.priceNote}</p>}
          <div className="mt-3 flex-1 border-t border-line pt-3">
            {(p.terms||p.sourceUrl)&&<PromotionTerms className="fin-provider-offer-terms" programId={p.programId} speed={p.downloadMbps} planId={p.planId} eligible={!p.isHistoricalExample&&!p.isDemo} terms={p.terms} sourceUrl={p.sourceUrl}/>}

          </div>
          <button type="button" onClick={() => { shopEvent('provider_plan_selected',{providerId:profile.id,programId:p.programId,planId:p.planId});onChoose(p.planId); }} className="fin-btn-primary mt-5 flex min-h-11 w-full items-center justify-center gap-2" data-testid={`provider-plan-request-${p.planId}`}>{sales?"Get Connected":"Request This Plan"} <ArrowRight className="h-4 w-4" /></button>
        </article>)}</div></section>)}
      </div>
      {!sales&&hiddenCount>0&&!showAll&&<button type="button" className="fin-btn-secondary mt-6 inline-flex items-center gap-2" onClick={()=>setShowAll(true)} data-testid="provider-show-all-plans">See all {displayPlans.length} plan examples <ChevronDown className="h-4 w-4" /></button>}
      <p className="mt-4 max-w-4xl text-xs text-slate" data-testid="provider-plan-pricing-note">Plan prices are advertised examples; offers, discounts, equipment and availability vary by location. We’ll help you find an option that works for your address.</p>
    </> : <div className="grid gap-4 rounded-xl border-2 border-line bg-white p-6 sm:grid-cols-[1fr_auto] sm:items-center" data-testid="provider-no-price-catalog">
      <div><h3 className="font-display text-xl font-extrabold text-ink">Explore your internet options</h3><p className="mt-1 text-sm text-slate">Tell us your address and what you need. We’ll check {profile.name} service options for your home.</p></div>
      <button type="button" className="fin-btn-primary min-h-11" onClick={()=>onChoose('')}>Request Service <ArrowRight className="ml-2 inline h-4 w-4" /></button>
    </div>}
    {program?.id==='starlink'&&<div className="mt-5"><PartnerCheckoutLink program={program} className="fin-btn-secondary inline-flex min-h-11 items-center gap-2">Check Starlink directly</PartnerCheckoutLink></div>}
  </Section>;
}

export function ProviderBuyingGuide({ profile, content, onChoose }) {
  return <Section id="buyer-guide" eyebrow="Choose with confidence" title={`What to know before choosing ${profile.name}`} lede={content.lead}>
    <div className="grid gap-4 md:grid-cols-3" data-testid="provider-shopping-guide">
      {content.advice.map(([title,description])=><article key={title} className="rounded-xl border border-line bg-white p-5"><div className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 shrink-0 text-electric-deep" /><h3 className="font-display text-lg font-bold text-ink">{title}</h3></div><p className="mt-3 text-sm leading-relaxed text-slate">{description}</p></article>)}
    </div>
    <button type="button" className="fin-btn-primary mt-6 inline-flex min-h-11 items-center gap-2" onClick={()=>onChoose('')} data-testid="provider-guide-request">Find my best option <ArrowRight className="h-4 w-4" /></button>
  </Section>;
}

export function ProviderComparisons({ profile, comparisons = [] }) {
  return <Section id="compare" eyebrow="Compare your choices" title={`${profile.name} vs other internet providers`} lede={`See which networks overlap with ${profile.name} in the reported ZIP markets, then check your address to narrow the options.`} tone="mist">
    {comparisons.length>0?<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-testid="provider-comparison-cards">{comparisons.filter(c=>canonicalNavigation.has(comparisonPath(profile.id,c.id))).slice(0,4).map(c=><Link key={c.id} to={comparisonPath(profile.id,c.id)} className="rounded-lg border border-line bg-white p-4 hover:border-electric hover:bg-ice"><div className="flex items-center gap-2 text-electric-deep"><GitCompare className="h-4 w-4"/><span className="text-xs font-semibold">Provider comparison</span></div><div className="fin-provider-pair-logos"><ProviderMark profile={profile} size="md"/><span>VS</span><ProviderMark profile={{id:c.id,name:c.name}} size="md"/></div><h3 className="mt-2 font-display text-base font-extrabold text-ink">{profile.name} vs {c.name}</h3><p className="mt-2 text-xs text-slate">Both reported in {c.sharedZips.toLocaleString()} ZIP areas</p><span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-electric-deep">Compare options <ArrowRight className="h-3.5 w-3.5"/></span></Link>)}</div>
    : <p className="rounded border border-line bg-white p-4 text-sm text-slate">Use the ZIP search above to compare providers in your specific area.</p>}
    <Link to="/compare" className="fin-btn-secondary mt-6 inline-flex min-h-11 items-center gap-2">See more provider comparisons <ArrowRight className="h-4 w-4" /></Link>
  </Section>;
}

export function ProviderFaq({ profile, faqs = [], onChoose }) {
  return <Section id="questions" eyebrow="Frequently asked questions" title={`${profile.name} internet FAQs`}>
    <div className="mx-auto max-w-4xl divide-y divide-line overflow-hidden rounded-xl border border-line bg-white" data-testid="provider-faq-list">
      {faqs.map(([q,a],i)=><details key={q} open={i===0} className="group px-5 py-4"><summary className="cursor-pointer font-semibold text-ink">{q}</summary><p className="mt-3 text-sm leading-relaxed text-slate">{a}</p></details>)}
    </div>
    <div className="mt-8 rounded-xl border-2 border-electric bg-ice p-6 text-center"><h3 className="font-display text-xl font-extrabold text-ink">Ready to compare {profile.name} plans?</h3><p className="mt-2 text-sm text-slate">Send your service address and preferred plan. We'll help with the next step or a suitable alternative.</p><button type="button" className="fin-btn-primary mt-4 min-h-11" onClick={()=>onChoose('')} data-testid="provider-faq-request">Request Service <ArrowRight className="ml-1.5 inline h-4 w-4" /></button></div>
  </Section>;
}

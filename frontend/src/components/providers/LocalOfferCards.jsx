import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Section } from "@/components/layout/Primitives";
import { ProviderMark } from "@/components/providers/ProviderMark";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { getProviderPlanExamples } from "@/content/providerPlans.mjs";
import { scopedPublishedPlans } from "@/content/providerCommercePresentation.mjs";
import { customerPlanTerms } from "@/content/customerPlanPresentation.mjs";

/** Local shopping layer: only brands supplied by verified page-level market joins.
 * Prices are dated examples and requests go to the existing three-step intake.
 */
export function LocalOfferCards({ place, brands = [], onChoose, limit = 6, id = "local-offers", state = "" }) {
  const visible = brands.slice(0, limit);
  if (!visible.length) return <Section id={id} eyebrow="Internet options" title={`Let's find internet plans in ${place}`} tone="mist">
    <div className="rounded-xl border-2 border-electric bg-white p-6" data-testid="local-offers-helpful-fallback">
      <h3 className="font-display text-xl font-extrabold text-ink">Find a plan that fits your home</h3>
      <p className="mt-2 text-sm text-slate">Tell us where you need service and what you're looking for. We can help compare internet providers, prices and speeds.</p>
      <button type="button" className="fin-btn-primary mt-4 min-h-11" onClick={()=>onChoose(null,'')}>Find my internet options <ArrowRight className="ml-1 inline h-4 w-4" /></button>
    </div>
  </Section>;
  return <Section id={id} eyebrow="Compare offers" title={`Explore internet plans in ${place}`}
    lede="Browse local internet providers, compare plan prices and choose the offer you like." tone="mist">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="local-shopping-plan-cards">
      {visible.map(b => {
        const plans = scopedPublishedPlans(getProviderPlanExamples(b.id,state,b.technology),{brandId:b.id,technologies:b.technology?[b.technology]:[]}).slice(0, 2);
        const priced = plans.length > 0;
        return <article key={b.id} className="fin-brand-plan-card fin-premium-plan-card flex flex-col rounded-xl border-2 border-line bg-white p-5 shadow-sm" style={providerBrandCssVars(b.id)} data-testid={`local-offers-${b.id}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3"><ProviderMark profile={{id:b.id,name:b.name}} size="hero" /><div className="min-w-0"><h3 className="font-display text-xl font-extrabold text-ink">{b.name}</h3>
            {b.subtitle && <p className="mt-1 text-xs text-slate">{b.subtitle}</p>}</div></div>
            <CheckCircle2 className="h-5 w-5 shrink-0 text-electric-deep" aria-hidden="true" />
          </div>
          {priced ? <div className="mt-4 flex-1 space-y-2">{plans.map(plan =>
            <div key={plan.planId} className="fin-premium-plan-option rounded-lg border border-line bg-ice p-3">
              <div className="flex items-start justify-between gap-2"><p className="text-sm font-bold leading-tight text-ink">{plan.shortName}</p><p className="fin-premium-plan-price shrink-0 font-extrabold text-ink">${Number(plan.priceMonthly).toFixed(2)}<span className="font-normal text-slate">/mo</span></p></div>
              {plan.marketSpecificPromotion && <p className="mt-1 text-[11px] font-semibold text-slate">Select markets only — address check required</p>}
              {customerPlanTerms(plan.terms) && <p className="mt-1 text-xs leading-relaxed text-slate">{customerPlanTerms(plan.terms)}</p>}
              <button type="button" onClick={() => onChoose(b, plan.planId)} className="mt-2 text-xs font-bold text-electric-deep underline underline-offset-2" data-testid={`local-choose-${b.id}-${plan.planId}`}>Request this plan →</button>
            </div>)}
          </div> : <div className="mt-4 flex-1 rounded-lg bg-ice p-4"><p className="font-semibold text-ink">See plans for your address</p><p className="mt-2 text-xs text-slate">We can check current options and prices for {b.name}.</p></div>}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" className="fin-btn-primary inline-flex min-h-11 flex-1 items-center justify-center gap-2" onClick={() => onChoose(b, '')} data-testid={`local-request-${b.id}`}>Get {b.name} options <ArrowRight className="h-4 w-4" /></button>
            {b.href && <Link to={b.href} className="fin-link text-xs font-semibold">Local details</Link>}
          </div>
        </article>;
      })}
    </div>
    {brands.length > limit && <p className="mt-4 text-sm text-slate">More locally reported providers appear in the provider directory below.</p>}
    <p className="mt-4 text-xs text-slate">Choose a plan you like. We’ll confirm pricing and installation for your address.</p>
  </Section>;
}

export function LocalShoppingFaq({ place, providersCount, zipCount, onRequest, provider = "" }) {
  const name = provider || "internet providers";
  const faqs = [
    [`How do I compare ${name} in ${place}?`, `Start with the providers reported in ${place}, review their plan examples, and send your address to request current options. We can help you compare alternatives.`],
    [`Are the advertised internet prices the same everywhere in ${place}?`, `Not always. Prices, promotions, speeds, equipment and discounts may differ by service address. Use the listed plans to find the speed and price that work for your budget.`],
    [`What if my first-choice provider is not available?`, `We can review another provider serving the area and follow up with options that better fit your home and budget.`],
  ];
  return <Section id="local-shopping-faq" eyebrow="Your questions" title={`Internet shopping FAQs for ${place}`}>
    {Number.isFinite(zipCount) && zipCount > 0 && <p className="mx-auto mb-4 max-w-4xl text-sm text-slate" data-testid="local-shopping-faq-market-context">Our local research includes {zipCount.toLocaleString()} ZIP areas{providersCount > 1 ? ` and ${providersCount} consumer provider brands` : ''} associated with {place}.</p>}
    <div className="mx-auto max-w-4xl divide-y divide-line rounded-xl border border-line bg-white" data-testid="local-shopping-faq-list">
      {faqs.map(([q,a]) => <details key={q} className="p-4"><summary className="cursor-pointer font-semibold text-ink">{q}</summary><p className="mt-2 text-sm leading-relaxed text-slate">{a}</p></details>)}
    </div>
    {onRequest && <div className="mt-6 text-center"><button type="button" className="fin-btn-primary min-h-11" onClick={onRequest}>Compare options for my address <ArrowRight className="ml-2 inline-block h-4 w-4" /></button></div>}
  </Section>;
}

export function localShoppingFaqData(place, provider = "") {
  const name = provider || "internet providers";
  return [
    {q:`How do I compare ${name} in ${place}?`,a:`Review reported providers and their plan examples for ${place}, then send your address to request current options.`},
    {q:`Are internet prices the same everywhere in ${place}?`,a:`Pricing, promotions, speeds and plan eligibility vary by service address and provider.`},
    {q:`What happens if my first-choice provider doesn't work out?`,a:`We can review another provider and help you compare alternatives available in the area.`},
  ];
}

import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { shopEvent } from '@/analytics/shopEvents.mjs';
import { availableCityOfferFilters, filterCityOffers } from '@/content/cityOfferTechnology.mjs';
import { Section } from '@/components/layout/Primitives';
import { ProviderMark, fmtMbps } from '@/components/providers/ProviderMark';
import { providerBrandCssVars } from '@/content/providerVisualTheme.mjs';
import { getProviderPlanExamples } from '@/content/providerPlans.mjs';
import { featuredOfferPresentation } from "@/content/featuredOfferPresentation.mjs";
import { cityProgramLogo, cityPriceParts } from '@/content/cityOfferBranding.mjs';
import { offerRailState, nextOfferRailScroll } from '@/content/localShoppingPresentation.mjs';

/** Displays actual city commercial programs, including single-program markets,
 * separate AT&T Fiber vs Internet Air, and Starlink's tracked handoff.
 */
export function CityPartnerOffers({ place, state, programs = [], onChoose, compact = false, selectedZip = null, onClearZip, showFilters = true, leadingProgramId }) {
  const [activeFilter, setActiveFilter] = useState('all');
  const listRef = useRef(null);
  const [scrollState, setScrollState] = useState({ more: false, back: false });
  const filters = availableCityOfferFilters(programs);
  const activeCategory = filters.some(f => f.id === activeFilter) ? activeFilter : 'all';
  const visiblePrograms = filterCityOffers(programs, activeCategory);
  const programKey = visiblePrograms.map(p => p.id).join('|');
  useEffect(() => {
    const list = listRef.current;
    if (!compact || !list) return;
    const sync = () => setScrollState(offerRailState(list));
    list.scrollTop = 0;
    sync();
    list.addEventListener('scroll', sync, {passive:true});
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    resize?.observe(list);
    for (const child of list.children) resize?.observe(child);
    window.addEventListener('resize', sync);
    return () => { resize?.disconnect(); list.removeEventListener('scroll', sync); window.removeEventListener('resize', sync); };
  }, [compact, place, selectedZip, programKey]);
  const browseMore = () => {
    const list = listRef.current;
    if (!list) return;
    // Scroll only the offer rail, not the page or map.
    list.scrollTop = nextOfferRailScroll(list);
  };
  if (!programs.length) return null;
  if (compact) return <section id="city-partner-offers" className="fin-city-hero-offers" aria-label={`Internet offers in ${place}`} data-testid="city-partner-programs">
    <div className="fin-city-offers-top">
      <h2 className="fin-results-list-heading"><span className="fin-city-offers-heading-icon" aria-hidden="true">✦</span> Featured providers</h2>
      <div className="fin-city-offers-controls">
        {visiblePrograms.length > 1 && <span className="fin-city-offers-count" role="status">{visiblePrograms.length} options</span>}
        {selectedZip && onClearZip && <button type="button" className="fin-city-selected-zip" onClick={onClearZip} data-testid="city-offers-clear-zip">ZIP {selectedZip} <span aria-hidden="true">×</span><span className="sr-only"> — show all local options</span></button>}
        {(scrollState.more || scrollState.back) && <button type="button" className="fin-city-browse-offers" onClick={browseMore} aria-controls="city-offer-rail" data-testid="city-browse-more-offers">{scrollState.more ? <>More options <ChevronDown size={15} aria-hidden="true"/></> : <>Back to first <ChevronUp size={15} aria-hidden="true"/></>}</button>}
      </div>
    </div>
    {showFilters && filters.length > 0 && <div className="fin-city-offer-filters" role="group" aria-label="Filter internet options by connection type" data-testid="city-hero-tech-filters">
      {filters.map(filter => <button type="button" key={filter.id}
        onClick={() => { setActiveFilter(filter.id); shopEvent('city_offer_filter', {category: filter.id, page:'city-hero'}); }} aria-pressed={activeCategory === filter.id}
        className={`fin-city-offer-filter ${activeCategory === filter.id ? 'is-active' : ''}`}>{filter.label}</button>)}
    </div>}
    <div className="fin-city-hero-offer-list" id="city-offer-rail" role="region" ref={listRef} tabIndex={scrollState.more || scrollState.back ? 0 : undefined} aria-label={`Internet options in ${place}`} data-testid="city-offers-scroll-list">
      {visiblePrograms.map(program => {
        const plans = getProviderPlanExamples(program.brandId, state, program.technology)
          .filter(p => p.programId === program.id && p.isHistoricalExample !== true && !p.marketSpecificPromotion)
          .slice(0, 2);
        const selected = { id: program.brandId, name: program.name, programId: program.id, technology:program.technology };
        const featured = program.id === (leadingProgramId||programs[0]?.id);
        const display = featuredOfferPresentation(program, state, plans);
        const price = cityPriceParts(display.price?.amount);
        return <article key={program.id}
          className={`fin-city-hero-offer fin-results-provider-card fin-premium-card is-orderable ${featured ? 'is-featured is-leading-offer' : ''}`}
          style={providerBrandCssVars(program.brandId)} data-testid={`city-program-${program.id}`}>
          <div className="fin-compact-card-info">
          <div className="fin-city-hero-offer-brand fin-results-provider-identity fin-results-static-identity">
            <span className="fin-city-hero-offer-logo fin-premium-logo">
              <ProviderMark profile={{id:program.brandId,name:program.name,logoUrl:cityProgramLogo(program)}} size="hero" />
            </span>
            <div className="fin-city-hero-offer-info fin-results-provider-labels min-w-0">
              {featured && <span className="fin-city-hero-featured-badge" data-testid="city-featured-provider-badge">✦ FEATURED</span>}
              <h3 className="fin-results-provider-name">{program.name}</h3>
              <span className="fin-results-provider-kind">{display.serviceType}{program.coverageText&&<span className="fin-coverage-inline" title="Reported local footprint; ZIP counts are not household coverage"> · {program.coverageText}</span>}</span>
              
            </div>
          </div>
          <div className="fin-results-provider-speed"><span className="fin-results-metric-eyebrow">{display.eyebrow}</span><strong>{display.benefit || (display.maxDown ? fmtMbps(display.maxDown) : 'See available speeds')}</strong></div>
          {program.coverageText&&<span className="fin-compact-card-coverage">{program.coverageText}</span>}
          </div>
          <div className="fin-compact-card-shop">
          <div className={`fin-city-hero-offer-price fin-results-provider-price ${price ? 'has-price' : 'no-price'}`}>
            {price ? <><span className="fin-results-metric-eyebrow">Starting at</span>
              <div className="fin-city-price-value" aria-label={`Starting at $${display.price.amount.toFixed(2)} per month`}>
                <strong>${price.whole}{price.cents}<small>/mo</small></strong>
              </div><details className="fin-offer-terms"><summary>Offer terms</summary><span>{display.price.terms}</span></details></> : <><span className="fin-results-metric-eyebrow">Plans</span><strong className="fin-results-provider-no-price">See available prices</strong></>}
          </div>
          <div className="fin-results-provider-action">
          {program.checkoutHref ? <a href={program.checkoutHref} rel="noopener noreferrer sponsored" target="_blank" className="fin-results-order-button fin-city-offer-cta"
              onClick={() => shopEvent('provider_checkout_handoff', {page:'city-hero',providerId:program.brandId,programId:program.id})} aria-label={`Order ${program.name}`}>{`Order ${program.name}`} <ArrowRight size={16} aria-hidden="true"/></a>
            : <button type="button" className="fin-results-order-button fin-city-offer-cta" onClick={() => {
                shopEvent('request_opened', {page:'city-hero',providerId:program.brandId,programId:program.id,planId:display.planId});
                onChoose(selected, display.planId);
              }} aria-label={`Get Connected — ${program.name}`}>Get Connected <ArrowRight size={16} aria-hidden="true"/></button>}
          </div>
          </div>
        </article>;
      })}
    </div>
  </section>;
  return <Section id="city-partner-offers" eyebrow="Internet options" title={`Explore internet options in ${place}`} tone="mist">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="city-partner-programs">
      {programs.map(program => {
        const plans = getProviderPlanExamples(program.brandId, state, program.technology)
          .filter(p => p.programId === program.id && p.isHistoricalExample !== true && !p.marketSpecificPromotion).slice(0,2);
        const selected = { id: program.brandId, name: program.name, programId: program.id, technology:program.technology };
        return <article key={program.id} className="fin-brand-plan-card fin-premium-plan-card flex flex-col rounded-xl border-2 border-line bg-white p-5 shadow-sm"
          style={providerBrandCssVars(program.brandId)} data-testid={`city-program-${program.id}`}>
          <div className="flex items-center gap-3"><ProviderMark profile={{id:program.brandId,name:program.name,logoUrl:cityProgramLogo(program)}} size="hero" />
            <div><h3 className="font-display text-lg font-extrabold text-ink">{program.name}</h3>
              <p className="text-xs text-slate">{program.zips.length} associated ZIP {program.zips.length === 1 ? 'area' : 'areas'}{program.coverageText&&<span className="fin-coverage-inline"> · {program.coverageText}</span>}</p></div>
          </div>
          <div className="mt-4 flex-1 space-y-2">{plans.length ? plans.map(plan =>
            <button key={plan.planId} onClick={() => onChoose(selected,plan.planId)} className="block w-full rounded-lg border border-line bg-ice p-3 text-left hover:border-electric">
              <span className="block text-sm font-bold text-ink">{plan.shortName} · ${Number(plan.priceMonthly).toFixed(2)}/mo</span>
              <span className="text-xs text-slate">Request this plan →</span>
            </button>) : <p className="rounded-lg bg-ice p-3 text-sm text-slate">Explore {program.name} options for this area.</p>}</div>
          {program.checkoutHref ? <a href={program.checkoutHref} rel="noopener noreferrer sponsored" target="_blank"
            className="fin-btn-primary mt-4 inline-flex min-h-11 items-center justify-center gap-2">Explore Starlink <ArrowRight size={16} /></a>
            : <button type="button" className="fin-btn-primary mt-4 inline-flex min-h-11 items-center justify-center gap-2"
                onClick={() => onChoose(selected,'')}>Get {program.name} options <ArrowRight size={16} /></button>}
        </article>;
      })}
    </div>
  </Section>;
}

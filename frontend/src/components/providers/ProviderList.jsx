import { useEffect, useState } from "react";
import { ProviderCard } from "./ProviderCard";
import { MobileCompareTray } from "./MobileCompareTray";
import { TechChips } from "./TechChips";
import { EmptyState } from "@/components/layout/Primitives";
import { useSelection } from "@/hooks/useSelection";
import { Filter } from "lucide-react";
import { initialProviderPreviewCount, nextProviderExtraCount } from "./providerDisplay.mjs";

const isOrderable = option => Boolean(option.partnerCandidate || option.offer?.sellable === true || option.checkoutHref);

/** Featured orderable options first, FCC-only reporting remains accessible below. */
export function ProviderList({ options, onCheck, scope = "panel", showFilters = true, initialLimit = 6, zip = "", state = "", intent = "", partnerChoices = null }) {
  const { selection, selectProvider, setCompare } = useSelection();
  const [wide, setWide] = useState(false);
  const [extraVisible, setExtraVisible] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const sync = () => setWide(media.matches);
    sync(); media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, []);
  useEffect(() => { setExtraVisible(0); }, [zip]);
  const visible = selection.technologies.length
    ? options.filter(o => o.technologies.some(t => selection.technologies.includes(t))) : options;
  const featured = visible.filter(isOrderable);
  const additional = visible.filter(o => !isOrderable(o));
  const baseLimit = initialProviderPreviewCount(wide, initialLimit);
  // The approved desktop layout is a compact list, not six tall research cards.
  const shownFeatured = featured.slice(0, baseLimit + extraVisible);
  const shownOther = additional.slice(0, wide ? 4 : 2);
  const availableTech = [...new Set(options.flatMap(o => o.technologies))];
  const anyFeatured = featured.length > 0 || partnerChoices;
  return <div className="fin-results-provider-list" data-testid={`${scope}-provider-list`}>
    {visible.length === 0 && options.length > 0 && <EmptyState icon={Filter} title="No providers match this filter." body="Clear the filter to see all reported networks." testId={`${scope}-no-filter-match`} />}
    {anyFeatured && <h2 className="fin-results-list-heading" data-testid={`${scope}-partner-heading`}><span className="fin-results-heading-star">★</span> Featured providers</h2>}
    {shownFeatured.length > 0 && <div className="fin-results-cards" data-testid={`${scope}-featured-cards`}>
      {featured.map((o, index) => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
        onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} leading={index === 0} collapsed={index >= shownFeatured.length} />)}
    </div>}
    {partnerChoices && <div data-testid={`${scope}-primary-partner-paths`}>{partnerChoices}</div>}
    {shownFeatured.length < featured.length && <button type="button" className="fin-results-show-more" onClick={() => setExtraVisible(n => nextProviderExtraCount(n, featured.length, baseLimit))}
      aria-expanded={shownFeatured.length === featured.length} data-testid={`${scope}-show-more-providers`}>Show more featured providers ({featured.length - shownFeatured.length})</button>}
    {extraVisible > 0 && <button type="button" className="fin-results-show-more" onClick={() => setExtraVisible(0)} aria-expanded={extraVisible > 0} data-testid={`${scope}-show-fewer-providers`}>Show fewer featured providers</button>}
    {additional.length > 0 && <section className="fin-results-more-networks" aria-label="Other reported internet networks">
      <h3 className="fin-results-secondary-heading" data-testid={`${scope}-other-heading`}>More reported networks in this area</h3>
      <div className="fin-results-cards fin-results-research-cards">
        {shownOther.map(o => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
          onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} researchOnly />)}
      </div>
      {shownOther.length < additional.length && <details className="fin-results-more-disclosure" data-testid={`${scope}-additional-reported-networks`}>
        <summary>Show {additional.length - shownOther.length} additional reported networks</summary>
        <div className="fin-results-cards mt-2">
          {additional.slice(shownOther.length).map(o => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
            onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} researchOnly />)}
        </div>
      </details>}
    </section>}
    {featured.length >= 2 && <details className="fin-results-filter fin-results-compare-utility" data-testid={`${scope}-compare-providers`}>
      <summary>Compare providers</summary>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        {['a','b'].map((side,i) => <label key={side} className="text-xs font-bold text-ink">
          Provider {i + 1}
          <select className="mt-1 w-full rounded-md border border-line bg-white p-2 text-xs" value={selection.compare[side] || ''}
            onChange={event => setCompare({ [side]: event.target.value || null, enabled: false })}>
            <option value="">Choose a provider</option>
            {featured.map(o => <option key={o.providerId} value={o.providerId}>{o.partnerProgram?.name || o.name}</option>)}
          </select>
        </label>)}
        <button type="button" className="fin-results-show-more self-end" disabled={!selection.compare.a || !selection.compare.b || selection.compare.a === selection.compare.b}
          onClick={() => setCompare({ enabled: true })}>Compare</button>
      </div>
      {selection.compare.enabled && <MobileCompareTray first={featured.find(o => o.providerId === selection.compare.a)} second={featured.find(o => o.providerId === selection.compare.b)}
        onCheck={id => { selectProvider(id, true); onCheck?.(id); }} zip={zip} state={state} intent={intent}
        onClose={() => setCompare({ enabled:false, a:null, b:null })} />}
    </details>}
    {showFilters && options.length > 0 && <details className="fin-results-filter" data-testid={`${scope}-mobile-filters`}>
      <summary><Filter size={15} aria-hidden="true"/> Filter results</summary>
      <div className="mt-3"><TechChips available={availableTech} scope={`${scope}-mobile`} compact /></div>
    </details>}
  </div>;
}

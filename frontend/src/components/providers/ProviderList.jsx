import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { useEffect, useState } from "react";
import { ProviderCard } from "./ProviderCard";
import { ShoppingFilters } from "./LocalShoppingControls";
import { matchesShoppingType } from "@/content/localShoppingFilters.mjs";
import { EmptyState } from "@/components/layout/Primitives";
import { useSelection } from "@/hooks/useSelection";
import { isFeaturedOption } from "@/content/localShoppingExperience.mjs";
import { Filter } from "lucide-react";
import { initialProviderPreviewCount, nextProviderExtraCount } from "./providerDisplay.mjs";

const isOrderable = isFeaturedOption;

/** Featured orderable options first, FCC-only reporting remains accessible below. */
export function ProviderList({ options, onCheck, scope = "panel", showFilters = true, initialLimit = 6, zip = "", state = "", intent = "" }) {
  const { selection, selectProvider } = useSelection();
  const [filter,setFilter] = useState("all");
  const [wide, setWide] = useState(false);
  const [extraVisible, setExtraVisible] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const sync = () => setWide(media.matches);
    sync(); media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, []);
  useEffect(() => { setExtraVisible(0); setFilter("all"); }, [zip]);
  const visible = options.filter(o=>matchesShoppingType(o,filter));
  const featured = visible.filter(isOrderable);
  const additional = visible.filter(o => !isOrderable(o));
  const baseLimit = initialProviderPreviewCount(wide, initialLimit);
  // The approved desktop layout is a compact list, not six tall research cards.
  const shownFeatured = featured.slice(0, baseLimit + extraVisible);
  const shownOther = additional.slice(0, wide ? 4 : 2);
  const anyFeatured = featured.length > 0;
  return <div className="fin-results-provider-list" data-testid={`${scope}-provider-list`}>
    {showFilters && <ShoppingFilters options={options} value={filter} onChange={v=>{setFilter(v);setExtraVisible(0);}} scope={scope}/>}
    <div className="fin-p1-utility">{options.length>=2 && <a className="fin-shopping-compare-link" href="#local-provider-compare">Compare Providers ↓</a>}{anyFeatured && <CommissionDisclosure/>}</div>
    {visible.length === 0 && options.length > 0 && <EmptyState icon={Filter} title="No providers match this filter." body="Clear the filter to see all reported networks." testId={`${scope}-no-filter-match`} />}
    {anyFeatured && <h2 className="fin-results-list-heading" data-testid={`${scope}-partner-heading`}><span className="fin-results-heading-star">★</span> Featured providers <span className="fin-local-result-badge">{featured.length}</span></h2>}
    {shownFeatured.length > 0 && <div className="fin-results-cards" data-testid={`${scope}-featured-cards`}>
      {featured.map((o, index) => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
        onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} leading={o.providerId === options.find(isOrderable)?.providerId} collapsed={index >= shownFeatured.length} />)}
    </div>}
    {shownFeatured.length < featured.length && <button type="button" className="fin-results-show-more" onClick={() => setExtraVisible(n => nextProviderExtraCount(n, featured.length, baseLimit))}
      aria-expanded={shownFeatured.length === featured.length} data-testid={`${scope}-show-more-providers`}>Show more featured providers ({featured.length - shownFeatured.length})</button>}
    {extraVisible > 0 && <button type="button" className="fin-results-show-more" onClick={() => setExtraVisible(0)} aria-expanded={extraVisible > 0} data-testid={`${scope}-show-fewer-providers`}>Show fewer featured providers</button>}
    {additional.length > 0 && <section className="fin-results-more-networks" aria-label="Other reported internet networks">
      <h2 className="fin-results-secondary-heading" data-testid={`${scope}-other-heading`}>Other internet providers <span className="fin-local-result-badge">{additional.length}</span></h2>
      <div className="fin-results-cards fin-results-research-cards">
        {shownOther.map(o => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
          onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} researchOnly />)}
      </div>
      {shownOther.length < additional.length && <details className="fin-results-more-disclosure" data-testid={`${scope}-additional-reported-networks`}>
        <summary>Show {additional.length - shownOther.length} more providers</summary>
        <div className="fin-results-cards mt-2">
          {additional.slice(shownOther.length).map(o => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
            onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} researchOnly />)}
        </div>
      </details>}
    </section>}
  </div>;
}

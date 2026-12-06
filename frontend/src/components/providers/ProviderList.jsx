import { CommissionDisclosure } from "@/components/layout/CommissionDisclosure";
import { useEffect, useState } from "react";
import { ProviderCard } from "./ProviderCard";
import { ShoppingFilters } from "./LocalShoppingControls";
import { matchesShoppingType } from "@/content/localShoppingFilters.mjs";
import { EmptyState } from "@/components/layout/Primitives";
import { useSelection } from "@/hooks/useSelection";
import { isFeaturedOption } from "@/content/localShoppingExperience.mjs";
import { Filter } from "lucide-react";


const isOrderable = isFeaturedOption;

/** Featured orderable options first, FCC-only reporting remains accessible below. */
export function ProviderList({ options, onCheck, scope = "panel", showFilters = false, initialLimit = 6, zip = "", state = "", intent = "", locationControl = null }) {
  const { selection, selectProvider } = useSelection();
  const [filter,setFilter] = useState("all");
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const sync = () => setWide(media.matches);
    sync(); media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, []);
  useEffect(() => { setFilter("all"); }, [zip]);
  const visible = options.filter(o=>matchesShoppingType(o,filter));
  const featured = visible.filter(isOrderable);
  const additional = visible.filter(o => !isOrderable(o));
  // Every matching commercial partner is visible; only research listings may be disclosed.
  const shownFeatured = featured;
  const shownOther = additional.slice(0, wide ? 4 : 2);
  const anyFeatured = featured.length > 0;
  return <div className="fin-results-provider-list" data-testid={`${scope}-provider-list`}>
    {showFilters && <ShoppingFilters options={options} value={filter} onChange={setFilter} scope={scope}/>}
    {visible.length === 0 && options.length > 0 && <EmptyState icon={Filter} title="No providers match this filter." body="Clear the filter to see all reported networks." testId={`${scope}-no-filter-match`} />}
    {(anyFeatured || locationControl) && <div className="fin-featured-heading-row">{anyFeatured ? <h2 className="fin-results-list-heading" data-testid={`${scope}-partner-heading`}><span className="fin-results-heading-star">★</span> Featured providers <span className="fin-local-result-badge">{featured.length}</span></h2> : <h2 className="fin-results-list-heading">Internet options</h2>}{locationControl}</div>}
    {anyFeatured && <div className="fin-p1-utility fin-compact-disclosure"><CommissionDisclosure compact/></div>}
    {shownFeatured.length > 0 && <div className="fin-results-cards" data-testid={`${scope}-featured-cards`}>
      {featured.map(o => <ProviderCard key={o.providerId} option={o} scope={scope} active={selection.providerId === o.providerId}
        onSelect={selectProvider} onCheck={onCheck} zip={zip} state={state} intent={intent} leading={o.providerId === featured[0]?.providerId} />)}
    </div>}
    {additional.length > 0 && <section className="fin-results-more-networks" aria-label="Other reported internet networks">
      <h2 className="fin-results-secondary-heading" data-testid={`${scope}-other-heading`}>Other internet providers <span className="fin-local-result-badge">{additional.length}</span></h2>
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
  </div>;
}

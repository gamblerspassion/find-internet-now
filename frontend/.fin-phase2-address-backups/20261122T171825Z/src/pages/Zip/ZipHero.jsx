import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { DemoBadge } from "@/components/layout/Primitives";
import { LocationSearch } from "@/components/search/LocationSearch";
import { ProviderList } from "@/components/providers/ProviderList";
import { MarketMap } from "@/components/map/MarketMap";
import { CommercialCandidatesPanel } from "@/components/providers/CommercialCandidatesPanel";
import { visibleCommercialCandidates } from "@/content/zipShoppingChoices.mjs";
import { getProgramByName, getPublicCheckoutHref } from "@/data/commercial/partnerCatalog.mjs";

/** Approved conversion design: location + real SIGNAL map + compact offers;
 * all source research and SEO modules remain mounted separately in ZipSections. */
export function ZipHero({ market, offers, options, crumbs, onCheck, commercialCandidates, onInquiry, geographicLookup = null, localInsight = "", requestedBrand = "", requestedProviderName = "", requestedProviderActionId = "" }) {
  const mapRef = useRef(null);
  const mapWrap = useRef(null);
  const [params] = useSearchParams();
  const intent = params.get("intent") || "";
  const [expandedMap, setExpandedMap] = useState(false);
  const matched = options.filter(o => o.partnerCandidate).map(o => o.partnerCandidateName);
  const moreCandidates = visibleCommercialCandidates(commercialCandidates, matched).filter(c => c.provider !== "Starlink" || Boolean(getPublicCheckoutHref(getProgramByName(c.provider), c)));
  const extraOptions = moreCandidates.length ? <CommercialCandidatesPanel market={market} data={commercialCandidates} onInquiry={onInquiry} coveredProviders={matched} /> : null;
  const location = [market.areaLabel || market.city, market.state].filter(Boolean).join(", ");
  const hasOrderable = options.some(o => o.partnerCandidate || o.offer?.sellable === true || o.checkoutHref) || moreCandidates.length > 0;

  return <section className="fin-results-ui" aria-labelledby="zip-h1" data-testid="zip-hero">
    <div className="fin-results-location" data-testid="zip-location-header">
      <div className="fin-results-breadcrumbs"><Breadcrumbs items={crumbs} /></div>
      <span className="fin-results-eyebrow">LOCAL INTERNET OPTIONS</span>
      <h1 id="zip-h1" className="fin-results-h1">
        <span className="sm:hidden">Internet providers in {market.zip}</span>
        <span className="hidden sm:inline">{market.seo.h1}</span>
      </h1>
      <p className="fin-results-intro">Explore internet providers in {location || `ZIP ${market.zip}`} and choose an option to order.</p>
      {market.isFixture && <DemoBadge />}
      <details className="fin-results-location-change" data-testid="zip-mobile-change-location">
        <summary>Change location or address</summary>
        <div className="mt-2"><LocationSearch variant="compact" placeholder="Enter another address or ZIP" buttonLabel="Go" testPrefix="zip-search" /></div>
      </details>
    </div>

    <div className="fin-results-map-column" data-testid="zip-map-column">
      <div id="zip-coverage-map" ref={mapWrap} className={`fin-results-map ${expandedMap ? "is-expanded" : ""}`} data-testid="zip-map-region">
        <MarketMap market={market} options={options} mapRef={mapRef} onCheck={onCheck} intent={intent} />
      </div>
      <div className="fin-results-map-mobile-footer">
        <span>SIGNAL coverage · {market.zip}</span>
        <button type="button" onClick={() => { setExpandedMap(v => !v); mapRef.current?.resize?.(); }} aria-expanded={expandedMap}
          aria-controls="zip-coverage-map" data-testid="zip-expand-map">{expandedMap ? "Smaller map" : "Expand map"}</button>
      </div>
    </div>

    <div className="fin-results-shopping" data-testid="zip-shopping-results">
      {requestedBrand && <div className="fin-results-requested" data-testid="zip-requested-provider-action">
        <strong>Looking for {requestedProviderName}?</strong>
        <button type="button" className="fin-results-order-button" onClick={() => onCheck?.(requestedProviderActionId || requestedBrand)} data-testid="zip-requested-provider-check">Order {requestedProviderName}</button>
      </div>}
      {!hasOrderable && <div className="fin-results-no-offers" data-testid="zip-request-without-networks">
        <h2>Let's find an internet option for you</h2>
        <p>Tell us where you need service. We can help you start an internet order request.</p>
        <button type="button" className="fin-results-order-button" onClick={() => onCheck?.("")}>Order internet service</button>
      </div>}
      <ProviderList options={options} onCheck={onCheck} scope="panel" initialLimit={6} zip={market.zip} state={market.state}
        intent={intent} partnerChoices={extraOptions} />
      {geographicLookup && <p role="status" className="fin-results-small-note" data-testid="geographic-zip-notice">
        {geographicLookup.nearby ? "Showing nearby ZIP options. Confirm service for your address." : "Select a provider to check the available plans at your address."}
      </p>}
      <div className="fin-results-after-shopping" data-testid="zip-evidence-mobile">
        {market.dataStatus === "DIRECT" && localInsight && <details>
          <summary>Local coverage findings and source data</summary>
          <p>{localInsight.replace(/ Compare the local options and request a plan for your address\.$/, "")}</p>
          <a href="#intelligence">View the full local evidence ↓</a>
        </details>}
        <p>Reported network reach and maximum speeds are not guaranteed household service or current retail plans. Exact terms are confirmed during ordering.</p>
      </div>
    </div>
  </section>;
}

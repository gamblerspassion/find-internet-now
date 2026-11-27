import { useSearchParams } from "react-router-dom";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { DemoBadge } from "@/components/layout/Primitives";
import { LocationSearch } from "@/components/search/LocationSearch";
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { ProviderList } from "@/components/providers/ProviderList";
import { StaticShoppingMap } from "@/components/map/static/StaticShoppingMap";
import { CommercialCandidatesPanel } from "@/components/providers/CommercialCandidatesPanel";
import { visibleCommercialCandidates } from "@/content/zipShoppingChoices.mjs";
import { getProgramByName, getPublicCheckoutHref } from "@/data/commercial/partnerCatalog.mjs";
import { readAddressMapPin } from "@/data/client/addressMapPin.mjs";
import { getAddressDisplayDraft } from "@/data/client/addressDraft.mjs";

/** Approved conversion design: location + real SIGNAL map + compact offers;
 * all source research and SEO modules remain mounted separately in ZipSections. */
export function ZipHero({ market, offers, options, crumbs, onCheck, commercialCandidates, onInquiry, geographicLookup = null, localInsight = "", requestedBrand = "", requestedProviderName = "", requestedProviderActionId = "" }) {
  // One approved V14 presentation for residential, postal-only and general ZIP searches.
  
  const [params] = useSearchParams();
  const intent = params.get("intent") || "";
  const matched = options.filter(o => o.partnerCandidate).map(o => o.partnerCandidateName);
  const moreCandidates = visibleCommercialCandidates(commercialCandidates, matched).filter(c => c.provider !== "Starlink" || Boolean(getPublicCheckoutHref(getProgramByName(c.provider), c)));
  const extraOptions = moreCandidates.length ? <CommercialCandidatesPanel market={market} data={commercialCandidates} onInquiry={onInquiry} coveredProviders={matched} /> : null;
  const location = [market.areaLabel || market.city, market.state].filter(Boolean).join(", ");
  const searchedAddress = geographicLookup?.addressSearch ? getAddressDisplayDraft(market.zip) : null;
  const hasOrderable = options.some(o => o.partnerCandidate || o.offer?.sellable === true || o.checkoutHref) || moreCandidates.length > 0;

  return <section className="fin-results-ui fin-map-hero" aria-labelledby="zip-h1" data-testid="zip-hero">
    <div className="fin-results-location fin-map-hero-header" data-testid="zip-location-header">
      <div className="fin-city-hero-heading-row fin-map-hero-heading-row">
        <div className="fin-results-breadcrumbs"><Breadcrumbs items={crumbs} /></div>
        <MapHeroLocationSearch testId="zip-mobile-change-location"><LocationSearch variant="compact" placeholder="City, neighborhood, ZIP or address" buttonLabel="Search" testPrefix="zip-search" /></MapHeroLocationSearch>
      </div>
      <span className="fin-results-eyebrow">LOCAL INTERNET OPTIONS</span>
      <h1 id="zip-h1" className="fin-results-h1" data-testid="zip-results-heading">
        {searchedAddress ? <>Internet Providers at {searchedAddress}</> : <>
          <span className="sm:hidden">Internet providers in {market.zip}</span>
          <span className="hidden sm:inline">{market.seo.h1}</span>
        </>}
      </h1>
      {!searchedAddress && <p className="fin-results-intro">Explore internet providers in {location || `ZIP ${market.zip}`} and choose an option to order.</p>}
      {market.isFixture && <DemoBadge />}

    <a className="fin-mobile-coverage-link" href="#local-coverage-map">View local map ↓</a>
        </div>

    <div className="fin-results-shopping fin-map-hero-shopping" data-testid="zip-shopping-results">
      {requestedBrand && <div className="fin-results-requested" data-testid="zip-requested-provider-action">
        <strong>Looking for {requestedProviderName}?</strong>
        <button type="button" className="fin-results-order-button" onClick={() => onCheck?.(requestedProviderActionId || requestedBrand)} data-testid="zip-requested-provider-check">Start order — {requestedProviderName}</button>
      </div>}
      {!hasOrderable && <div className="fin-results-no-offers" data-testid="zip-request-without-networks">
        <h2>Let's find an internet option for you</h2>
        <p>Tell us where you need service. We can help you start an internet order request.</p>
        <button type="button" className="fin-results-order-button" onClick={() => onCheck?.("")}>Order internet service</button>
      </div>}
      <ProviderList options={options} onCheck={onCheck} scope="panel" initialLimit={6} zip={market.zip} state={market.state}
        intent={intent} partnerChoices={extraOptions} />
      {geographicLookup && !searchedAddress && <p role="status" className="fin-results-small-note" data-testid="geographic-zip-notice">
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

    <div id="local-coverage-map" className="fin-results-map-column fin-map-hero-map" data-testid="zip-map-column">
      <div id="zip-coverage-map" className="fin-results-map" data-testid="zip-map-region">
        <StaticShoppingMap zip={market.zip} state={market.state} displayName={location} addressPin={geographicLookup?.addressSearch ? readAddressMapPin(market.zip) : null} testId="residential-zip-map" />
      </div>
    </div>
  </section>;
}

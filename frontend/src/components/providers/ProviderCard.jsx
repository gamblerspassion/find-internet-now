import { PromotionTerms } from "./PromotionTerms";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { ProviderMark, fmtMbps, fmtPct } from "./ProviderMark";
import { ProviderAction } from "./ProviderAction";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { providerPriceSummary } from "./providerPriceSummary.mjs";
import { wirelessPartnerMerchandising } from "@/data/commercial/wirelessPartnerMerchandising.mjs";
import { cityProgramLogo } from "@/content/cityOfferBranding.mjs";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { getPartnerPublishedSpeedMbps, getPartnerCardHeadline } from "@/data/commercial/currentPartnerPriceGuide.mjs";

import { providerCardTechnology, providerCardTechnologyLabel } from "@/content/providerCardTechnology.mjs";
import { coverageLabel } from "@/content/featuredCoverage.mjs";
import { featuredSpeedOverride } from "@/content/featuredSpeedLabel.mjs";
import "./FeaturedCardPolish.css";
import { reportedProviderOrderUrl } from "@/content/reportedProviderOrderUrl.mjs";

/** Source-backed shopping row. FCC-only records are research, not orderable offers. */
export function ProviderCard({ option, active, onSelect, onCheck, scope = "panel", zip = "", state = "", intent = "", researchOnly = false, leading = false, collapsed = false }) {
  const id = option.providerId;
  const key = `${scope}-provider-${id}`;
  const name = option.partnerProgram?.name || (option.name === "Metronet / T-Mobile Fiber" ? "T-Mobile Fiber" : option.name);
  const down = fmtMbps(option.maxDownMbps);
  const published=option.partnerProgram?.id?getPartnerPublishedSpeedMbps(option.partnerProgram.id,state,option.commercialTechnology):null;
  const up = fmtMbps(option.maxUpMbps);
  const reach = fmtPct(option.reportedCoveragePct);
  const price = providerPriceSummary(option, state, researchOnly);
  const currentPrice = price && !price.historical && (!researchOnly || price.informationalOnly) ? price : null;
  const wirelessBenefit = !researchOnly ? wirelessPartnerMerchandising(option.partnerProgram?.id) : null;
  const dslBenefit = !researchOnly && providerCardTechnology(option,researchOnly) === "dsl" ? getPartnerCardHeadline(option.partnerProgram?.id,"dsl",null) : null;
  const speedOverride = !researchOnly && !wirelessBenefit && !dslBenefit ? featuredSpeedOverride(option.partnerProgram?.id,state) : null;
  const eligible = !researchOnly && Boolean(option.partnerCandidate || option.offer?.sellable === true || option.checkoutHref);
  const outsideOrderUrl=eligible?null:reportedProviderOrderUrl(option);
  const coverage=eligible?coverageLabel(option.commercialReportedCoveragePct):"";
  const choose = () => {
    if (!option.candidateOnly) onSelect?.(id, true);
    shopEvent("provider_selected", { providerId: id, programId: option.partnerProgram?.id || "", zip, state, page: "zip-results" });
  };

  return <article data-fin-disclosure-item="" hidden={collapsed} className={`fin-results-provider-card fin-premium-card ${leading && eligible ? "is-leading-offer" : ""} ${active ? "is-active" : ""} ${eligible ? "is-orderable" : "is-research"}`}
    style={providerBrandCssVars(option.consumerBrandId || option.partnerProgram?.brandId || id)} data-testid={key} data-active={active ? "true" : "false"} data-orderable={eligible ? "true" : "false"}>
    <div className="fin-compact-card-info">
    <button type="button" className="fin-results-provider-identity" onClick={choose} aria-pressed={active}
      aria-label={option.candidateOnly ? name : `Select ${name}`} disabled={Boolean(option.candidateOnly)} data-testid={`${key}-select`}>
      <span className="fin-premium-logo"><ProviderMark profile={option.partnerProgram ? { ...option.profile, id: option.consumerBrandId || option.partnerProgram.brandId || id, name, logoUrl: cityProgramLogo(option.partnerProgram) || option.profile?.logoUrl } : option.consumerBrandId ? { ...option.profile, id: option.consumerBrandId, name } : option.profile} name={name} size="hero" /></span>
      <span className="fin-results-provider-labels">
        <span className="fin-results-provider-name" title={name}>{name}</span>
        <span className="fin-results-provider-kind">{wirelessBenefit?.serviceType || (dslBenefit ? "Home internet" : providerCardTechnologyLabel(option,researchOnly))}{coverage&&<span className="fin-coverage-inline" title="Reported coverage for this service; confirm availability by address"> · {coverage}</span>}</span>

        {eligible && leading && <span className="fin-results-provider-featured"><CheckCircle2 size={12} aria-hidden="true" /> Featured</span>}
      </span>
    </button>
    <div className={`fin-results-provider-speed ${wirelessBenefit ? "is-value-led" : ""} ${!researchOnly ? "fin-approved-card-speed" : ""}`}>
      <span className="fin-results-metric-eyebrow">{dslBenefit ? "Home internet" : wirelessBenefit ? wirelessBenefit.eyebrow : (published!=null ? "Advertised plans up to" : "Reported speeds up to")}</span>
      <strong>{speedOverride?.label || <>{!researchOnly&&!dslBenefit&&!wirelessBenefit&&(published!=null||down!=="—")?"Up to ":""}{dslBenefit || (wirelessBenefit ? wirelessBenefit.benefit : (published!=null ? fmtMbps(published) : down === "—" ? "See available speeds" : down))}</>}</strong>
      {speedOverride?.note&&<span className="fin-featured-speed-note">{speedOverride.note}</span>}
      {!researchOnly&&!wirelessBenefit&&!dslBenefit&&!speedOverride&&published==null&&down!=="—"&&<span className="fin-featured-speed-note">Reported network speed</span>}
    </div>
    {coverage&&<span className="fin-compact-card-coverage">{coverage}</span>}
    </div>
    <div className="fin-compact-card-shop">
    <div className="fin-results-provider-price" data-testid={`${key}-price-status`}>
      {currentPrice ? <>
        <span className="fin-results-metric-eyebrow">{currentPrice.informationalOnly ? "Research example" : "Starting at"}</span>
        <strong data-testid={`${key}-visible-price`}>${Number(currentPrice.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}<small>/mo</small></strong>
        {!dslBenefit && currentPrice.terms && <PromotionTerms programId={option.partnerProgram?.id} state={state} providerLevel eligible={eligible&&!currentPrice.informationalOnly&&(option.partnerProgram?.id!=="starlink"||Boolean(option.checkoutHref))} terms={currentPrice.terms}/>}
      </> : <>
        <span className="fin-results-metric-eyebrow">{eligible ? "Plans" : "Service"}</span>
        <strong className="fin-results-provider-no-price">{eligible ? "Request pricing" : "Explore coverage"}</strong>
      </>}
    </div>
    <div className="fin-results-provider-action">
      {eligible ? <ProviderAction option={option} onCheck={pid => { choose(); onCheck?.(pid); }} zip={zip} state={state} page="zip-results" intent={intent}
        className="fin-results-order-button" testId={`${key}-order`} /> : outsideOrderUrl ? <a className="fin-results-research-link" href={outsideOrderUrl} target="_blank" rel="noopener noreferrer" aria-label={`Order internet from ${name} (opens in a new tab)`}>Order Now <ArrowUpRight size={15} aria-hidden="true" /></a> : <a className="fin-results-research-link" href="#intelligence" onClick={choose}>View coverage <ArrowUpRight size={15} aria-hidden="true" /></a>}
    </div>
    </div>
    {eligible && !currentPrice && <span className="sr-only" data-testid={`${key}-check-current-price`}>Plan prices will be confirmed for the service address.</span>}
    <span className="sr-only" data-testid={`${key}-down`}>{down}</span>
    <span className="sr-only" data-testid={`${key}-up`}>{up}</span>
    <span className="sr-only" data-testid={`${key}-reach`}>{reach}</span>
  </article>;
}

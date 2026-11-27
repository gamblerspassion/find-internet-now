import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { ProviderMark, fmtMbps, fmtPct } from "./ProviderMark";
import { ProviderAction } from "./ProviderAction";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { providerPriceSummary } from "./providerPriceSummary.mjs";
import { wirelessPartnerMerchandising } from "@/data/commercial/wirelessPartnerMerchandising.mjs";
import { getInformationalPrice } from "@/data/commercial/informationalPricing.mjs";
import { cityProgramLogo } from "@/content/cityOfferBranding.mjs";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { getPartnerCardHeadline } from "@/data/commercial/currentPartnerPriceGuide.mjs";

const primaryTechnology = (technologies = []) => {
  if (technologies.includes("fiber")) return "Fiber internet";
  if (technologies.includes("cable")) return "Cable internet";
  if (technologies.includes("fixed_wireless")) return "Fixed wireless";
  if (technologies.includes("satellite")) return "Satellite internet";
  if (technologies.includes("dsl")) return "DSL internet";
  return "Internet service";
};

/** Source-backed shopping row. FCC-only records are research, not orderable offers. */
export function ProviderCard({ option, active, onSelect, onCheck, scope = "panel", zip = "", state = "", intent = "", researchOnly = false, leading = false, collapsed = false }) {
  const id = option.providerId;
  const key = `${scope}-provider-${id}`;
  const name = option.partnerProgram?.name || (option.name === "Metronet / T-Mobile Fiber" ? "T-Mobile Fiber" : option.name);
  const down = fmtMbps(option.maxDownMbps);
  const up = fmtMbps(option.maxUpMbps);
  const reach = fmtPct(option.reportedCoveragePct);
  const price = !researchOnly ? providerPriceSummary(option, state) : null;
  const informationalPrice = researchOnly ? getInformationalPrice(option, state) : null;
  const currentPrice = price && !price.historical ? price : null;
  const wirelessBenefit = !researchOnly ? wirelessPartnerMerchandising(option.partnerProgram?.id) : null;
  const dslBenefit = !researchOnly && option.commercialTechnology === "dsl" ? getPartnerCardHeadline(option.partnerProgram?.id,"dsl",null) : null;
  const eligible = !researchOnly && Boolean(option.partnerCandidate || option.offer?.sellable === true || option.checkoutHref);
  const choose = () => {
    if (!option.candidateOnly) onSelect?.(id, true);
    shopEvent("provider_selected", { providerId: id, programId: option.partnerProgram?.id || "", zip, state, page: "zip-results" });
  };

  return <article data-fin-disclosure-item="" hidden={collapsed} className={`fin-results-provider-card fin-premium-card ${leading && eligible ? "is-leading-offer" : ""} ${active ? "is-active" : ""} ${eligible ? "is-orderable" : "is-research"}`}
    style={providerBrandCssVars(option.consumerBrandId || option.partnerProgram?.brandId || id)} data-testid={key} data-active={active ? "true" : "false"} data-orderable={eligible ? "true" : "false"}>
    <button type="button" className="fin-results-provider-identity" onClick={choose} aria-pressed={active}
      aria-label={option.candidateOnly ? name : `Select ${name}`} disabled={Boolean(option.candidateOnly)} data-testid={`${key}-select`}>
      <span className="fin-premium-logo"><ProviderMark profile={option.partnerProgram ? { ...option.profile, id: option.consumerBrandId || option.partnerProgram.brandId || id, name, logoUrl: cityProgramLogo(option.partnerProgram) || option.profile?.logoUrl } : option.consumerBrandId ? { ...option.profile, id: option.consumerBrandId, name } : option.profile} name={name} size="hero" /></span>
      <span className="fin-results-provider-labels">
        <span className="fin-results-provider-name" title={name}>{name}</span>
        <span className="fin-results-provider-kind">{wirelessBenefit?.serviceType || (dslBenefit ? "Home internet" : primaryTechnology(option.technologies))}</span>
        {wirelessBenefit && <span className="fin-results-wireless-detail">{wirelessBenefit.detail}</span>}
        {eligible && leading && <span className="fin-results-provider-featured"><CheckCircle2 size={12} aria-hidden="true" /> Featured</span>}
      </span>
    </button>
    <div className={`fin-results-provider-speed ${wirelessBenefit ? "is-value-led" : ""}`}>
      <span className="fin-results-metric-eyebrow">{dslBenefit ? "Home internet" : wirelessBenefit ? wirelessBenefit.eyebrow : (researchOnly ? "Reported speeds up to" : "Speeds up to")}</span>
      <strong>{dslBenefit || (wirelessBenefit ? wirelessBenefit.benefit : (down === "—" ? "See available speeds" : down))}</strong>
    </div>
    <div className="fin-results-provider-price" data-testid={`${key}-price-status`}>
      {currentPrice ? <>
        <span className="fin-results-metric-eyebrow">Starting at</span>
        <strong data-testid={`${key}-visible-price`}>${Number(currentPrice.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}<small>/mo</small></strong>
        {!dslBenefit && currentPrice.sourceKind === "provider_public_website" && <span className="fin-results-price-qualifier" title={currentPrice.terms}>Select areas · confirm by address</span>}
      </> : informationalPrice ? <>
        <span className="fin-results-metric-eyebrow">{informationalPrice.label}</span>
        <strong data-testid={`${key}-informational-price`}>${Number(informationalPrice.amount).toLocaleString("en-US", { maximumFractionDigits: 2 })}<small>/mo</small></strong>
        <span className="fin-results-price-qualifier" title={informationalPrice.retailBrand}>{informationalPrice.retailBrand !== name ? `${informationalPrice.retailBrand} example · ` : ""}{informationalPrice.note}</span>
      </> : <>
        <span className="fin-results-metric-eyebrow">{eligible ? "Starting at" : "Market report"}</span>
        <strong className="fin-results-provider-no-price">{eligible ? "See available prices" : "Coverage listed"}</strong>
      </>}
    </div>
    <div className="fin-results-provider-action">
      {eligible ? <ProviderAction option={option} onCheck={pid => { choose(); onCheck?.(pid); }} zip={zip} state={state} page="zip-results" intent={intent}
        className="fin-results-order-button" testId={`${key}-order`} /> : <a className="fin-results-research-link" href="#intelligence" onClick={choose}>View coverage <ArrowUpRight size={15} aria-hidden="true" /></a>}
    </div>
    {eligible && !currentPrice && <span className="sr-only" data-testid={`${key}-check-current-price`}>Plan prices will be confirmed for the service address.</span>}
    <span className="sr-only" data-testid={`${key}-down`}>{down}</span>
    <span className="sr-only" data-testid={`${key}-up`}>{up}</span>
    <span className="sr-only" data-testid={`${key}-reach`}>{reach}</span>
  </article>;
}

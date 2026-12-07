import { useState } from "react";
import { PromotionTerms } from "./PromotionTerms";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import { ProviderMark } from "./ProviderMark";
import { getProgramByName, getPublicCheckoutHref } from "@/data/commercial/partnerCatalog.mjs";
import { visibleCommercialCandidates } from "@/content/zipShoppingChoices.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { getPartnerStartingPrice, getPartnerPublishedSpeedMbps, getPartnerCardHeadline } from "@/data/commercial/currentPartnerPriceGuide.mjs";
import { fmtMbps } from "./ProviderMark";
import { cityProgramLogo } from "@/content/cityOfferBranding.mjs";
import { providerBrandCssVars } from "@/content/providerVisualTheme.mjs";
import { wirelessPartnerMerchandising } from "@/data/commercial/wirelessPartnerMerchandising.mjs";

/** Only market-specific partner candidates. Starlink uses its approved tracked handoff. */
export function CommercialCandidatesPanel({ market, data, onInquiry, coveredProviders = [] }) {
  const [expanded, setExpanded] = useState(false);
  const candidates = visibleCommercialCandidates(data, coveredProviders).filter(c => c.provider !== "Starlink" || Boolean(getPublicCheckoutHref(getProgramByName(c.provider), c)));
  if (!candidates.length) return null;
  const preview = candidates.slice(0, 3);
  // Keep partner priority unchanged while ensuring the approved direct Starlink
  // order path is not accidentally buried behind a "show more" disclosure.
  const starlink = candidates.find(c => c.provider === "Starlink");
  const shown = expanded ? candidates : [...preview, ...(starlink && !preview.includes(starlink) ? [starlink] : [])];
  const allCandidates = [...shown, ...candidates.filter(c => !shown.includes(c))];
  return <section className="fin-results-candidate-section" data-testid="commercial-candidates-panel" aria-label="Additional featured internet options">
    <div className="fin-results-cards" data-testid="commercial-candidate-list">
      {allCandidates.map(c => {
        const program = getProgramByName(c.provider);
        // Never trust an arbitrary candidate URL: only the existing signed-off tracked handoff is public.
        const href = getPublicCheckoutHref(program, c);
        const name = program?.name || c.provider;
        const publishedPrice = program ? (c.technology === "dsl" ? getPartnerStartingPrice(program.id, market?.state, "dsl") : getPartnerStartingPrice(program.id, market?.state)) : null;
        const documentedMaxDown = program ? getPartnerPublishedSpeedMbps(program.id, market?.state, c.technology) : null;
        const wirelessBenefit = wirelessPartnerMerchandising(program?.id);
        const dslBenefit = c.technology === "dsl" ? getPartnerCardHeadline(program?.id,"dsl",null) : null;
        return <article data-fin-disclosure-item="" hidden={!shown.includes(c)} key={`${c.provider_id}:${name}`} className="fin-results-provider-card fin-premium-card is-orderable is-candidate" style={providerBrandCssVars(program?.brandId || c.provider_id)} data-testid={c.provider === "Starlink" ? "commercial-starlink-featured" : `commercial-candidate-${program?.id || c.provider_id}`}>
          <div className="fin-results-provider-identity fin-results-static-identity">
            <span className="fin-premium-logo"><ProviderMark profile={{id:program?.brandId || c.provider_id,name,logoUrl:cityProgramLogo(program || {})}} name={name} size="hero" /></span>
            <span className="fin-results-provider-labels"><span className="fin-results-provider-name">{name}</span><span className="fin-results-provider-kind">{wirelessBenefit?.serviceType || (c.technology === "satellite" || c.provider === "Starlink" ? "Satellite internet" : c.technology === "fiber" ? "Fiber internet" : c.technology === "cable" ? "Cable internet" : c.technology === "dsl" ? "Home internet" : "Internet plans")}</span>{wirelessBenefit && <span className="fin-results-wireless-detail">{wirelessBenefit.detail}</span>}</span>
          </div>
          <div className={`fin-results-provider-speed ${wirelessBenefit ? "is-value-led" : ""}`}><span className="fin-results-metric-eyebrow">{dslBenefit ? "Home internet" : wirelessBenefit ? wirelessBenefit.eyebrow : "Speeds up to"}</span><strong>{dslBenefit || (wirelessBenefit ? wirelessBenefit.benefit : documentedMaxDown ? fmtMbps(documentedMaxDown) : "See available speeds")}</strong></div>
          <div className="fin-results-provider-price" data-testid={`commercial-price-${program?.id || c.provider_id}`}>
            {publishedPrice ? <><span className="fin-results-metric-eyebrow">Starting at</span>
              <strong data-testid={`commercial-visible-price-${program?.id}`}>${publishedPrice.amount.toLocaleString("en-US", { maximumFractionDigits:2 })}<small>/mo</small></strong>
              {!dslBenefit && <PromotionTerms programId={program?.id} state={market?.state} zip={market?.zip} providerLevel eligible={program?.id!=='starlink'||Boolean(href)} terms={publishedPrice.terms}/>} </>
            : <><span className="fin-results-metric-eyebrow">Starting at</span><strong className="fin-results-provider-no-price">See available prices</strong></>}
          </div>
          <div className="fin-results-provider-action">
            {href ? <a href={href} target="_blank" rel="noopener noreferrer sponsored" className="fin-results-order-button" data-testid="commercial-starlink-link"
              onClick={() => shopEvent("provider_checkout_handoff",{zip:market?.zip || "",state:market?.state || "",providerId:"starlink",programId:"starlink",page:"zip-candidate",destination:"starlink.com"})}>Order {name} <ArrowRight size={16} aria-hidden="true"/></a>
              : <button type="button" className="fin-results-order-button" onClick={() => onInquiry?.(c)} data-testid={`commercial-check-${program?.id || c.provider_id}`}>Start order — {name} <ArrowRight size={16} aria-hidden="true"/></button>}
          </div>
        </article>;
      })}
    </div>
    {(expanded || candidates.length > shown.length) && <button type="button" onClick={()=>setExpanded(v=>!v)} className="fin-results-show-more" aria-expanded={expanded} data-testid="commercial-expand">
      {expanded ? <>Show fewer options <ChevronUp size={15} aria-hidden="true" /></> : <>Show {candidates.length - shown.length} more options <ChevronDown size={15} aria-hidden="true" /></>}
    </button>}
  </section>;
}

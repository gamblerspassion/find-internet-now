import { CTA } from "@/content/conversionCopy.mjs";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getProgramById, getPublicCheckoutHref } from "@/data/commercial/partnerCatalog.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";

/** Unified provider-branded ORDER entry point; an internal action opens an order REQUEST,
 * never represents a submitted carrier order until the provider accepts it. */
export function ProviderAction({ option, onCheck, zip = "", state = "", page = "zip", intent = "", compact = false, className = "", testId = "" }) {
  if (!option) return null;
  const tracking = { zip, state, providerId: option.providerId, programId: option.partnerProgram?.id || "", page, intent };
  const name = option.partnerProgram?.name || (option.name === "Metronet / T-Mobile Fiber" ? "T-Mobile Fiber" : option.name);
  const label = `Order ${name}`;
  const classes = className || "fin-results-order-button";
  if (!option.partnerCandidate && option.offer?.sellable !== true && !option.checkoutHref) return <Link className="fin-link font-semibold" to={option.consumerBrandId?`/providers/${option.consumerBrandId}`:zip ? `/zip/${zip}#intelligence` : "/providers"} data-testid={testId}>{CTA.provider}</Link>;
  const checkout = option.partnerProgram?.id === "starlink" && (option.consumerBrandId === "starlink" || option.providerId === "starlink" || option.partnerProgram?.brandId === "starlink") ? getPublicCheckoutHref(getProgramById("starlink"), {order_href:option.checkoutHref}) : null;
  if (checkout) {
    return <a href={checkout} target="_blank" rel="sponsored noopener noreferrer"
      onClick={() => shopEvent("provider_checkout_handoff", { ...tracking, destination: "starlink.com" })}
      className={classes} data-testid={testId} aria-label={label}>
      <span>{CTA.starlink}</span>{!compact && <ArrowRight size={16} aria-hidden="true" />}
    </a>;
  }
  return <button type="button" onClick={() => { shopEvent("request_opened", tracking); onCheck?.(option.providerId); }}
    className={classes} data-testid={testId} aria-label={`${CTA.request} — ${name}`}>
    <span>{CTA.request}</span>{!compact && <ArrowRight size={16} aria-hidden="true" />}
  </button>;
}

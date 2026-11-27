import { ArrowUpRight } from "lucide-react";
import { getPublicCheckoutHref } from "@/data/commercial/partnerCatalog.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";
/** A provider handoff is not an order confirmation. Only the archived tracked
 * Starlink URL is enabled; missing/unknown destinations render no link. */
export function PartnerCheckoutLink({ program, zip = "", className = "fin-btn-primary", children = "Check plans on Starlink" }) {
  const href = getPublicCheckoutHref(program, {order_href:program?.checkout?.href});
  if (!href) return null;
  return <a href={href} target="_blank" rel="sponsored noopener noreferrer" className={className} onClick={() => shopEvent("provider_checkout_handoff", {zip,programId:program.id,providerId:program.brandId,destination:"starlink.com"})} data-testid="partner-provider-handoff">{children} <ArrowUpRight className="h-4 w-4" /></a>;
}

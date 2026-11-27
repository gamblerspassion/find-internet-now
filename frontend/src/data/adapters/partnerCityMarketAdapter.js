import { siteConfig, joinUrl } from "../../config/site";
import { getJsonOrNull } from "../client/http";
import { mergeCityCommercialEvidence } from "../commercial/allSpeedMarketPolicy.mjs";

/** Real customer-program evidence for a city: candidate ZIPs intersected with
 * direct FCC networks and actual state/city memberships. This is NOT address qualification.
 */
export async function getPartnerCityEvidence(state, slug) {
  const code = String(state || "").toUpperCase();
  if (!/^[A-Z]{2}$/.test(code) || !/^[a-z0-9-]+$/.test(String(slug || ""))) return {};
  const base = siteConfig.marketDataBaseUrl;
  const j = await getJsonOrNull(joinUrl(base, `commercial/partner-city-by-state/${code}.json`)).catch(() => null);
  const validBase = j?.schema === "fin-partner-city-candidates-v1" && j.state === code;
  // Direct FCC/reporting intersections take priority. For a city with no direct
  // partner row, show named programs already present in its ZIP-candidate data.
  // Candidate-only programs do not create index approval or local research.
  const existing = validBase ? j.cities?.[slug] || j.candidateOnlyCities?.[slug] || {} : {};
  const delta = await getJsonOrNull(joinUrl(base, `commercial/all-speed/city/${code}.json`)).catch(() => null);
  const validDelta = delta?.schema === 'fin-all-speed-city-overlay-v1' && delta.state === code;
  const cityDelta = validDelta ? delta.cities?.[slug] : null;
  // Full reconciliation must not resurrect ZIPs that were removed by territory review.
  if (validDelta && delta.completeCityReplacement === true && cityDelta) return mergeCityCommercialEvidence({},cityDelta,code);
  return mergeCityCommercialEvidence(existing,cityDelta || {},code);
}

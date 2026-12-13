import { siteConfig, joinUrl } from "../../config/site";
import { getJsonOrNull } from "../client/http";
import {retryData} from "../client/retryData.mjs";
import { isZip } from "../schemas/guards";
import { mergeZipCommercialCandidates, expandXfinityFootprint, expandViasatFootprint } from "../commercial/allSpeedMarketPolicy.mjs";

/**
 * These are FCC/ZIP signals with current owner turf authorization applied.
 * Xfinity now uses nationwide direct wired coverage evidence.  They are NOT qualified retail offers.  None of
 * the rows can create a checkout or a claim of serviceability.  Only the
 * original owner-supplied Starlink tracked link is an external handoff.
 */
export interface CommercialCandidate {
  provider: string;
  provider_id: string;
  technology: string;
  status: "area_candidate" | "territory_review_required" | "tracked_link_address_check";
  address_qualified: false;
  order_href: string | null;
  source_basis: string;
  rank?: number;
}
export interface CommercialCandidates {
  state: string;
  city: string;
  candidates: CommercialCandidate[];
}
// Shared bounded HTTP cache owns successful requests.

export async function getCommercialCandidates(zip: string, market?: any): Promise<CommercialCandidates> {
  const empty = { state: "", city: "", candidates: [] };
  if (!isZip(zip)) return empty;
  const prefix = zip.slice(0, 3);
  const [j,delta]=await Promise.all([retryData(()=>getJsonOrNull<any>(joinUrl(siteConfig.marketDataBaseUrl,`commercial-candidates/${prefix}.json`))),retryData(()=>getJsonOrNull<any>(joinUrl(siteConfig.marketDataBaseUrl,`commercial/all-speed/zip/${prefix}.json`)))]);
  if(j!==null&&(j?.schema!=="fin-commercial-candidates-v1"||!j.markets))throw Error("Invalid commercial candidate data");
  if(delta!==null&&(delta?.schema!=="fin-all-speed-zip-overlay-v1"||!delta.markets))throw Error("Invalid commercial overlay data");
  const row = j?.schema === "fin-commercial-candidates-v1" ? j.markets?.[zip] : null;
  const candidates = (Array.isArray(row?.candidates) ? row.candidates : []).filter((c: any) =>
    typeof c?.provider === "string" &&
    c.address_qualified === false &&
    ["area_candidate", "territory_review_required", "tracked_link_address_check"].includes(c.status)
  ) as CommercialCandidate[];
  const change = delta?.schema === 'fin-all-speed-zip-overlay-v1' ? delta.markets?.[zip] : null;
  const state = String(row?.state || change?.state || market?.state || "");
  const direct = market?.zip === zip && market?.state === state && market?.dataStatus === 'DIRECT' && !market.isFixture ? market.networks || [] : [];
  return { state, city: String(row?.city || change?.city || market?.city || ""), candidates: expandViasatFootprint(expandXfinityFootprint(mergeZipCommercialCandidates(candidates, change, state), direct), direct) as CommercialCandidate[] };
}

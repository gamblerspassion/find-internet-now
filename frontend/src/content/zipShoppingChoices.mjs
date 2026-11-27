import { getProgramByName } from "../data/commercial/partnerCatalog.mjs";
import {candidateRank,paidProgramInScope} from "../data/commercial/allSpeedMarketPolicy.mjs";

/** Follow approved commercial priority and exclude paused programs from featured sales.
 * Keep every underlying FCC market and research record intact.
 */
export function visibleCommercialCandidates(data, coveredProviders = []) {
  const covered = new Set(coveredProviders.map(v => String(v || "").toLowerCase()));
  return (data?.candidates || [])
    .filter(c => c?.provider && !covered.has(c.provider.toLowerCase()))
    .filter(c => paidProgramInScope(getProgramByName(c.provider),data?.state))
    .sort((a,b) => candidateRank(getProgramByName(a.provider),a)-candidateRank(getProgramByName(b.provider),b));
}
/** When the primary provider list has no or few actionable partner paths, show alternatives up front. */
export function shouldShowPartnerChoices(options = [], additionalCandidates = []) {
  if (!additionalCandidates.length) return false;
  const priority = options.filter(o => o.partnerCandidate || o.offer?.sellable === true).length;
  return options.length <= 3 || priority < 2;
}

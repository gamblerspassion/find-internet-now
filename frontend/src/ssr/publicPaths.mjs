import {TOOL_PATHS} from "../content/consumerTools.mjs";
import {STUDY_PATHS} from "../content/originalBroadbandStudies.mjs";
import {PROVIDER_EXPANSION_PATHS} from "../content/providerExpansion.mjs";
import {LOCAL_GUIDE_PATHS} from '../content/localShoppingSeo.mjs';
import { COMMERCIAL_PATHS } from "../content/commercialLandingPages.mjs";
/** Shared strict SSR path allowlist for all customer-facing page families.
 * Only URL syntax is checked here; render() subsequently checks actual source existence.
 * No unbounded name/ZIP permutations are added to the SEO inventory.
 */
const exactPaths=new Set([...COMMERCIAL_PATHS,...LOCAL_GUIDE_PATHS,...PROVIDER_EXPANSION_PATHS,...TOOL_PATHS,...STUDY_PATHS]);
export function validPublicPagePath(path) {
  if(typeof path==='string' && exactPaths.has(path.replace(/\/$/,''))) return true;
  return typeof path === 'string' &&
    /^\/(?:|find|explore|moving|lower-bill|disconnected|providers|compare|research|technology|about|how-it-works|methodology|contact|privacy|terms|zip\/\d{5}|internet\/[a-z]{2}(?:\/[a-z0-9-]+(?:\/(?:areas\/[a-z0-9-]+|[a-z0-9-]+))?)?|providers\/[a-z0-9-]+(?:\/[a-z]{2})?|compare\/[a-z0-9-]+|research\/[a-z0-9-]+|technology\/[a-z0-9-]+)\/?$/.test(path);
}

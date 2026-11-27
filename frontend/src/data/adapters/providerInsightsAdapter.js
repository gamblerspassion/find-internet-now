import { siteConfig, joinUrl } from "../../config/site";
import { getJson } from "../client/http";

let cache = null;
export function getProviderInsightsIndex() {
  if (!cache) {
    cache = getJson(joinUrl(siteConfig.marketDataBaseUrl,"providers/market-insights.json"));
    cache.catch(() => { cache = null; });
  }
  return cache;
}

import { siteConfig, joinUrl } from "../../config/site";
import { getJson } from "../client/http";

// A full national dataset: local shopping questions plus sourced comparisons.
// Loads only the requested ZIP prefix, not the entire national source.
const cache = new Map();
export async function getShoppingIntelligence(zip) {
  const code = String(zip || "").trim();
  if (!/^\d{5}$/.test(code)) return null;
  const prefix = code.slice(0, 3);
  let request = cache.get(prefix);
  if (!request) {
    request = getJson(joinUrl(siteConfig.marketDataBaseUrl, `shopping-guidance/${prefix}.json`));
    request.catch(() => cache.delete(prefix));
    cache.set(prefix, request);
  }
  try { const shard = await request; return shard.markets?.[code] ?? null; }
  catch { return null; }
}

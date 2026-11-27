import { siteConfig, joinUrl } from "../../config/site";
import { getJson } from "../client/http";

// One versioned editorial decision shard per ZIP3, keyed to the same source
// market and page blueprint. Failure is non-destructive: source market remains.
const cache = new Map();
export async function getEditorialDecision(zip) {
  const code = String(zip || "").trim();
  if (!/^\d{5}$/.test(code)) return null;
  const prefix = code.slice(0, 3);
  let request = cache.get(prefix);
  if (!request) {
    request = getJson(joinUrl(siteConfig.marketDataBaseUrl, `editorial/${prefix}.json`));
    request.catch(() => cache.delete(prefix));
    cache.set(prefix, request);
  }
  try { const shard = await request; return shard?.pages?.[code] || null; }
  catch { return null; }
}

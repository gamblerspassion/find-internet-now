import { siteConfig, joinUrl } from "../../config/site";
import { getJson } from "../client/http";

// Compact, source-backed editorial selection from New Site's 41,730 ZIP page blueprints.
// Each ZIP3 file contains only selection metadata; underlying FCC metrics still come from market shards.
const cache = new Map();
export async function getPageBlueprint(zip) {
  const code = String(zip || "").trim();
  if (!/^\d{5}$/.test(code)) return null;
  const prefix = code.slice(0, 3);
  let request = cache.get(prefix);
  if (!request) {
    request = getJson(joinUrl(siteConfig.marketDataBaseUrl, `page-blueprints/${prefix}.json`));
    request.catch(() => cache.delete(prefix));
    cache.set(prefix, request);
  }
  try { const shard = await request; return shard.pages?.[code] ?? null; }
  catch { return null; }
}

import { spectrumZipIsInSalesMarket } from "./territoryVisibility.mjs";

const ALLOWED_INTENTS = new Set(["moving", "lower-bill", "disconnected"]);

/** Keep the shopper's provider choice on a ZIP search, not on unrelated routes.
 * A Spectrum search cannot promote it outside the Cincinnati/Dayton territory.
 */
export function shoppingSearchDestination(href, { providerId = "", intent = "" } = {}) {
  const [path, query = ""] = String(href || "").split("?");
  const params = new URLSearchParams(query);
  if (ALLOWED_INTENTS.has(intent)) params.set("intent", intent);
  const zip = /^\/zip\/(\d{5})$/.exec(path)?.[1] || "";
  const brand = String(providerId || "").toLowerCase().trim();
  if (zip && /^[a-z0-9-]+$/.test(brand) && (brand !== "spectrum" || spectrumZipIsInSalesMarket(zip))) {
    params.set("provider", brand);
  }
  return path + (params.size ? `?${params.toString()}` : "");
}

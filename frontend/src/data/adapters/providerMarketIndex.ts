import { siteConfig, joinUrl } from "../../config/site";
import { getJson } from "../client/http";

/** Complete ZIP observations for each reporting/network identity; not retail sellability. */
export interface ProviderMarketZipRecord { zips: string[]; states: Record<string, number> }
export interface ProviderMarketZipIndex {
  schema: string;
  source_release: string;
  source_grain: string;
  providers: Record<string, ProviderMarketZipRecord>;
}
let record: Promise<ProviderMarketZipIndex> | null = null;
export function getProviderMarketZipIndex(): Promise<ProviderMarketZipIndex> {
  if (!record) {
    record = getJson<ProviderMarketZipIndex>(joinUrl(siteConfig.marketDataBaseUrl, "providers/market-zip-index.json"));
    record.catch(() => { record = null; });
  }
  return record;
}

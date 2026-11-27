import { siteConfig, joinUrl } from "../../config/site";
import { getJson, getJsonOrNull } from "../client/http";

export interface ProviderCityRecord {
  brand_id: string;
  brand_name: string;
  operator_ids: string[];
  city: string;
  city_slug: string;
  state: string;
  city_zip_count: number;
  reported_zip_count: number;
  reported_zips: string[];
  technologies: string[];
  max_reported_download_mbps: number | null;
  service_note?: string | null;
  source_basis: string;
  alternatives: { brand_id: string; name: string; reported_zip_count: number; technologies: string[] }[];
  index_candidate: boolean;
  index_reason: string;
}
interface StateIndex {
  schema: string;
  state: string;
  cities: Record<string, { city: string; state: string; brands: Record<string, ProviderCityRecord> }>;
}
export async function getProviderCityIndexForState(state: string): Promise<StateIndex | null> {
  const st = state.toUpperCase();
  if (!/^[A-Z]{2}$/.test(st)) return null;
  return getJsonOrNull<StateIndex>(joinUrl(siteConfig.marketDataBaseUrl, `provider-cities/${st}.json`));
}
export async function getProviderCity(state: string, city: string, brand: string): Promise<ProviderCityRecord | null> {
  if (!/^[a-z0-9-]+$/.test(city) || !/^[a-z0-9-]+$/.test(brand)) return null;
  const shard = await getProviderCityIndexForState(state);
  if (!shard || shard.schema !== "fin.provider-city-shard.v1") return null;
  return shard.cities?.[city]?.brands?.[brand] ?? null;
}
export async function getConsumerBrands(): Promise<Record<string, { name: string; operator_ids: string[]; service_note?: string }>> {
  const j = await getJson<any>(joinUrl(siteConfig.marketDataBaseUrl, "providers/consumer-brands.json"));
  if (j?.schema !== "fin.consumer-brands.v1") throw new Error("Unrecognized brand directory.");
  return j.brands;
}
export async function getProviderCityDirectory(brand: string): Promise<{ brand_id: string; cities: { state: string; city: string; city_slug: string; reported_zip_count: number; index_candidate: boolean }[] } | null> {
  if (!/^[a-z0-9-]+$/.test(brand)) return null;
  return getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `provider-cities/by-brand/${brand}.json`));
}

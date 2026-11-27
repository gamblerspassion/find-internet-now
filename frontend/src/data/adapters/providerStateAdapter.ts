import { siteConfig, joinUrl } from '../../config/site';
import { getJson, getJsonOrNull } from '../client/http';

export interface ProviderStateRecord {
  brand_id: string; brand_name: string; state: string; city_count: number;
  reported_zip_count: number; technologies: string[];
  cities: {city:string;city_slug:string;reported_zip_count:number;technologies:string[]}[];
  within_city_variations: {city:string;city_slug:string;technology:string;higher_zip:string;higher_pct:number;lower_zip:string;lower_pct:number;difference_points:number;source_period:string;sample_status?:string;higher_reported_locations?:number;lower_reported_locations?:number}[];
  source_period: string; index_candidate:boolean; seo_publication_approved?:boolean;
  multi_city_evidence_case?:string|null;
  multi_city_source_evidence?: {city:string;city_slug:string;zip:string;technology:string;reported_footprint_pct:number;reported_locations:number;reported_location_universe:number;source_period:string}[];
  multi_city_overlap_evidence?: {city:string;city_slug:string;alternative_brand_id:string;alternative_name:string;shared_zip_count:number;example_zip:string;source_period:string}[];
  retail_offer_verified:boolean;
  address_qualified_service:boolean; evidence_basis:string;
}
export async function getProviderState(state:string,brand:string):Promise<ProviderStateRecord|null> {
  if(!/^[a-z]{2}$/i.test(state)||!/^[a-z0-9-]+$/.test(brand))return null;
  const st=state.toUpperCase();
  const data=await getJsonOrNull<any>(joinUrl(siteConfig.marketDataBaseUrl,`provider-states/${st}.json`));
  if(data?.schema!=='fin.provider-state-shard.v1'||data.state!==st)return null;
  return data.providers?.[brand]||null;
}
export async function getProviderStateManifest():Promise<any> {
  const data=await getJson<any>(joinUrl(siteConfig.marketDataBaseUrl,'provider-states/manifest.json'));
  if(data?.schema!=='fin.provider-state-manifest.v1')throw new Error('Unknown provider-state evidence manifest');
  return data;
}

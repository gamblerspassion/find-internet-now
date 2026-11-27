import { siteConfig, joinUrl } from '../../config/site.ts';
import { getJsonOrNull } from '../client/http.ts';
/** Source-specific ZIP research for multi-ZIP city pages. No invented place-level statistics. */
export async function getCityZipDeepDive(state, slug) {
  const st=String(state||'').toUpperCase();
  if (!/^[A-Z]{2}$/.test(st) || !/^[a-z0-9-]+$/.test(String(slug||''))) return null;
  const j=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `city-zip-deepdives/${st}.json`));
  return j?.schema==='fin-city-zip-deepdive-v1' ? (j.cities?.[slug] || null) : null;
}

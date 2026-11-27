import { siteConfig, joinUrl } from '../../config/site.ts';
import { getJsonOrNull } from '../client/http.ts';

/** Source-backed city ZIP narrative, separate from commercial provider eligibility. */
export async function getCityResearch(state, slug) {
  const st=String(state||'').toUpperCase();
  if (!/^[A-Z]{2}$/.test(st) || !/^[a-z0-9-]+$/.test(String(slug||''))) return null;
  const payload=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `city-research/${st}.json`));
  return payload?.schema === 'fin-city-research-v1' && payload.state === st ? payload.cities?.[slug] || null : null;
}

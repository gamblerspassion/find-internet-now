import { siteConfig, joinUrl } from '../../config/site.ts';
import { getJsonOrNull } from '../client/http.ts';

/** A public, source-checked roster of every planned state city page.
 * Not a provider availability or indexed-page guarantee.
 */
export async function getStateCityDirectory(state) {
  const st = String(state||'').toUpperCase();
  if (!/^[A-Z]{2}$/.test(st)) return null;
  const value=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `national-city-first/state-city-directories/${st}.json`));
  return value?.schema==='fin-national-city-directory-v1' && value?.state===st ? value : null;
}

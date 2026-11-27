import { siteConfig, joinUrl } from '../../config/site.ts';
import { getJsonOrNull } from '../client/http.ts';

/** Named, canonical city relationship from the full ZIP migration register,
 * rather than a guessed city name/ZIP slug. No automatic redirect is issued.
 */
export async function getNationalZipDisposition(zip) {
  const z=String(zip||'');
  if(!/^\d{5}$/.test(z))return null;
  const doc=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `national-city-first/zip-route-decisions/${z.slice(0,3)}.json`));
  return doc?.schema==='fin-national-zip-dispositions-v1' && doc.prefix===z.slice(0,3)
    ? doc.decisions?.[z] || null : null;
}

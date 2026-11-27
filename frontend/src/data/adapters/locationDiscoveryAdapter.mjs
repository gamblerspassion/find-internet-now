import {siteConfig,joinUrl} from '../../config/site.ts';
import {getJsonOrNull} from '../client/http.ts';
import {normalizeLocation,matchDraftCities,verifiedZipAreaLinks} from '../../content/locationDiscovery.mjs';
export async function getDraftCitySuggestions(query){const q=normalizeLocation(query);if(!/^[a-z]/.test(q)||q.length<2)return [];const doc=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`lookup/phase2-city-search/${q[0]}.json`));return matchDraftCities(q,doc?.cities);}
export async function getVerifiedZipAreaLinks(zip){if(!/^\d{5}$/.test(zip||''))return [];const doc=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`lookup/verified-zip-area-links/${zip.slice(0,3)}.json`));return verifiedZipAreaLinks(doc,zip);}

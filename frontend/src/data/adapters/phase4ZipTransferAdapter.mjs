import {siteConfig,joinUrl} from '../../config/site.ts';
import {getJsonOrNull} from '../client/http.ts';
import {phase4RouteZips} from '../../content/phase4ZipTransfer.mjs';
export async function getPhase4TransferZips(state,route){
 const st=String(state||'').toUpperCase();if(!/^[A-Z]{2}$/.test(st))return [];
 const doc=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`national-city-first/zip-content-transfers/${st}.json`));
 return phase4RouteZips(doc,st,route);
}

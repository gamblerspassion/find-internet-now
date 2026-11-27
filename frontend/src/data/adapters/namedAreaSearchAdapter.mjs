import {isNamedLocalityLabel} from '../../content/namedLocalityLabel.mjs';
import { getJsonOrNull } from '../client/http.ts';
import { siteConfig, joinUrl } from '../../config/site.ts';
import { normalizeLocation } from '../../content/locationDiscovery.mjs';
import { getZipNamedAreaCandidates } from './namedLocalAreaAdapter.mjs';
const normalize = normalizeLocation;
const toSuggestion=(a,zip='')=>{
 const separate=Boolean(a.phase1SeparateCensusPlace);
 const historicMergedCommunity=Boolean(a.phase1HistoricalMergedCommunity);
 const st=a.state||a.parentCityUrl?.split('/')[2]?.toUpperCase()||'';
 const independentlyVerifiedZip=Boolean(zip && a.phase1ReconciledDiscoveryZctas?.includes(zip));
 return {kind:'area',id:`named-area:${a.url}`,
   label:historicMergedCommunity ? `${a.name} (historic community of Springdale), ${st}` : separate ? `${a.name}, ${st}` : `${a.name}, ${a.city||a.parentCity}, ${st}`,
   sublabel:historicMergedCommunity ? 'Former municipality merged into Springdale in 2020 · historical local research only' : separate ? 'Separate Census-recognized place · original ZIP research is historical, not confirmed place-wide coverage'
      : `Named local-area research · ${zip ? `associated with ZIP ${zip}` : `ZIP areas ${(a.zips||a.associatedZips||[]).slice(0,3).join(', ')}`}`,
   href:zip && (!historicMergedCommunity && (!separate || independentlyVerifiedZip)) ? `${a.url}?zip=${zip}` : a.url,
   zip:zip && (!historicMergedCommunity && (!separate || independentlyVerifiedZip)) ? zip : '', researchPreview:true};
};
export async function namedAreaSearchSuggestions(query) {
 const q=normalize(query);
 if (/^\d{5}$/.test(q)) {
   const rows=await getZipNamedAreaCandidates(q);
   return rows.slice(0,5).map(a=>toSuggestion({...a,state:a.parentCityUrl?.split('/')[2]?.toUpperCase(),city:a.parentCity},q));
 }
 if (!/^[a-z0-9]/.test(q) || q.length<3 || !/[a-z]/.test(q)) return [];
 const initial=/^\d/.test(q)?"numeric":q[0];
 const [j,p]=await Promise.all([initial==="numeric"?Promise.resolve(null):getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`named-local-areas/search-initial/${initial}.json`)),getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`phase3-neighborhoods/search-initial/${initial}.json`))]);
 const rows=x=>x?.schema==='fin-named-area-search-v1'?(x.areas||[]):[];
 return [...new Map([...rows(p),...rows(j)].map(a=>[a.url,a])).values()].filter(a=>isNamedLocalityLabel(a.name)&&(normalize(a.name).startsWith(q) || normalize(`${a.name} ${a.city} ${a.state}`).startsWith(q) || normalize(`${a.name} ${a.state}`).startsWith(q)))
  .slice(0,5).map(a=>toSuggestion(a));
}

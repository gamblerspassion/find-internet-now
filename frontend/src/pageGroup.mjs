import {TOOL_PATHS} from "./content/consumerTools.mjs";
import {STUDY_PATHS} from "./content/originalBroadbandStudies.mjs";
import {PROVIDER_EXPANSION_PATHS} from "./content/providerExpansion.mjs";
import { COMMERCIAL_LANDINGS } from "./content/commercialLandingPages.mjs";
/** Select the initial browser chunk using the same page families as App's route table. */
export function pageGroupForPath(pathname) {
  if([...TOOL_PATHS,...STUDY_PATHS].includes(String(pathname).replace(/\/+$/,'')))return 'toolsStudies';
  if(PROVIDER_EXPANSION_PATHS.includes(String(pathname).replace(/\/+$/,'')))return 'providerExpansion';
  const segments=String(pathname||'/').split('/').filter(Boolean).map(s=>{try{return decodeURIComponent(s).toLowerCase();}catch{return s.toLowerCase();}});
  const [first,,,fourth]=segments, n=segments.length;
  if(!n)return 'home';
  if(n===1&&['find','explore'].includes(first))return 'explore';
  if(n===1&&(['moving','lower-bill','disconnected'].includes(first)||Object.hasOwn(COMMERCIAL_LANDINGS,first)))return 'intent';
  if(first==='zip'&&n===2)return 'zip';
  if(first==='local-guides'&&n===4)return 'area';
  if(first==='internet'){
    if(n===5&&fourth==='areas')return 'neighborhood';
    if(n===4)return 'providerCity';
    if(n===2||n===3)return 'area';
  }
  if(first==='providers'&&n===3)return 'providerState';
  if(first==='providers'&&n<=2)return 'provider';
  if(first==='compare'&&n<=2)return 'compare';
  if(first==='research'&&n<=2)return 'research';
  return 'static';
}

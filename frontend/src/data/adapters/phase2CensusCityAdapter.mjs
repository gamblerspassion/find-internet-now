import {siteConfig,joinUrl} from '../../config/site.ts';
import {getJsonOrNull} from '../client/http.ts';
import {selectCensusGuide} from '../../content/censusGuideAliases.mjs';
const valid=(st,slug)=>/^[A-Z]{2}$/.test(st)&&/^[a-z0-9-]+$/.test(slug);
async function get(folder,state,slug){const doc=await getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl,`${folder}/${state}.json`));return folder==='phase2-census-guides'?selectCensusGuide(doc,state,slug):doc?.state===state?doc.cities?.[slug]||null:null;}
export async function getPhase2CensusCity(state,slug){const st=String(state||'').toUpperCase();if(!valid(st,slug))return null;const [original,additional]=await Promise.all([get('phase2-census-guides',st,slug),get('phase2-additional-guides',st,slug)]);return original||additional;}
export async function getPhase2CitySupplement(state,slug){const st=String(state||'').toUpperCase();return valid(st,slug)?get('phase2-city-supplements',st,slug):null;}

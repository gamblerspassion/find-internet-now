import {directoryParentSlugs} from '../../seo/localParentAliases.mjs';
import {isNamedLocalityLabel} from '../../content/namedLocalityLabel.mjs';
import {canonicalCensusGuideRoute} from '../../content/censusGuideAliases.mjs';
import { siteConfig, joinUrl } from '../../config/site.ts';
import { getJsonOrNull } from '../client/http.ts';

const validState = s => /^[A-Z]{2}$/.test(String(s || '').toUpperCase());
const validSlug = s => /^[a-z0-9-]+$/.test(String(s || ''));

/** Named-area records are source-backed *drafts*, not confirmed neighborhood polygons. */
const mergeByUrl=(a,b)=>[...new Map([...b,...a].map(x=>[x.url,x])).values()];
export async function getCityNamedAreaIndex(state, citySlug) {
  const st=String(state||'').toUpperCase();
  if (!validState(st) || !validSlug(citySlug)) return [];
  const [j,phase3]=await Promise.all([getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `named-local-areas/state-city-index/${st}.json`)),getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `phase3-neighborhoods/state-city-index/${st}.json`))]);
  const rows=x=>x?.schema==='fin-local-area-city-index-v1'?directoryParentSlugs(st,citySlug).flatMap(slug=>x.cities?.[slug]||[]):[];
  return mergeByUrl(rows(j),rows(phase3)).filter(a=>isNamedLocalityLabel(a.name));
}
export async function getNamedLocalArea(state, citySlug, areaSlug) {
  const st=String(state||'').toUpperCase();
  if (!validState(st) || !validSlug(citySlug) || !validSlug(areaSlug)) return null;
  const [j,phase3]=await Promise.all([getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `named-local-areas/by-city/${st}/${citySlug}.json`)),getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `phase3-neighborhoods/by-city/${st}/${citySlug}.json`))]);
  const supplement=phase3?.schema==='fin-phase3-area-guides-v1'&&phase3.state===st&&phase3.citySlug===citySlug?phase3.areas?.[areaSlug]:null;
  const original=j?.schema==='fin-local-area-city-drafts-v1'?j.areas?.[areaSlug]:null;
  const p=original || supplement?.draft;
  return p?.parentCitySlug===citySlug && p.state===st && p.slug===areaSlug ? {...p,...(p.phase2StandaloneCityGuide?{phase2StandaloneCityGuide:canonicalCensusGuideRoute(p.phase2StandaloneCityGuide)}:{}),phase3Research:supplement?.research||null} : null;
}
export async function getZipNamedAreaCandidates(zip) {
  if (!/^\d{5}$/.test(String(zip||''))) return [];
  const [j,phase3]=await Promise.all([getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `named-local-areas/zip-candidate-index/${zip.slice(0,3)}.json`)),getJsonOrNull(joinUrl(siteConfig.marketDataBaseUrl, `phase3-neighborhoods/zip-candidate-index/${zip.slice(0,3)}.json`))]);
  const rows=x=>x?.schema==='fin-zip-to-named-area-candidates-v1'?(x.zipCandidates?.[zip]||[]):[];
  return mergeByUrl(rows(j),rows(phase3)).filter(a=>isNamedLocalityLabel(a.name));
}

import { siteConfig, joinUrl } from "../../config/site";
import { stateName, slugify, US_STATES } from "../../config/states";
import type { AreaOverview, LocationSuggestion, MarketViewModel, SearchResult } from "../../types/market";
import type { Technology } from "../../types/provider";
import { getJson, getJsonOrNull } from "../client/http";
import {locationSearchIndex,matchingZipRows,matchingCities} from "../client/locationSearchIndex.mjs";
import { getMarketByZip, marketData } from "./marketAdapter";

export interface LookupZip { zip: string; area_label: string; city: string; state: string; center?: [number, number] | null }
export interface LookupIndex { release_id: string; zips: LookupZip[]; _fixture?: boolean }

let lookupPromise: Promise<LookupIndex> | null = null;

/** National lookup data (ZIP -> label/city/state/center). Small enough to cache once. */
export function getLookupIndex(): Promise<LookupIndex> {
  if (!lookupPromise) {
    lookupPromise = getJson<LookupIndex>(joinUrl(siteConfig.marketDataBaseUrl, "lookup/locations.json")).then((j) => ({
      ...j,
      zips: (j.zips || []).map((z) => ({ ...z, zip: String(z.zip).padStart(5, "0"), state: z.state.toUpperCase() })),
    }));
    lookupPromise.catch(() => (lookupPromise = null));
  }
  return lookupPromise;
}

export const looksLikeAddress = (q: string) => /^\d{1,8}\s+[^,]*[a-z]/i.test(q.trim());
/** Only a trailing ZIP (or ZIP+4) is geographic input, never a house number. */
export const extractSearchZip = (q: string) => q.trim().match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1] || null;

/** On-submit geographic resolution. Never implies retail availability or puts an address in a URL. */
export async function resolveAddressToZip(raw: string): Promise<SearchResult> {
  const query=raw.trim();
  const suppliedZip=extractSearchZip(query);
  const lookup=await getLookupIndex();
  const byZip: Map<string, LookupZip>=locationSearchIndex(lookup.zips).byZip;
  const hint=suppliedZip ? byZip.get(suppliedZip) : null;
  // Caller displays fallback as browsing a geographic market, never exact eligibility.
  const zipFallback=hint ? {kind:'zip' as const,id:`zip-${hint.zip}`,zip:hint.zip,state:hint.state,label:hint.zip,
    sublabel:`${hint.area_label}, ${hint.state} · ZIP-based lookup only`,href:`/zip/${hint.zip}`,center:hint.center??null} : null;
  const fallback=(message: string): SearchResult=>({query,status:'address_needs_geocoder',
    suggestions:zipFallback?[zipFallback]:[],message});
  if (!siteConfig.geocoderEndpoint) return fallback('Use your ZIP code to explore internet plans nearby, or send us your address and we’ll help.');
  try {
    const response=await fetch(siteConfig.geocoderEndpoint, {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({address:query}),signal:AbortSignal.timeout(10000)});
    const payload=await response.json().catch(()=>({}));
    if (!response.ok || payload.status!=='zip_matched' || !/^\d{5}$/.test(String(payload.zip||''))) {
      return fallback(suppliedZip ? 'Let’s explore the internet plans for your ZIP and find an option that fits.' : 'Include your ZIP or city to see internet options, or request help finding a plan.');
    }
    const exact=byZip.get(payload.zip);
    let selected=exact;
    let nearby=false;
    if(!selected && Array.isArray(payload.center) && payload.center.length===2) {
      const [longitude,latitude]=payload.center;
      if(Number.isFinite(longitude)&&Number.isFinite(latitude)) {
        // Keep the closest geographic research area within the known state;
        // comparing remote ZIPs across borders creates false local relevance.
        const stateHint=String(payload.state||hint?.state||'').toUpperCase();
        const sameState=stateHint?lookup.zips.filter(z=>z.state===stateHint):lookup.zips;
        let closest=Infinity;
        for (const z of sameState) {
          if(!z.center) continue;
          const dx=(z.center[0]-longitude)*Math.cos(latitude*Math.PI/180);
          const dy=z.center[1]-latitude;
          const d=dx*dx+dy*dy;
          if(d<closest){closest=d;selected=z;}
        }
        nearby=Boolean(selected);
      }
    }
    // V7: never turn an unrecognised address into a claim of no broadband.
    // ZIP and city geography can be used for browsing even after a failed match.
    if(!selected){
      const cityState=query.match(/,\s*([^,]{2,100}),\s*([A-Za-z]{2})(?:\s+\d{5})?\s*$/);
      if(cityState){const st=cityState[2].toUpperCase(),city=cityState[1].toLowerCase();
        selected=lookup.zips.find(z=>z.state===st&&z.city.toLowerCase()===city);
        nearby=Boolean(selected);
      }
    }
    if(!selected) return fallback('Try your ZIP or city and state to see nearby plans. You can also ask us to help.');
    const researchOnly=payload.source==='entered_zip_fallback';
    const sublabel=nearby?`Nearest ZIP research market · ${selected.area_label}, ${selected.state}`:
      researchOnly?`${selected.area_label}, ${selected.state} · ZIP supplied by you, not address matched`:
      `${selected.area_label}, ${selected.state} · Approximate street-area match`;
    const candidates=Array.isArray(payload.candidates)?payload.candidates.slice(0,16).map((v:any)=>({name:String(v.name||'').slice(0,75),technology:String(v.technology||'').slice(0,32),max_mbps:typeof v.max_mbps==='number'?v.max_mbps:null})).filter((v:any)=>v.name):[];
    const evidence=candidates.length?{precision:String(payload.precision||'zip_research'),providers:candidates}:null;
    return {query,status:'matches',suggestions:[{kind:'address',id:`address-zip-${selected.zip}`,label:`ZIP ${selected.zip}`,
      sublabel,href:`/zip/${selected.zip}`,zip:selected.zip,state:selected.state,center:payload.center || selected.center || null,
      streetMapCenter: !nearby && (payload.streetMapSource==='census_address_range'||payload.source==='census_address_range') && Array.isArray(payload.center) && payload.center.length===2 && payload.center.every(Number.isFinite) ? payload.center : null,
      streetMapSource: !nearby && (payload.streetMapSource==='census_address_range'||payload.source==='census_address_range') ? 'census_address_range' : undefined,
      addressEvidence:evidence,searchPrecision:String(payload.precision||'zip_research')}],
      message:researchOnly?'Here are internet options to explore near your ZIP. Choose the plan you prefer.':
        nearby?'We found nearby internet options worth exploring. Choose a plan or request help.':
        'We found internet options around your address. Choose a provider to explore plans.'};
  } catch {
    return fallback(suppliedZip ? 'Browse plans near your ZIP and choose the one you like. We can help with the details.' :
      'Try your ZIP or city, or ask us to help find internet options for your home.');
  }
}

/** Street-only autocomplete, with the local postal inventory as the routing authority. */
/** Reuse the existing national inventory; do not fetch location on page load. */
export async function searchRouteContext(pathname: string): Promise<{center?: [number,number],state?:string}> {
 const zip=pathname.match(/^\/zip\/(\d{5})(?:\/|$)/)?.[1];
 const city=pathname.match(/^\/internet\/([a-z]{2})\/([^/]+)(?:\/|$)/i);
 const state=pathname.match(/^\/internet\/([a-z]{2})(?:\/|$)/i)?.[1]?.toUpperCase();
 if(!zip&&!city)return state?{state}:{};
 try {
  const idx=await getLookupIndex();
  if(zip){
   const row=locationSearchIndex(idx.zips).byZip.get(zip);
   const valid=(v:unknown):v is [number,number]=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>=-180&&v[0]<=180&&v[1]>=-90&&v[1]<=90;
   if(valid(row?.center))return {center:row.center,state:row?.state};
   // The ZIP page already loads this market; reuse its map camera if postal center is unavailable.
   const market=marketData(await getMarketByZip(zip));
   return {center:valid(market?.camera?.center)?market.camera.center:undefined,state:row?.state||market?.state};
  }
  const rows=idx.zips.filter(z=>z.state===state&&slugify(z.city)===city?.[2]&&z.center);
  if(rows.length){const center:[number,number]=[rows.reduce((n,z)=>n+z.center![0],0)/rows.length,rows.reduce((n,z)=>n+z.center![1],0)/rows.length];return {center,state};}
 }catch{}
 return state?{state}:{};
}
export async function suggestStreetAddresses(raw: string, signal?: AbortSignal, center?: [number,number]): Promise<LocationSuggestion[]> {
 const query=raw.trim();
 if(query.length<7||!looksLikeAddress(query))return [];
 try{
  const r=await fetch('/.netlify/functions/location-suggest-context',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query, ...(center?{proximity:center}:{})}),signal:signal||AbortSignal.timeout(6000),cache:'no-store'});
  if(!r.ok)return [];
  const body=await r.json();
  const lookup=await getLookupIndex();
  const byZip=locationSearchIndex(lookup.zips).byZip;
  return (Array.isArray(body.suggestions)?body.suggestions:[]).slice(0,5).flatMap((v:any,i:number)=>{
   if(!v||!/^\d{5}$/.test(v.zip)||!byZip.has(v.zip)||typeof v.label!=='string'||typeof v.street!=='string'||typeof v.city!=='string'||typeof v.state!=='string'||byZip.get(v.zip)?.state!==v.state)return [];
   return [{kind:'address' as const,id:'mapbox-address-'+i,label:v.label,sublabel:'Street address',href:'/zip/'+v.zip,zip:v.zip,state:v.state,structuredAddress:{street:v.street,city:v.city,state:v.state,zip:v.zip},autocompleteSource:'mapbox' as const}];
  });
 }catch{return [];}
}

export async function searchLocations(raw: string): Promise<SearchResult> {
  const query = raw.trim();
  if (!query) return { query, status: "empty", suggestions: [] };
  const idx = await getLookupIndex();
  const q = query.toLowerCase();
  const out: LocationSuggestion[] = [];
  const embeddedZip = extractSearchZip(query);
  const zipQ = /^\d{1,5}$/.test(query) ? query : embeddedZip;

  if (zipQ) {
    matchingZipRows(idx.zips,zipQ).forEach((z: LookupZip) =>
      out.push({ kind: "zip", id: `zip-${z.zip}`, label: z.zip, sublabel: `${z.area_label}, ${z.state}`, href: `/zip/${z.zip}`, zip: z.zip, state: z.state, center: z.center ?? null }));
  }
  if (!/^\d+$/.test(query)) {
    matchingCities(idx.zips,q).forEach(({key,city,state:st,count,center}: {key:string;city:string;state:string;count:number;center:[number,number]|null}) => {
      out.push({ kind: "city", id: `city-${key}`, label: `${city}, ${st}`, sublabel: `${count} ZIP market${count > 1 ? "s" : ""}`, href: `/internet/${st.toLowerCase()}/${slugify(city)}`, state: st, center });
    });
    Object.entries(US_STATES)
      .filter(([code, name]) => name.toLowerCase().startsWith(q) || code.toLowerCase() === q)
      .slice(0, 3)
      .forEach(([code, name]) => out.push({ kind: "state", id: `state-${code}`, label: name, sublabel: "Statewide internet overview", href: `/internet/${code.toLowerCase()}`, state: code }));
  }

  if (looksLikeAddress(query)) {
    return {
      query,
      status: "address_needs_geocoder",
      suggestions: out,
      message: embeddedZip
        ? `Press Find Internet to see options near ZIP ${embeddedZip}, or ask us to help.`
        : "Press Find Internet to see options, or enter a ZIP or city to explore plans.",
    };
  }
  return out.length
    ? { query, status: "matches", suggestions: out }
    : { query, status: "no_match", suggestions: [], message: `Try a 5-digit ZIP or a city. You can also ask us to find internet options.` };
}

function rollup(markets: MarketViewModel[]): AreaOverview["networkRollup"] {
  const map = new Map<string, { name: string; techs: Set<Technology>; zips: Set<string>; max: number | null }>();
  markets.forEach((m) =>
    m.networks.forEach((n) => {
      const e = map.get(n.providerId) || { name: n.providerName, techs: new Set<Technology>(), zips: new Set<string>(), max: null };
      e.techs.add(n.technology);
      e.zips.add(m.zip);
      if (n.maxDownMbps !== null) e.max = Math.max(e.max ?? 0, n.maxDownMbps);
      map.set(n.providerId, e);
    }));
  return [...map.entries()]
    .map(([providerId, e]) => ({ providerId, providerName: e.name, technologies: [...e.techs], marketCount: e.zips.size, maxDownMbps: e.max }))
    .sort((a, b) => b.marketCount - a.marketCount);
}

async function buildOverview(kind: "state" | "city", state: string, zips: LookupZip[], city?: string): Promise<AreaOverview> {
  const capped = zips.slice(0, 24);
  const markets = (await Promise.all(capped.map((z) => getMarketByZip(z.zip)))).map(marketData).filter(Boolean) as MarketViewModel[];
  const cityMap = new Map<string, number>();
  zips.forEach((z) => cityMap.set(z.city, (cityMap.get(z.city) || 0) + 1));
  const withCenter = zips.find((z) => z.center);
  return {
    kind,
    state,
    stateName: stateName(state),
    city,
    citySlug: city ? slugify(city) : undefined,
    zips: zips.map((z) => ({ zip: z.zip, areaLabel: z.area_label, city: z.city })),
    cities: [...cityMap.entries()].map(([c, n]) => ({ city: c, slug: slugify(c), zipCount: n })).sort((a, b) => b.zipCount - a.zipCount),
    markets,
    networkRollup: rollup(markets),
    center: withCenter?.center ?? null,
  };
}

/** Prefers a precomputed overview file from the data engine; otherwise aggregates listed ZIP markets. */
export async function getStateOverview(state: string): Promise<AreaOverview | null> {
  const st = state.toUpperCase();
  const pre = await getJsonOrNull<AreaOverview>(joinUrl(siteConfig.marketDataBaseUrl, `overviews/states/${st}.json`));
  if (pre) return pre;
  const idx = await getLookupIndex();
  const zips=idx.zips.filter((z) => z.state === st);
  return zips.length ? buildOverview("state", st, zips) : null;
}

export async function getCityOverview(state: string, citySlug: string): Promise<AreaOverview | null> {
  const st = state.toUpperCase();
  const stateGroup = await getJsonOrNull<any>(joinUrl(siteConfig.marketDataBaseUrl, `overviews/cities_by_state/${st}.json`));
  const full = stateGroup?.cities?.[citySlug];
  if (full) return full as AreaOverview;
  const pre = await getJsonOrNull<AreaOverview>(joinUrl(siteConfig.marketDataBaseUrl, `overviews/cities/${st}/${citySlug}.json`));
  if (pre) return pre;
  const idx = await getLookupIndex();
  const zips = idx.zips.filter((z) => z.state === st && slugify(z.city) === citySlug);
  if (!zips.length) return null;
  return buildOverview("city", st, zips, zips[0].city);
}

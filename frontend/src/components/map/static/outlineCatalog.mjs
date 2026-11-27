/** Phase 4: same-origin, versioned geometry assets. No private address values in URLs. */
export const OUTLINE_ROOT='/zip-map/phase3';
export function bucket(key){let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return (h%16).toString(16).padStart(2,'0');}
const slug=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(s)?s:null;
export function mapIdentity({zip,state,citySlug,areaSlug}={}){
 if(/^\d{5}$/.test(zip||''))return `zip:${zip}`;
 const st=String(state||'').toUpperCase();if(!/^[A-Z]{2}$/.test(st))return null;
 if(areaSlug)return slug(citySlug)&&slug(areaSlug)?`area:${st}:${citySlug}/${areaSlug}`:null;
 if(citySlug)return slug(citySlug)?`city:${st}:${citySlug}`:null;
 return `state:${st}`;
}
export function registryPath(key){const [kind,st]=key.split(':');return kind==='zip'?`${OUTLINE_ROOT}/registry/zip/${st.slice(0,3)}.json.gz`:`${OUTLINE_ROOT}/registry/regions/${st}/${bucket(key)}.json.gz`;}
export function geometryPath(record){const ref=record?.refs?.[0];if(/^z:\d{5}$/.test(ref||''))return `/zip-map/geo/${ref.slice(2,5)}.json.gz`;if(!/^[A-Z]{2}$/.test(record?.state||'')||!ref)throw Error('Missing outline reference');return `${OUTLINE_ROOT}/geometry/regions/${record.state}/${bucket(ref)}.json.gz`;}
const cache=new Map();
export function clearOutlineCache(){cache.clear();}
async function getShard(url,fetcher){if(cache.has(url)){const v=cache.get(url);cache.delete(url);cache.set(url,v);return v;}const pending=(async()=>{const r=await fetcher(url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(`Outline HTTP ${r.status}`);let bytes=new Uint8Array(await r.arrayBuffer());if(bytes[0]===31&&bytes[1]===139){if(typeof DecompressionStream==='undefined')throw Error('Gzip decoding unavailable');bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}return JSON.parse(new TextDecoder().decode(bytes));})();cache.set(url,pending);while(cache.size>24)cache.delete(cache.keys().next().value);try{return await pending;}catch(e){if(cache.get(url)===pending)cache.delete(url);throw e;}}
export async function loadOutline(key,fetcher=globalThis.fetch){if(!key||!(/^(zip:\d{5}|state:[A-Z]{2}|city:[A-Z]{2}:[a-z0-9-]+|area:[A-Z]{2}:[a-z0-9-]+\/[a-z0-9-]+)$/.test(key)))throw Error('Invalid geographic identity');const data=await getShard(registryPath(key),fetcher);const record=data[key.startsWith('zip:')?key.slice(4):key];if(!record)throw Error('Selected location outline unavailable');const g=await getShard(geometryPath(record),fetcher);const ref=record.refs[0],geometry=ref.startsWith('z:')?g[ref.slice(2)]:g[ref]?.geometry;if(!geometry)throw Error('Missing geographic outline');return {record,geometry};}

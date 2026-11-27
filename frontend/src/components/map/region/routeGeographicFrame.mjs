import { resolveLocalAreaOutline } from './resolveLocalAreaOutline.mjs';
import { slugForRegion } from './resolveRegionOutline.mjs';
const cache=new Map();
const base=()=> (process.env.REACT_APP_REGION_ASSETS_BASE || (process.env.REACT_APP_SIGNAL_ASSETS_BASE ? process.env.REACT_APP_SIGNAL_ASSETS_BASE.replace(/\/+$/,'')+'/region-ids' : '/signal/assets/region-ids')).replace(/\/+$/,'');
const validSlug=s=>/^[a-z0-9-]+$/.test(String(s||''));
const validCenter=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&Math.abs(c[0])<=180&&Math.abs(c[1])<=85;
const validBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3]&&b[2]-b[0]<180;
async function load(state){
 const url=`${base()}/route-frames/${state}.json`;
 if(!cache.has(url)){
  const task=fetch(url,{signal:AbortSignal.timeout(10000)}).then(r=>{if(!r.ok)throw Error(`Geographic frame request failed: ${r.status}`);return r.json();}).then(j=>{if(j.schema!=='fin-route-geographic-frames-v1'||j.state!==state)throw Error('Invalid geographic frame shard');return j;}).catch(e=>{cache.delete(url);throw e;});
  cache.set(url,task);if(cache.size>24)cache.delete(cache.keys().next().value);
 }
 return cache.get(url);
}
export function selectRouteFrame(index,focus,area){
 const state=String(area?.state||focus?.state||'').toUpperCase();
 if(index?.state!==state)return null;
 if(area){if(!validSlug(area.parentCitySlug)||!validSlug(area.slug))return null;return index.areas?.[`${area.parentCitySlug}/${area.slug}`]||null;}
 if(focus?.city||focus?.citySlug){const slug=focus.citySlug||slugForRegion(focus.city);return validSlug(slug)?index.cities?.[slug]||null:null;}
 return index.stateFrame||null;
}
export function frameCamera(frame){
 if(!frame||!validCenter(frame.center))return null;
 if(frame.kind==='point')return {center:frame.center,zoom:frame.zoom||12};
 if(!validBounds(frame.bounds))return null;
 return {center:frame.center,bbox:frame.bounds,zoom:frame.kind==='state'?6:11};
}
export async function getRouteGeographicFrame(focus,area){
 const state=String(area?.state||focus?.state||'').toUpperCase();
 if(!/^[A-Z]{2}$/.test(state))return {kind:'unavailable'};
 const frame=selectRouteFrame(await load(state),focus,area), camera=frameCamera(frame);
 if(!camera)return {kind:'unavailable'};
 const label=area?.name||focus?.city||state;
 if(frame.kind==='neighborhood'){
  let timeout;
  const region=await Promise.race([resolveLocalAreaOutline(area).catch(()=>null),new Promise(resolve=>{timeout=setTimeout(()=>resolve(null),10000)})]).finally(()=>clearTimeout(timeout));
  if(region?.kind!=='neighborhood')return {kind:'point',camera:{center:camera.center,zoom:12},region:null,label:'Locality reference · boundary unavailable'};
  return {kind:frame.kind,camera,region:{...region,bounds:frame.bounds},label: ['CDND_ASSOCIATION_BOUNDARY','CDND_HOA_BOUNDARY'].includes(region.authority)?'Verified association footprint':region.feature?.properties?.municipal_geometry_kind==='NYC_2020_NEIGHBORHOOD_TABULATION_AREA'?'Census neighborhood tabulation area':region.feature?.properties?.municipal_geometry_kind==='MUNICIPAL_PLANNING_NEIGHBORHOOD'?'Municipal planning area':'Verified local-area boundary'};
 }
 if(frame.kind==='place' || frame.kind==='state')return {kind:frame.kind,camera,region:{kind:frame.kind,geoid:frame.geoid,state,city:label,bounds:frame.bounds},label:frame.scopeLabel||(frame.kind==='place'?'Census place boundary':'Census state boundary')};
 if(frame.kind==='zcta-list')return {kind:frame.kind,camera,region:{kind:'zcta-list',zips:frame.zips,state,city:label,bounds:frame.bounds},localityPoint:validCenter(frame.localityPoint)?frame.localityPoint:null,label:area?'Associated ZIP area · not a neighborhood boundary':'Associated ZIP areas · not a municipal boundary'};
 if(frame.kind==='point')return {kind:frame.kind,camera,region:null,contextZip:frame.contextZip||null,label:frame.contextZip?`Associated ZIP ${frame.contextZip} location · approximate`:'Verified locality point · boundary not available'};
 return {kind:'unavailable'};
}

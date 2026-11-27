import {SignalMarketClient} from './SignalMarketClient.mjs';
import {SignalContextClient} from './SignalContextClient.mjs';
import {SignalGeometryClient} from './SignalGeometryClient.mjs';
import {SignalCameraClient} from './SignalCameraClient.mjs';
import {presentSignalMarket} from './SignalCustomerPresentation.mjs';
export class SignalG2Controller {
 constructor({base,map,onMarket=()=>{},onSelection=()=>{},onMetric=()=>{},fetchImpl=globalThis.fetch}){
  this.base=base;this.map=map;this.onMarket=onMarket;this.onSelection=onSelection;this.onMetric=onMetric;
  this.market=new SignalMarketClient(base,{fetchImpl});this.context=new SignalContextClient(base,{fetchImpl});this.geometry=new SignalGeometryClient(base,{fetchImpl});this.camera=new SignalCameraClient(base,{fetchImpl});
  this.fetchImpl=fetchImpl;this.seq=0;this.pending=new Map();this.cache=new Map();this.initialized=false;
 }
 async #load(path){if(this.cache.has(path))return this.cache.get(path);
  if(!this.pending.has(path)){
   const promise=this.fetchImpl(this.base+path).then(r=>{if(!r.ok)throw Error('Asset request failed: '+r.status);return r.json()});this.pending.set(path,promise);
  }
  try{const result=await this.pending.get(path);this.cache.set(path,result);return result}finally{this.pending.delete(path)}
 }
 async start(){if(this.initialized)return;this.initialized=true;await this.map.initialize()}
 async zip(raw){
  const zip=SignalMarketClient.normalizeZip(raw),seq=++this.seq;
  // Geography and shopping evidence are separate. A postal ZIP without a
  // network-market packet may still have a source-supplied map position.
  const [market,context,fallback,polygon,exact] = await Promise.all([
   this.market.getZip(zip).catch(()=>null),
   this.context.getZip(zip).catch(()=>null),
   this.camera.getZip(zip).catch(()=>null),
   this.geometry.byZip(zip).catch(()=>null),
   this.#load(`official-cameras/by-prefix/${zip.slice(0,3)}.json`).then(j=>j.cameras?.[zip]||null).catch(()=>null)
  ]);
  if(seq!==this.seq)return {stale:true};
  const center=exact?.center||fallback?.center;
  if(!center)return {found:false,zip};
  this.onSelection({kind:'zip',zip,market:market||null});
  if(market){
   const view=context?presentSignalMarket(market,context):null;
   this.onMarket({market,context,view});
  }
  const scope=exact?'zip':fallback?.camera_scope==='city_context'?'city':'state';
  const zoom=exact?11:scope==='state'?5.5:(fallback?.map_zoom||9);
  // Wait for the map command to be accepted. A failed focus must never be
  // reported as successful while the user is still looking at the U.S. overview.
  await this.map.focus({center,bounds:exact?.bounds||null,zoom,
   boundary:SignalGeometryClient.feature(zip,polygon),purpose:scope==='state'?'state':'zip'});
  return {found:true,zip,scope,hasOfficialPolygon:!!polygon,
   hasMarketEvidence:!!market,cameraBasis:exact?'official_zcta_camera':fallback?.method||'source_camera'};
 }
 async state(abbr){const id=++this.seq;const code=String(abbr||'').toUpperCase(),d=await this.#load('official-cameras/states.json');
  if(id!==this.seq)return {stale:true};const item=d.by_abbr?.[code];if(!item)return {found:false};this.onSelection({kind:'state',state:code});
  await this.map.focus({center:item.center,bounds:item.bounds,zoom:6,boundary:null,purpose:'state'});return {found:true}
 }
 async stateByFips(fips){
  if(!/^\d{2}$/.test(String(fips)))return {found:false};
  const d=await this.#load('official-cameras/states.json');
  const item=d.by_fips?.[fips];if(!item)return {found:false};
  const abbr=Object.keys(d.by_abbr||{}).find(code=>JSON.stringify(d.by_abbr[code]?.center)===JSON.stringify(item.center));
  return abbr?this.state(abbr):{found:false};
 }
 async city(city,state){
  const id=++this.seq;
  const code=String(state||'').trim().toUpperCase();
  const key=String(city||'').trim().toLowerCase()+'|'+code;
  const original=await this.#load('official-cameras/cities.json').catch(()=>null);
  if(id!==this.seq)return {stale:true};
  let item=original?.cities?.[key],scope='city';
  if(!item){
   const fallback=await this.#load(`official-cameras/city-fallback-by-state/${code}.json`).catch(()=>null);
   if(id!==this.seq)return {stale:true};
   if(fallback?.schema==='signal-city-camera-fallback-v1'&&fallback.state===code)
    item=fallback.cities?.[key]||null;
  }
  if(!item){
   // There is no credible local camera for this city in the map archive.
   // Show a genuine statewide overview instead of a false city coordinate or
   // dropping the visitor back at the national map.
   const states=await this.#load('official-cameras/states.json').catch(()=>null);
   if(id!==this.seq)return {stale:true};
   item=states?.by_abbr?.[code];scope='state';
  }
  if(!item)return {found:false,scope:'none'};
  this.onSelection({kind:'city',city,state:code,mapScope:scope});
  await this.map.focus({center:item.center,bounds:item.bounds||null,zoom:scope==='state'?5.5:(item.zoom||9),
   boundary:null,purpose:scope==='state'?'state':'city'});
  return {found:true,scope,cameraBasis:item.basis||'state_overview'};
 }
 async home(){++this.seq;this.onSelection({kind:'home'});return this.map.home()}
 prefetch(zip){return this.market.prefetchZip(zip)}
}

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
  const market=await this.market.getZip(zip);if(seq!==this.seq)return {stale:true};if(!market)return {found:false,zip};
  this.onSelection({kind:'zip',zip,market}); // UI updates before satellite rendering.
  const cPromise=this.context.getZip(zip).catch(()=>null);
  const all=await Promise.all([
   cPromise,
   this.camera.getZip(zip).catch(()=>null),
   this.geometry.byZip(zip).catch(()=>null),
   this.#load(`official-cameras/by-prefix/${zip.slice(0,3)}.json`).then(j=>j.cameras?.[zip]||null).catch(()=>null)
  ]);
  if(seq!==this.seq)return {stale:true};
  const [context,fallback,polygon,exact]=all;
  const view=context?presentSignalMarket(market,context):null;
  this.onMarket({market,context,view});
  const center=exact?.center||fallback?.center||[-98,38.5];
  const bounds=exact?.bounds||null;
  this.map.focus({center,bounds,zoom:exact?11:(fallback?.map_zoom||9),boundary:SignalGeometryClient.feature(zip,polygon),purpose:'zip'}).catch?.(()=>{});
  return {found:true,zip,hasOfficialPolygon:!!exact,view};
 }
 async state(abbr){const id=++this.seq;const code=String(abbr||'').toUpperCase(),d=await this.#load('official-cameras/states.json');
  if(id!==this.seq)return {stale:true};const item=d.by_abbr?.[code];if(!item)return {found:false};this.onSelection({kind:'state',state:code});
  this.map.focus({center:item.center,bounds:item.bounds,zoom:6,boundary:null,purpose:'state'}).catch?.(()=>{});return {found:true}
 }
 async stateByFips(fips){
  if(!/^\d{2}$/.test(String(fips)))return {found:false};
  const d=await this.#load('official-cameras/states.json');
  const item=d.by_fips?.[fips];if(!item)return {found:false};
  const abbr=Object.keys(d.by_abbr||{}).find(code=>JSON.stringify(d.by_abbr[code]?.center)===JSON.stringify(item.center));
  return abbr?this.state(abbr):{found:false};
 }
 async city(city,state){const id=++this.seq;const d=await this.#load('official-cameras/cities.json');if(id!==this.seq)return {stale:true};
  const key=String(city||'').trim().toLowerCase()+'|'+String(state||'').trim().toUpperCase(),item=d.cities?.[key];if(!item)return {found:false};
  this.onSelection({kind:'city',city,state});this.map.focus({center:item.center,bounds:item.bounds,zoom:9,boundary:null,purpose:'city'}).catch?.(()=>{});return {found:true}
 }
 async home(){++this.seq;this.onSelection({kind:'home'});return this.map.home()}
 prefetch(zip){return this.market.prefetchZip(zip)}
}

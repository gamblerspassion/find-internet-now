import { getPartnerStartingPrice, getPartnerPublishedSpeedMbps } from '../data/commercial/shoppingPriceCatalog.mjs';
export const LOCAL_GUIDE_MARKETS=Object.freeze(["nv/las-vegas","tx/houston","tx/dallas","tx/san-antonio","ca/los-angeles","co/denver","fl/jacksonville","wa/seattle","tx/austin","pa/philadelphia","nc/charlotte","ca/san-diego","il/chicago","ca/san-francisco","ga/atlanta","oh/columbus"]);
export const LOCAL_GUIDE_PATHS=Object.freeze(LOCAL_GUIDE_MARKETS.map(x=>'/local-guides/'+x+'/cheap-internet'));
export function localGuidePath(state,city){const p='/local-guides/'+String(state||'').toLowerCase()+'/'+city+'/cheap-internet';return LOCAL_GUIDE_PATHS.includes(p)?p:null;}
export function localShoppingEvidence(programs=[],rows=[],zips=[],state=''){
 const valid=new Set(zips.map(z=>String(typeof z==='string'?z:z?.zip||'')).filter(z=>/^\d{5}$/.test(z)));
 const networks=new Map();
 for(const r of rows){if(!valid.has(r.zip)||!r.technology||!r.id)continue;const g=networks.get(r.technology)||{type:r.technology,providers:new Set(),zips:new Set(),max:null};g.providers.add(r.id);g.zips.add(r.zip);if(Number.isFinite(r.maxDownMbps)&&r.maxDownMbps>0)g.max=Math.max(g.max||0,r.maxDownMbps);networks.set(r.technology,g);}
 const priced=programs.flatMap(p=>{const local=(p.zips||[]).filter(z=>valid.has(z));if(!local.length)return [];const price=getPartnerStartingPrice(p.id,state,p.technology);if(!price||!Number.isFinite(price.amount)||price.amount<=0)return [];return [{id:p.id,brandId:p.brandId,name:p.name,technology:p.technology,zips:[...new Set(local)],amount:price.amount,terms:price.terms,sourceUrl:price.sourceUrl,sourceKind:price.sourceKind,speed:getPartnerPublishedSpeedMbps(p.id,state,p.technology)}];}).sort((a,b)=>a.amount-b.amount||a.name.localeCompare(b.name));
 return {priced,networks:[...networks.values()].map(g=>({type:g.type,providers:g.providers.size,zips:g.zips.size,max:g.max})).sort((a,b)=>a.type.localeCompare(b.type)),zipCount:valid.size};
}
export const localGuideReady=e=>e.priced.length>=2&&new Set(e.priced.map(p=>p.brandId)).size>=2&&e.zipCount>0;

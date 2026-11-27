/** Commercial eligibility before shopping display: no FCC network auto-publishing. */
import {resolveOrderHref,validateNativeOffer} from './SignalOrderBridge.mjs';
const zipPattern=/^\d{5}$/;
const normalize=v=>Array.isArray(v)?v.map(x=>String(x).trim().toUpperCase()):[];
function covers(region,zip,state){
 if(!region||typeof region!=='object')return false;
 if(normalize(region.zip_exclusions).includes(zip)||normalize(region.excluded_zips).includes(zip))return false;
 if(normalize(region.state_exclusions).includes(state))return false;
 return region.all_zips===true||normalize(region.zip_allowlist).includes(zip)||normalize(region.allowed_zips).includes(zip)||normalize(region.states).includes(state)||normalize(region.state_allowlist).includes(state);
}
export function orderableOffers(catalog=[],zip,activeAgreements={},state=''){
 const z=String(zip||'');if(!zipPattern.test(z))throw Error('Valid ZIP required');
 const s=String(state||'').toUpperCase();
 return catalog.filter(o=>{
  if(!o||o.status!=='active'||!o.agreement_id)return false;
  const agreement=activeAgreements[o.agreement_id];
  if(!agreement||agreement.status!=='active'||!covers(agreement,z,s)||!covers(o,z,s))return false;
  if(agreement.channels?.length&&o.channel&&!normalize(agreement.channels).includes(String(o.channel).toUpperCase()))return false;
  if(o.route_type==='native'&&!validateNativeOffer(o))return false;
  if(resolveOrderHref(o,z,{agreement})==='#')return false;
  return true;
 }).sort((a,b)=>Number(b.featured_priority||0)-Number(a.featured_priority||0)||String(a.provider_id||'').localeCompare(String(b.provider_id||''))||String(a.offer_id||'').localeCompare(String(b.offer_id||'')));
}
export function selectMarketOffers(catalog=[],zip,agreements={},state=''){
 const all=orderableOffers(catalog,zip,agreements,state);
 const featured=all.find(o=>o.featured_allowed!==false)||null;
 return {featured,alternatives:all.filter(o=>o!==featured),all};
}
export function safeOrderHref(url){
 try{const u=new URL(url);return u.protocol==='https:'?u.toString():'#'}catch{return '#'}
}

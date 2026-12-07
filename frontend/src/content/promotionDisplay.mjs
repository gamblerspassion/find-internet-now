// Promotions change independently of recurring plan prices. The existing R2
// feed can override bundled offers without a Netlify build.
export function mergePromotionFeeds(bundled,remote){
 if(remote?.schema!=='fin-active-promotions-v1'||!Array.isArray(remote.offers))return bundled;
 const entries=new Map((bundled?.offers||[]).filter(p=>p?.id).map(p=>[p.id,p]));
 for(const p of remote.offers){
  if(!p?.id)continue;
  const previous=entries.get(p.id);
  // An explicitly disabled remote record removes an offer immediately.
  if(p.status==='inactive'){entries.set(p.id,p);continue;}
  if(!previous||Date.parse(p.verifiedAt)>=Date.parse(previous.verifiedAt))
    entries.set(p.id,p);
 }
 for(const id of remote.suppressedIds||[])entries.delete(id);
 return {schema:'fin-active-promotions-v1',offers:[...entries.values()]};
}
export function selectPromotion(feed,{programId,speed,state,zip,planId,providerLevel=false,eligible=true,now=Date.now()}={}){
 if(!eligible||feed?.schema!=='fin-active-promotions-v1'||!Array.isArray(feed.offers))return null;
 const normalizedState=String(state||'').toUpperCase();
 const item=feed.offers.find(p=>{
  if(!p||p.status==='inactive'||p.programId!==programId||!['owner_confirmed','direct_checkout'].includes(p.approval))return false;
  if(p.approval==='direct_checkout'&&programId!=='starlink')return false;
  const checked=Date.parse(p.verifiedAt),expires=Date.parse(p.expiresAt);
  if(!Number.isFinite(checked)||!Number.isFinite(expires)||checked>now||now>=expires)return false;
  if(!Array.isArray(p.excludedStates)||p.excludedStates.includes(normalizedState))return false;
  if(p.states&&(!Array.isArray(p.states)||!p.states.includes(normalizedState)))return false;
  if(p.zipPrefixes&&(!Array.isArray(p.zipPrefixes)||!p.zipPrefixes.some(prefix=>String(zip||'').startsWith(prefix))))return false;
  if(!Array.isArray(p.speeds)||(!providerLevel&&p.speeds.length&&!p.speeds.includes(Number(speed))))return false;
  if(p.planIds&&(!providerLevel&&!p.planIds.includes(String(planId||''))))return false;
  return typeof p.headline==='string'&&p.headline.length<=32&&typeof p.providerHeadline==='string'&&p.providerHeadline.length<=32&&typeof p.terms==='string'&&p.terms.length<=1500&&typeof p.sourceUrl==='string'&&p.sourceUrl.startsWith('https://');
 });
 return item?{...item,label:providerLevel?item.providerHeadline:item.headline}:null;
}

// Promotions are independent of plan prices, provider rankings and availability.
export function selectPromotion(feed,{programId,speed,state,providerLevel=false,eligible=true,now=Date.now()}={}){
 if(!eligible||feed?.schema!=="fin-active-promotions-v1"||!Array.isArray(feed.offers))return null;
 const item=feed.offers.find(p=>{
  if(!p||p.programId!==programId||!["owner_confirmed","direct_checkout"].includes(p.approval))return false;
  if(p.approval==="direct_checkout"&&programId!=="starlink")return false;
  const checked=Date.parse(p.verifiedAt),end=Date.parse(p.expiresAt);
  if(!Number.isFinite(checked)||!Number.isFinite(end)||checked>now||now>=end||now-checked>48*3600000)return false;
  if(!Array.isArray(p.excludedStates)||p.excludedStates.includes(String(state||"").toUpperCase()))return false;
  if(!Array.isArray(p.speeds)||(!providerLevel&&p.speeds.length&&!p.speeds.includes(Number(speed))))return false;
  return typeof p.headline==="string"&&p.headline.length<=32&&typeof p.providerHeadline==="string"&&p.providerHeadline.length<=32&&typeof p.terms==="string"&&p.terms.length<=1500&&typeof p.sourceUrl==="string"&&p.sourceUrl.startsWith("https://");
 });
 return item?{...item,label:providerLevel?item.providerHeadline:item.headline}:null;
}

/** Request-only offers must never inherit live checkout authority from a different market. */
const normalizeState=s=>String(s||'').trim().toUpperCase();
const normalizeZip=z=>String(z||'').trim();
export function sameRequestMarket(initialZip,initialState,zip,state){return /^\d{5}$/.test(normalizeZip(initialZip))&&normalizeZip(initialZip)===normalizeZip(zip)&&/^[A-Z]{2}$/.test(normalizeState(initialState))&&normalizeState(initialState)===normalizeState(state);}
const stateMatches=(a,b)=>!a||normalizeState(a)===normalizeState(b);
export function requestScopeApplies(offer,initialState,state,zip){
 const scope=offer?.requestScope;
 return Boolean(scope&&stateMatches(initialState,state)&&(!scope.zips.length||/^\d{0,4}$/.test(normalizeZip(zip))||scope.zips.includes(normalizeZip(zip))));
}
export function scopedRequestOffers({offer,feed,initialZip,initialState,zip,state}={}){
 const matchingFeed=feed&&sameRequestMarket(feed.zip,feed.state,zip,state); const rows=matchingFeed&&Array.isArray(feed.offers)?feed.offers:[];
 const byId=new Map(rows.filter(x=>x?.providerId).map(x=>[x.providerId,x]));
 if(offer?.providerId&&requestScopeApplies(offer,initialState,state,zip)&&(!initialZip||sameRequestMarket(initialZip,initialState,zip,state))){
  byId.set(offer.providerId,{...offer,sellable:false,orderHref:null});
  return [...byId.values()];
 }
 if(offer?.providerId&&!offer.requestScope&&stateMatches(initialState,state)&&(!initialZip||sameRequestMarket(initialZip,initialState,zip,state))&&(!byId.has(offer.providerId)||(offer.sellable===false && (offer.programId||offer.technology) && byId.get(offer.providerId)?.sellable!==true))){
  const same=sameRequestMarket(initialZip,initialState,zip,state);byId.set(offer.providerId,same?offer:{...offer,sellable:false,orderHref:null});
 }
 return [...byId.values()];
}
export function requestProviderName({selectedId,initialId,initialName,activeOffer}={}){return activeOffer?.providerName||(selectedId&&selectedId===initialId?initialName:'')||selectedId||'Not sure';}
export function canSubmitRequest({step,busy,completeContact,consent}={}){return step===3&&!busy&&completeContact===true&&consent===true;}
export function planAfterMarketEdit({initialZip,initialState,initialPlanId,planId,offer,state,zip,previousZip=initialZip,previousState=initialState}={}){
 // Address-field blur/autofill may emit the same value. Do not discard a real selection.
 if(sameRequestMarket(previousZip,previousState,zip,state))return planId||'';
 if(!stateMatches(initialState,state)||initialZip)return '';
 const plan=offer?.plans?.find(p=>p.planId===planId);
 if(offer?.requestScope&&!requestScopeApplies(offer,initialState,state,zip))return '';
 return plan&&offer.sellable!==true&&!plan.sellable&&!plan.isDemo?planId:'';
}

/** A provider switch must never inherit the previous provider's program or technology. */
export function requestProgramScope({selectedId,initialId,activeOffer,initialOffer,sameMarket,initialZip,zip}={}) {
 const useInitial=Boolean(selectedId && selectedId===initialId && (sameMarket || activeOffer===initialOffer || (!initialZip&&!zip)));
 return {programId:activeOffer?.programId || (useInitial?initialOffer?.programId:null) || null,technology:activeOffer?.technology || (useInitial?initialOffer?.technology:null) || null};
}

// A preference is not an offer. Do not put national catalog entries in the
// market offer array or assign them price, serviceability or checkout authority.
export function requestPreferenceChoices(programs=[],offers=[]){
 const localIds=new Set(offers.map(o=>o.providerId));
 const groups=new Map();
 for(const p of programs){
  if(!p.featuredInSearch||!p.brandId||!p.name||localIds.has(p.brandId))continue;
  const names=groups.get(p.brandId)||[];
  if(!names.includes(p.name))names.push(p.name);
  groups.set(p.brandId,names);
 }
 return [...groups].map(([providerId,names])=>({providerId,providerName:names.join(' / ')}));
}
export function canChooseRequestPath(providerId){return typeof providerId==='string'&&Boolean(providerId.trim())&&providerId!=='__guided__';}
/** Retain an explicit plan preference, never the original market's serviceability. */
export function resolveRequestPlan(plans,planId,preference,providerId){return plans.find(p=>p.planId===planId)||(preference?.providerId===providerId?preference.plan:null)||null;}
export function requestPlanReady(providerId,guided,plan){return canChooseRequestPath(providerId)&&Boolean(plan?.planId&&plan?.name&&!plan.isDemo);}

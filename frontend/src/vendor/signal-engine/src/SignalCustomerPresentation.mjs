/** Presentation-safe market research. Never equates a reported network with an orderable offer. */
export function presentSignalMarket(market,context,offers=[]){
  if(!market || !context || String(market.zip)!==String(context.zip))throw new Error('Matching market and context required');
  const locality=[context.city,context.state].filter(Boolean).join(', ')||'your area';
  const specific=context.scope==='zip_zcta_reported';
  const vicinity=context.scope==='city_associated_zctas'?'nearby ZIP areas':context.scope==='state_associated_zctas'?'your wider region':'your area';
  const networkCards=(context.research_networks||[]).slice(0,8).map(n=>({
    provider:n.provider,technology:n.technology,
    evidence:specific?'FCC-reported ZIP network':'FCC-reported network in '+vicinity,
    purchasable:false
  }));
  const activeOffers=(Array.isArray(offers)?offers:[]).filter(o=>o&&o.status==='active'&&o.order_route&&o.territory_eligible===true);
  const facts=[];
  if(specific && Number.isFinite(market?.bsls?.total))facts.push({label:'Reported serviceable locations',value:Math.round(market.bsls.total).toLocaleString('en-US')});
  if(specific && Number.isFinite(market?.fiber_pct))facts.push({label:'Fiber network footprint',value:Number(market.fiber_pct).toFixed(1)+'%'});
  return {
    zip:context.zip,locality,
    headline: 'Explore internet options in '+locality,
    subhead: activeOffers.length>0?'Compare featured plans and check your address for eligible offers.':'See the networks serving the area and check which plans qualify at your address.',
    researchHeader:specific?'Internet networks reported in ZIP '+context.zip:'Internet networks around '+locality,
    researchNote:specific?'Based on reported broadband network footprints. Plans are confirmed by address.':'Research from '+vicinity+'. Address qualification determines your actual plans.',
    networkCards,featuredOffers:activeOffers,facts,
    addressCheckUrl:'/check-availability?zip='+encodeURIComponent(context.zip),
    internalEvidenceScope:context.scope
  };
}

/** CTR metadata only; use existing public shopping data. No offer, ranking,
 * routing or publication changes. One price OR speed hook, never both. */
import { PARTNER_PROGRAMS, getProgramById } from '../data/commercial/partnerCatalog.mjs';
import { getPublishedPartnerGuide, shoppingPrice } from '../data/commercial/shoppingPriceCatalog.mjs';
import { commercialPlans, isCurrentShoppingPlan } from './commercialPlanSelection.mjs';
import { isBrandInSalesMarket } from './territoryVisibility.mjs';
const money=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:0});
const speed=n=>n>=1000?Number((n/1000).toFixed(2))+' Gig':n+' Mbps';
const positive=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const paidPlan=p=>Boolean(getProgramById(p?.programId)?.featuredInSearch)&&isCurrentShoppingPlan(p)&&p.sourceType==='PROVIDER_PUBLISHED_OFFER'&&Boolean(p.sourceUrl);
export function metadataHook(rows=[],mode='price'){
  const values=rows.map(p=>mode==='speed'?p.speed:p.amount).filter(positive);
  if(!values.length)return '';
  return mode==='speed'?'Up to '+speed(Math.max(...values)):'From '+money(Math.min(...values))+'/mo';
}
export function shoppingMeta(keyword,description,rows=[],mode='price',fallback='Plans & Availability'){
  const hook=metadataHook(rows,mode);
  return {title:keyword+(hook?' | '+hook:fallback?' | '+fallback:''),description};
}
const providerKeyword=name=>/\binternet\b/i.test(name)?name:name+' Internet';
export function programMetadataRows(programs=[],state=''){
  return programs.flatMap(p=>{
    if(!getProgramById(p.id)?.featuredInSearch)return [];
    const g=getPublishedPartnerGuide(p.id,state,p.technology);
    return (g?.plans||[]).filter(t=>!t.marketSpecificPromotion&&!t.isDemo&&!t.isHistoricalExample&&positive(t.monthlyUsd)).map(t=>({amount:t.monthlyUsd,speed:t.downloadMbps}));
  });
}
export function planMetadataRows(plans=[]){return plans.filter(paidPlan).map(p=>({amount:p.priceMonthly,speed:p.downloadMbps}));}
export function zipShoppingMeta(market,options=[]){
  const rows=options.flatMap(o=>{
    if(!o.partnerProgram?.featuredInSearch||!(o.partnerCandidate||o.offer?.sellable===true||o.checkoutHref))return [];
    if(!isBrandInSalesMarket(o.partnerProgram.brandId,market.state,market.zip))return [];
    const p=shoppingPrice(o,market.state,{includeResearch:false});
    return p&&!p.historical&&!p.informationalOnly&&positive(p.amount)?[{amount:p.amount}]:[];
  });
  return shoppingMeta('Internet Providers in '+market.zip,'Shop internet deals in ZIP '+market.zip+'. Compare local internet providers, new customer offers and availability.',rows);
}
export function areaShoppingMeta(place,programs=[],state='',near=false){
  return shoppingMeta('Internet Providers '+(near?'near ':'in ')+place,'Shop internet deals '+(near?'near ':'in ')+place+'. Compare local providers, new customer offers and availability.',programMetadataRows(programs,state));
}
// The retail catalog identifies programs by ID, not by a technology property.
const STATE_PROGRAM_TECHNOLOGIES={
  't-mobile-fiber':['fiber'],frontier:['fiber','dsl'],kinetic:['fiber','dsl'],brightspeed:['fiber','dsl'],
  'att-fiber':['fiber'],'verizon-fios':['fiber'],xfinity:['fiber','cable'],optimum:['fiber','cable'],
  't-mobile-home-internet':['fixed_wireless'],'att-internet-air':['fixed_wireless'],starlink:['satellite'],viasat:['satellite'],
};
export function stateShoppingMeta(place,state,brands=[]){
  const programs=brands.flatMap(b=>{
    if(!(b.reportedZips>0)||b.brandId==='spectrum')return [];
    return PARTNER_PROGRAMS.filter(p=>p.featuredInSearch&&p.brandId===b.brandId).flatMap(p=>
      (b.technologies||[]).filter(t=>STATE_PROGRAM_TECHNOLOGIES[p.id]?.includes(t)).map(technology=>({id:p.id,technology})));
  });
  return areaShoppingMeta(place,programs,state);
}
export function providerShoppingMeta(name,plans=[],place=''){
  const keyword=providerKeyword(name)+(place?' in '+place:' Deals');
  return shoppingMeta(keyword,'Shop '+providerKeyword(name)+(place?' in '+place:'')+'. Explore new customer offers, plans and availability.',planMetadataRows(plans));
}
export function providerAreaShoppingMeta(name,place,programs=[],state=''){
  return shoppingMeta(providerKeyword(name)+' in '+place,'Shop '+providerKeyword(name)+' deals in '+place+'. Explore new customer offers and availability.',programMetadataRows(programs,state));
}
export function nationalShoppingMeta(){
  return shoppingMeta('Internet Providers Near Me','Shop internet deals from leading providers. Explore fiber, cable and 5G internet offers in your area.',planMetadataRows(commercialPlans('best',{allTiers:true})));
}
const GUIDE_KEYWORDS={best:'Best Internet Providers Near Me',cheap:'Cheap Internet Providers Near Me',deals:'Internet Deals & Promotions',fast:'Fastest Internet Providers',gig:'Gigabit Internet Providers',fiber:'Fiber Internet Providers Near Me',cable:'Cable Internet Providers Near Me',satellite:'Satellite Internet Providers',wireless:'5G Home Internet Providers',rural:'Rural Internet Providers'};
export function guideShoppingMeta(d,plans=[]){
  if(!GUIDE_KEYWORDS[d.mode])return null;
  const type=d.mode==='fast'||d.mode==='gig'?'speed':'price';
  const keyword=GUIDE_KEYWORDS[d.mode];
  const desc=d.mode==='gig'?'Compare 1 Gig and multi-gig internet plans. Check prices, equipment requirements and gigabit availability at your address.':d.mode==='fast'?'Compare high-speed internet providers and the fastest advertised multi-gig tiers. Check upload speeds and availability at your address.':
    d.mode==='cheap'?'Shop affordable internet service, discounted plans and new customer offers from leading providers.':
    d.mode==='fiber'?'Shop fiber internet deals and new customer offers from leading providers. Compare availability in your area.':
    d.mode==='deals'?'Shop new customer internet specials, discounted plans and current provider offers.':
    'Shop '+keyword.replace(/ Near Me$/,'').toLowerCase()+'. Compare new customer offers and availability in your area.';
  return shoppingMeta(keyword,desc,planMetadataRows(plans),type);
}
export function localGuideShoppingMeta(topic,place,evidence=[]){
  const keyword=({'cheap-internet':'Cheap Internet Providers','fiber-internet':'Fiber Internet Providers','cable-internet':'Cable Internet Providers','fast-internet':'Fastest Internet Providers','fastest-internet':'Fastest Internet Providers','internet-deals':'Internet Deals'}[topic]||'Internet Providers')+' in '+place;
  return shoppingMeta(keyword,'Shop '+keyword.split(' in ')[0].toLowerCase()+' in '+place+'. Compare local offers and availability.',evidence,/fast/.test(topic)?'speed':'price');
}
export function comparisonShoppingMeta(a,b,aPlans=[],bPlans=[],sharedCount=0){
  if(!a||!b)return null;
  const rowsA=planMetadataRows(aPlans).filter(p=>positive(p.amount)),rowsB=planMetadataRows(bPlans).filter(p=>positive(p.amount));
  if(!rowsA.length||!rowsB.length)return null;
  const minA=Math.min(...rowsA.map(p=>p.amount)),minB=Math.min(...rowsB.map(p=>p.amount));
  const names=a+' vs '+b;
  const desc=names+': listed plans from '+money(minA)+'/mo and '+money(minB)+'/mo, respectively. Compare speeds, terms and availability'+(sharedCount>0?' in '+sharedCount.toLocaleString('en-US')+' shared ZIP areas.':'.');
  return shoppingMeta(names,desc.length<=160?desc:names+': compare plan prices, speed tiers, terms and local coverage.',[...rowsA,...rowsB]);
}

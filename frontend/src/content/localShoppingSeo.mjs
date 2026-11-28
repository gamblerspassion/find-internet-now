import {selectCityPartnerPrograms} from './cityPartnerPrograms.mjs';
import {commercialTechnology} from '../data/commercial/allSpeedMarketPolicy.mjs';
import {DEAL_EVIDENCE} from './commercialOfferEvidence.mjs';
import { getPublishedPartnerGuide } from '../data/commercial/shoppingPriceCatalog.mjs';
export const LOCAL_GUIDE_MARKETS=Object.freeze(["nv/las-vegas","tx/houston","tx/dallas","tx/san-antonio","ca/los-angeles","co/denver","fl/jacksonville","wa/seattle","tx/austin","pa/philadelphia","nc/charlotte","ca/san-diego","il/chicago","ca/san-francisco","ga/atlanta","oh/columbus"]);
export const LOCAL_TOPICS=Object.freeze({'cheap-internet':{label:'Affordable internet',heading:'Compare local prices and first-year costs'},'fiber-internet':{label:'Fiber internet',heading:'Compare fiber tiers and local network reach',technology:'fiber'},'cable-internet':{label:'Cable internet',heading:'Compare cable tiers and local network reach',technology:'cable'},'fastest-internet':{label:'High-speed internet',heading:'Compare advertised speed tiers',fast:true},'internet-deals':{label:'Internet deals',heading:'Compare published promotions and qualifying terms',deals:true}});
export const LOCAL_GUIDE_PATHS=Object.freeze(LOCAL_GUIDE_MARKETS.flatMap(x=>Object.keys(LOCAL_TOPICS).map(topic=>'/local-guides/'+x+'/'+topic)));
export function localGuidePath(state,city,topic='cheap-internet'){const p='/local-guides/'+String(state||'').toLowerCase()+'/'+city+'/'+topic;return LOCAL_GUIDE_PATHS.includes(p)?p:null;}
export function localShoppingEvidence(programs=[],rows=[],zips=[],state=''){
 const valid=new Set(zips.map(z=>String(typeof z==='string'?z:z?.zip||'')).filter(z=>/^\d{5}$/.test(z)));
 const networks=new Map();
 for(const r of rows){if(!valid.has(r.zip)||!r.technology||!r.id)continue;const g=networks.get(r.technology)||{type:r.technology,providers:new Set(),zips:new Set(),max:null};g.providers.add(r.id);g.zips.add(r.zip);if(Number.isFinite(r.maxDownMbps)&&r.maxDownMbps>0)g.max=Math.max(g.max||0,r.maxDownMbps);networks.set(r.technology,g);}
 const priced=programs.flatMap(p=>{const local=[...new Set((p.zips||[]).filter(z=>valid.has(z)))];if(!local.length)return [];const guide=getPublishedPartnerGuide(p.id,state,p.technology);if(!guide)return [];return guide.plans.filter(t=>!t.marketSpecificPromotion&&!t.isDemo&&!t.isHistoricalExample&&Number.isFinite(t.monthlyUsd)&&t.monthlyUsd>0).map((t,i)=>({key:p.id+':'+p.technology+':'+i,id:p.id,brandId:p.brandId,name:p.name,planName:t.name,technology:p.technology,zips:local,amount:t.monthlyUsd,terms:guide.terms,sourceUrl:guide.sourceUrl,sourceKind:guide.sourceKind,checkedOn:guide.verifiedOn,speed:t.downloadMbps,checkoutHref:p.checkoutHref||null}));}).sort((a,b)=>a.amount-b.amount||a.name.localeCompare(b.name));
 const zipPrices=[...valid].flatMap(zip=>{const p=priced.filter(x=>x.zips.includes(zip));return p.length?[{zip,amount:p[0].amount,brands:new Set(p.map(x=>x.brandId)).size,provider:p[0].name}]:[];}).sort((a,b)=>a.amount-b.amount||a.zip.localeCompare(b.zip));
 return {priced,zipPrices,networks:[...networks.values()].map(g=>({type:g.type,providers:g.providers.size,zips:g.zips.size,max:g.max})).sort((a,b)=>a.type.localeCompare(b.type)),zipCount:valid.size};
}
/** Split the reconciled city candidate feed by actual connection type BEFORE selecting program rows. Never assign fiber prices to copper ZIPs. */
export function exactTechnologyPrograms(evidence={},zips=[],state=''){
 const scoped=new Map();
 for(const [brand,rows] of Object.entries(evidence||{}))for(const r of Array.isArray(rows)?rows:[]){const t=commercialTechnology(r.technology);if(!t)continue;const group=scoped.get(t)||{};(group[brand]||=[]).push(r);scoped.set(t,group);}
 return [...scoped.entries()].flatMap(([technology,group])=>selectCityPartnerPrograms(group,zips,state).map(p=>({...p,technology})));
}
export function localTopicEvidence(e,topic='cheap-internet'){
 const t=LOCAL_TOPICS[topic];if(!t)return {...e,priced:[],networks:[],zipPrices:[],deals:[]};
 const priced=e.priced.filter(p=>(!t.technology||p.technology===t.technology)&&(!t.fast||p.speed>=1000));
 const networks=e.networks.filter(n=>!t.technology||n.type===t.technology);
 const zipPrices=e.zipPrices.map(z=>{const p=priced.filter(x=>x.zips.includes(z.zip));return p.length?{zip:z.zip,amount:p[0].amount,brands:new Set(p.map(x=>x.brandId)).size,provider:p[0].name}:null}).filter(Boolean).sort((a,b)=>a.amount-b.amount||a.zip.localeCompare(b.zip));
 const deals=t.deals?DEAL_EVIDENCE.filter(d=>priced.some(p=>p.id===d.programId&&p.sourceKind!=='historical')):[];
 return {...e,priced,networks,zipPrices,deals};
}
export const localGuideReady=(e,topic='cheap-internet')=>{const t=LOCAL_TOPICS[topic],x=localTopicEvidence(e,topic);return !!t&&new Set(x.priced.map(p=>p.brandId)).size>=2&&x.zipPrices.length>=2&&(!t.technology||x.networks.some(n=>n.zips>0))&&(!t.deals||x.deals.length>=2);};
export function firstYearCost({intro,regular,months,fees=0,monthlyFees=0}){if([intro,regular,months,fees,monthlyFees].some(x=>!Number.isFinite(x)||x<0)||months>12||!Number.isInteger(months))return null;return intro*months+regular*(12-months)+fees+monthlyFees*12;}

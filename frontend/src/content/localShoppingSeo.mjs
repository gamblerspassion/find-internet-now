import {selectCityPartnerPrograms} from './cityPartnerPrograms.mjs';
import {commercialTechnology} from '../data/commercial/allSpeedMarketPolicy.mjs';
import {DEAL_EVIDENCE} from './commercialOfferEvidence.mjs';
import { getPublishedPartnerGuide } from '../data/commercial/shoppingPriceCatalog.mjs';
import {LOCAL_GUIDE_EXPANSION} from './localGuidePilot.mjs';
const ORIGINAL_GUIDE_MARKETS=Object.freeze(["nv/las-vegas","tx/houston","tx/dallas","tx/san-antonio","ca/los-angeles","co/denver","fl/jacksonville","wa/seattle","tx/austin","pa/philadelphia","nc/charlotte","ca/san-diego","il/chicago","ca/san-francisco","ga/atlanta","oh/columbus"]);
export const LOCAL_TOPICS=Object.freeze({'cheap-internet':{label:'Affordable internet',heading:'Compare local prices and first-year costs'},'fiber-internet':{label:'Fiber internet',heading:'Compare fiber tiers and local network reach',technology:'fiber'},'cable-internet':{label:'Cable internet',heading:'Compare cable tiers and local network reach',technology:'cable'},'fastest-internet':{label:'High-speed internet',heading:'Compare advertised speed tiers',fast:true},'internet-deals':{label:'Internet deals',heading:'Compare published promotions and qualifying terms',deals:true}});
export const LOCAL_GUIDE_PATHS=Object.freeze([...new Set([...ORIGINAL_GUIDE_MARKETS.flatMap(x=>Object.keys(LOCAL_TOPICS).map(topic=>'/local-guides/'+x+'/'+topic)),...LOCAL_GUIDE_EXPANSION.map(r=>r.path)])]);
export const LOCAL_GUIDE_MARKETS=Object.freeze([...new Set(LOCAL_GUIDE_PATHS.map(p=>p.split('/').slice(2,4).join('/')))]);
export function localGuidePath(state,city,topic='cheap-internet'){const p='/local-guides/'+String(state||'').toLowerCase()+'/'+city+'/'+topic;return LOCAL_GUIDE_PATHS.includes(p)?p:null;}
export function localShoppingEvidence(programs=[],rows=[],zips=[],state=''){
 const valid=new Set(zips.map(z=>String(typeof z==='string'?z:z?.zip||'')).filter(z=>/^\d{5}$/.test(z)));
 const networks=new Map();
 for(const r of rows){if(!valid.has(r.zip)||!r.technology||!r.id)continue;const g=networks.get(r.technology)||{type:r.technology,providers:new Set(),zips:new Set(),max:null};g.providers.add(r.id);g.zips.add(r.zip);if(Number.isFinite(r.maxDownMbps)&&r.maxDownMbps>0)g.max=Math.max(g.max||0,r.maxDownMbps);networks.set(r.technology,g);}
 const priced=programs.flatMap(p=>{const local=[...new Set((p.zips||[]).filter(z=>valid.has(z)))];if(!local.length)return [];const guide=getPublishedPartnerGuide(p.id,state,p.technology);if(!guide)return [];return guide.plans.filter(t=>!t.marketSpecificPromotion&&!t.isDemo&&!t.isHistoricalExample&&Number.isFinite(t.monthlyUsd)&&t.monthlyUsd>0).map((t,i)=>({key:p.id+':'+p.technology+':'+i,id:p.id,brandId:p.brandId,name:p.name,planName:t.name,technology:p.technology,zips:local,amount:t.monthlyUsd,terms:guide.terms,sourceUrl:t.sourceUrl||guide.sourceUrl,sourceKind:guide.sourceKind,checkedOn:guide.verifiedOn,marketScope:t.marketScope||'Confirm address-specific terms',speed:t.downloadMbps,checkoutHref:p.checkoutHref||null}));}).sort((a,b)=>a.amount-b.amount||a.name.localeCompare(b.name));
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
 const priced=e.priced.filter(p=>p.sourceKind!=='provider_public_website_and_partner_approved_site_snapshot'&&(!t.technology||p.technology===t.technology)&&(!t.fast||p.speed>=1000));
 const networks=e.networks.filter(n=>(!t.technology||n.type===t.technology)&&(!t.fast||n.max>=1000));
 const zipPrices=e.zipPrices.map(z=>{const p=priced.filter(x=>x.zips.includes(z.zip));return p.length?{zip:z.zip,amount:p[0].amount,brands:new Set(p.map(x=>x.brandId)).size,provider:p[0].name}:null}).filter(Boolean).sort((a,b)=>a.amount-b.amount||a.zip.localeCompare(b.zip));
 const deals=t.deals?DEAL_EVIDENCE.filter(d=>priced.some(p=>p.id===d.programId&&p.sourceKind!=='historical')):[];
 return {...e,priced,networks,zipPrices,deals};
}
export const localGuideReady=(e,topic='cheap-internet')=>{const t=LOCAL_TOPICS[topic],x=localTopicEvidence(e,topic);return !!t&&new Set(x.priced.map(p=>p.brandId)).size>=2&&x.zipPrices.length>=2&&(!t.technology||x.networks.some(n=>n.zips>0))&&(!t.deals||x.deals.length>=2);};
/** Navigation may surface useful single-provider or network-only evidence without
 * claiming the guide meets the stronger multi-provider comparison standard. */
export function localGuidePresentation(e,topic){
 const t=LOCAL_TOPICS[topic];if(!t)return null;
 const x=localTopicEvidence(e,topic);
 if(localGuideReady(e,topic))return {...t,comparisonReady:true};
 if(t.technology&&x.networks.some(n=>n.zips>0))return {label:t.label,heading:x.priced.length?'Explore available plan examples and local network coverage':'Explore reported local network coverage',comparisonReady:false};
 if(t.fast&&(x.priced.length||x.networks.some(n=>n.zips>0)))return {label:'High-speed internet',heading:'Explore reported high-speed connections and listed tiers',comparisonReady:false};
 if(t.deals&&x.priced.length)return {label:x.deals.length?'Internet offers and prices':'Internet prices and offer terms',heading:x.deals.length?'Review published offers and plan prices':'Review plan prices and potential savings',comparisonReady:false};
 if(topic==='cheap-internet'&&x.priced.length)return {label:t.label,heading:'Review listed prices and estimate first-year costs',comparisonReady:false};
 return null;
}
export function firstYearCost({intro,regular,months,fees=0,monthlyFees=0}){if([intro,regular,months,fees,monthlyFees].some(x=>!Number.isFinite(x)||x<0)||months>12||!Number.isInteger(months))return null;return intro*months+regular*(12-months)+fees+monthlyFees*12;}

/** Counts describe the selected sample and never estimate household availability. */
export function localEvidenceInsights(e,topic){
 const p=e.priced||[],z=e.zipPrices||[],n=e.networks||[];
 if(topic==='cheap-internet')return [30,50,75].map(cap=>({label:`At or below $${cap}/mo`,value:z.filter(x=>x.amount<=cap).length,total:z.length,unit:'matched ZIP areas'}));
 if(topic==='fiber-internet'||topic==='cable-internet')return [100,500,1000].map(speed=>({label:`${speed>=1000?'1 Gig':speed+' Mbps'}+ listed tiers`,value:new Set(p.filter(x=>x.speed>=speed).flatMap(x=>x.zips)).size,total:e.zipCount,unit:'program-matched ZIP areas'}));
 if(topic==='fastest-internet')return [1000,2000,5000].map(speed=>({label:`${speed/1000} Gig+ listed tiers`,value:new Set(p.filter(x=>x.speed>=speed).map(x=>x.brandId)).size,total:new Set(p.map(x=>x.brandId)).size,unit:'priced provider brands'}));
 if(topic==='internet-deals')return [{label:'Provider programs with listed promotions',value:new Set((e.deals||[]).map(x=>x.programId)).size,total:new Set(p.map(x=>x.id)).size,unit:'priced programs'}];
 return n.map(x=>({label:x.type,value:x.zips,total:e.zipCount,unit:'reported ZIP areas'}));
}

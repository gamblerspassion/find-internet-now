import {planServiceFamily} from './providerServiceFamilies.mjs';
/** Page presentation only. A reported network or advertised price does not authorize an order. */
export const isDisplayPlan=p=>Boolean(p&&!p.isHistoricalExample&&!p.isDemo&&Number.isFinite(p.priceMonthly)&&p.priceMonthly>0&&p.checkedOn);
const genericProgramTypes={'t-mobile-home-internet':['fixed_wireless'],'spectrum':['cable','fiber'],'xfinity':['cable','fiber']};
export function planMatchesReportedTechnology(p,brandId,technologies=[]){
 const family=planServiceFamily(p,brandId),known=family==='other'?genericProgramTypes[p.programId]||[]:[family];
 return !technologies.length||known.some(t=>technologies.includes(t));
}
export function scopedPublishedPlans(plans=[],{brandId='',programId='',technologies=[]}={}) {
 return plans.filter(p=>isDisplayPlan(p)&&(!programId||p.programId===programId)&&planMatchesReportedTechnology(p,brandId,technologies.filter(Boolean)));
}
export function publishedPlanSummary(plans=[]){
 const regular=plans.filter(p=>isDisplayPlan(p)&&!p.marketSpecificPromotion);
 return {from:regular.length?Math.min(...regular.map(p=>p.priceMonthly)):null,maxDown:Math.max(0,...regular.map(p=>Number(p.downloadMbps)||0)),count:regular.length};
}
export function planComparisonFacts(a=[],b=[]){
 const first=publishedPlanSummary(a),second=publishedPlanSummary(b);
 return {first,second,priceDifference:first.from!==null&&second.from!==null?Math.round(Math.abs(first.from-second.from)*100)/100:null};
}

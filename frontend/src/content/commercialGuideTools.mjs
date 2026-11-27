export function costComparison(monthlyA,monthlyB,oneTimeA=0,oneTimeB=0){
 const values=[monthlyA,monthlyB,oneTimeA,oneTimeB].map(Number);if(values.some(v=>!Number.isFinite(v)||v<0))return null;
 const [a,b,fa,fb]=values;const first=a*12+fa,second=b*12+fb;
 return {first,second,difference:first-second};
}
export function selectGuidePlans(plans,{sort='recommended',budget=0,minSpeed=0}={}){
 const filtered=plans.filter(p=>(!budget||p.priceMonthly<=budget)&&(!minSpeed||(p.downloadMbps??0)>=minSpeed));
 if(sort==='price')return [...filtered].sort((a,b)=>a.priceMonthly-b.priceMonthly||a.programName.localeCompare(b.programName));
 if(sort==='speed')return [...filtered].sort((a,b)=>(b.downloadMbps??0)-(a.downloadMbps??0)||a.priceMonthly-b.priceMonthly);
 return filtered;
}

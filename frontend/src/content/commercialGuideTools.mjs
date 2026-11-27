export function costComparison(monthlyA,monthlyB,oneTimeA=0,oneTimeB=0){
 const values=[monthlyA,monthlyB,oneTimeA,oneTimeB].map(Number);if(values.some(v=>!Number.isFinite(v)||v<0))return null;
 const [a,b,fa,fb]=values;const first=a*12+fa,second=b*12+fb;
 return {first,second,difference:first-second};
}
export function selectGuidePlans(plans,{sort='recommended',budget=0,minSpeed=0,onePerProgram=false}={}){
 const filtered=plans.filter(p=>(!budget||p.priceMonthly<=budget)&&(!minSpeed||(p.downloadMbps??0)>=minSpeed));
 const ranked=sort==='price'?[...filtered].sort((a,b)=>a.priceMonthly-b.priceMonthly||a.programName.localeCompare(b.programName)):sort==='speed'?[...filtered].sort((a,b)=>(b.downloadMbps??0)-(a.downloadMbps??0)||a.priceMonthly-b.priceMonthly):filtered;
 if(!onePerProgram)return ranked;
 const seen=new Set();return ranked.filter(p=>{if(seen.has(p.programId))return false;seen.add(p.programId);return true;});
}

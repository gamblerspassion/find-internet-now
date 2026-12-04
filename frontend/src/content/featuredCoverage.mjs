/** Service-specific coverage; no new sales eligibility or network unions. */
export const validReach=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
export function serviceReach(rows=[],technology=''){
 const values=rows.filter(r=>technology&&r.technology===technology).map(r=>r.reportedCoveragePct??r.reach).filter(validReach);
 return values.length?Math.max(...values):null;
}
// Only demote known negligible coverage. Unknown evidence does not imply zero.
export const negligibleReach=v=>validReach(v)&&v<1;
export const compareFeaturedReach=(a,b)=>Number(negligibleReach(a.commercialReportedCoveragePct))-Number(negligibleReach(b.commercialReportedCoveragePct));
export function coverageLabel(v){
 return validReach(v)?'Coverage: '+(v>0&&v<0.01?'<0.01':Number(v.toFixed(2)).toString())+'%':'';
}
export function rankAreaPrograms(programs=[],rows=[],zips=[]){
 const allowed=new Set(zips.map(z=>String(typeof z==='string'?z:z?.zip||'')).filter(z=>/^\d{5}$/.test(z)));
 return programs.map(p=>{
 const eligible=new Set((p.zips||[]).filter(z=>allowed.has(z)));
 const matches=rows.filter(r=>eligible.has(r.zip)&&(r.brandId===p.brandId||r.id===p.brandId)&&r.technology===p.technology&&validReach(r.reach));
 const best=serviceReach(matches,p.technology);
 const observed=new Set(matches.filter(r=>r.reach>0).map(r=>r.zip));
 // Do not assume missing evidence is zero, or turn ZIP presence into household reach.
 const coverageText=allowed.size===1?coverageLabel(best):allowed.size>1&&observed.size?'Reported in '+observed.size+'/'+allowed.size+' ZIP areas':'';
 return {...p,commercialReportedCoveragePct:best,coverageText};
 }).sort((a,b)=>compareFeaturedReach(a,b)||a.rank-b.rank||a.name.localeCompare(b.name));
}

/** Retail product families are distinct from the FCC reporting identity.
 * Preserve the plan IDs, prices and request payload. Never infer a geographic
 * serviceable footprint from a retail catalog entry. */
const labels={fiber:'Fiber internet',fixed_wireless:'5G home / fixed wireless',cable:'Cable internet',dsl:'DSL internet',satellite:'Satellite internet',other:'Internet plans'};
export function planServiceFamily(plan,brandId){
 const t=String(plan.technology||'');
 const name=[plan.programName,plan.name,plan.shortName,plan.programId].join(' ').toLowerCase();
 if(brandId==='verizon'){
  if(/fios|fiber/.test(name))return 'fiber';
  if(/5g|lte|wireless/.test(name))return 'fixed_wireless';
 }
 if(t&&labels[t])return t;
 if(/fiber|fios/.test(name))return 'fiber';
 if(/5g|lte|internet air|fixed.wireless/.test(name))return 'fixed_wireless';
 if(/satellite|starlink|hughesnet|viasat/.test(name))return 'satellite';
 if(/\bdsl\b/.test(name))return 'dsl';
 if(/cable/.test(name))return 'cable';
 return 'other';
}
export function groupProviderPlans(plans=[],brandId){
 const groups=new Map();
 for(const plan of plans){const key=planServiceFamily(plan,brandId);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(plan);}
 const order=['fiber','cable','fixed_wireless','satellite','dsl','other'];
 return [...groups].sort(([a],[b])=>order.indexOf(a)-order.indexOf(b)).map(([key,plans])=>({key,label:brandId==='verizon'&&key==='fiber'?'Verizon Fios · Fiber':brandId==='verizon'&&key==='fixed_wireless'?'Verizon 5G Home / wireless':labels[key],plans}));
}
export function providerRetailTechnologies(profile,plans){
 return [...new Set([...(profile.technologies||[]),...groupProviderPlans(plans,profile.id).map(g=>g.key).filter(x=>x!=='other')])];
}

import {PARTNER_PROGRAMS} from '../data/commercial/partnerCatalog.mjs';
import {getProviderPlanExamples} from './providerPlans.mjs';
export const isCurrentShoppingPlan = p => Boolean(p && !p.isHistoricalExample && !p.marketSpecificPromotion && !p.isDemo && Number.isFinite(p.priceMonthly) && p.priceMonthly>0 && p.checkedOn && p.sourceType);
const serviceTypes={'t-mobile-fiber':'fiber',frontier:'fiber',kinetic:'fiber','att-fiber':'fiber',brightspeed:'fiber','verizon-fios':'fiber',spectrum:'cable-or-fiber',optimum:'cable-or-fiber',xfinity:'cable-or-fiber','t-mobile-home-internet':'fixed_wireless','att-internet-air':'fixed_wireless',starlink:'satellite','verizon-5g-home':'fixed_wireless'};
export const connectionLabel = t => ({fiber:'Fiber internet','cable-or-fiber':'Cable or fiber internet',fixed_wireless:'Wireless home internet',satellite:'Satellite internet'}[t]||'Home internet');
export function commercialPlans(mode){
 const programs=PARTNER_PROGRAMS.filter(p=>p.featuredInSearch),byId=new Map(programs.map(p=>[p.id,p]));
 const plans=[...new Set(programs.map(p=>p.brandId))].flatMap(id=>getProviderPlanExamples(id).filter(p=>isCurrentShoppingPlan(p)&&byId.has(p.programId)).map(p=>({...p,id,connection:serviceTypes[p.programId]})));
 if(['contract','bundle'].includes(mode))return []; // No verified structured contract or bundle terms in the national catalog.
 const filtered=plans.filter(p=>mode==='gig'?p.downloadMbps>=1000:mode==='fast'?p.downloadMbps>0:mode==='rural'?['fixed_wireless','satellite'].includes(p.connection):mode==='fiber'?p.connection==='fiber':mode==='wireless'?p.connection==='fixed_wireless':mode==='cheap'?p.priceMonthly<=50:true);
 const ranked=filtered.sort((a,b)=>['fast','gig'].includes(mode)?b.downloadMbps-a.downloadMbps||a.priceMonthly-b.priceMonthly:mode==='best'?byId.get(a.programId).rank-byId.get(b.programId).rank||a.priceMonthly-b.priceMonthly:a.priceMonthly-b.priceMonthly);
 const seen=new Set();return ranked.filter(p=>{if(seen.has(p.programId))return false;seen.add(p.programId);return true;});
}

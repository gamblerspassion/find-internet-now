import {PARTNER_PROGRAMS} from '../data/commercial/partnerCatalog.mjs';
import {getProviderPlanExamples} from './providerPlans.mjs';
import {CONTRACT_EVIDENCE,BUNDLE_EVIDENCE,DEAL_EVIDENCE,ADDITIONAL_FIBER_EVIDENCE} from './commercialOfferEvidence.mjs';
export const isCurrentShoppingPlan = p => Boolean(p && !p.isHistoricalExample && !p.marketSpecificPromotion && !p.isDemo && Number.isFinite(p.priceMonthly) && p.priceMonthly>0 && p.checkedOn && p.sourceType);
const serviceTypes={'t-mobile-fiber':'fiber',frontier:'fiber',kinetic:'fiber','att-fiber':'fiber',brightspeed:'fiber','verizon-fios':'fiber',spectrum:'cable-or-fiber',optimum:'cable-or-fiber',xfinity:'cable-or-fiber','t-mobile-home-internet':'fixed_wireless','att-internet-air':'fixed_wireless',starlink:'satellite',viasat:'satellite','verizon-5g-home':'fixed_wireless'};
export const connectionLabel = t => ({fiber:'Fiber internet','cable-or-fiber':'Cable or fiber internet',fixed_wireless:'Wireless home internet',satellite:'Satellite internet'}[t]||'Home internet');
const programs=PARTNER_PROGRAMS.filter(p=>p.featuredInSearch),byId=new Map(programs.map(p=>[p.id,p]));
// A provider's archived, partner-approved rate is not a freshly verified national offer.
// Brightspeed national tiers in the November guide explicitly originate in October's archive.
const publicNationalPrice=p=>isCurrentShoppingPlan(p)&&p.sourceUrl&&p.sourceType==='PROVIDER_PUBLISHED_OFFER'&&p.programId!=='brightspeed';
export function allCommercialPlans(){
 return [...new Set(programs.map(p=>p.brandId))].flatMap(id=>getProviderPlanExamples(id).filter(p=>publicNationalPrice(p)&&byId.has(p.programId)).map(p=>({...p,id,connection:serviceTypes[p.programId]})));
}
export function commercialPlans(mode,{allTiers=false}={}){
 if(['bundle','tv','prepaid','unlimited'].includes(mode))return []; // Bundle discounts have a separate evidence card; no invented combined price.
 const contract=new Set(CONTRACT_EVIDENCE.map(e=>e.programId));
 const filtered=allCommercialPlans().filter(p=>mode==='cable'?p.connection==='cable-or-fiber':mode==='satellite'?p.connection==='satellite':mode==='assistance'?p.priceMonthly<=50:mode==='gig'?p.downloadMbps>=1000:mode==='fast'?p.downloadMbps>0:mode==='rural'?['fixed_wireless','satellite'].includes(p.connection):mode==='fiber'?p.connection==='fiber':mode==='wireless'?p.connection==='fixed_wireless':mode==='cheap'?p.priceMonthly<=50:mode==='gaming'?p.connection==='fiber':mode==='work'?p.connection==='fiber'||p.connection==='cable-or-fiber':mode==='contract'?contract.has(p.programId):true);
 const ranked=filtered.sort((a,b)=>['fast','gig'].includes(mode)?b.downloadMbps-a.downloadMbps||a.priceMonthly-b.priceMonthly:mode==='best'?byId.get(a.programId).rank-byId.get(b.programId).rank||a.priceMonthly-b.priceMonthly:a.priceMonthly-b.priceMonthly);
 if(allTiers)return ranked;
 const seen=new Set();return ranked.filter(p=>{if(seen.has(p.programId))return false;seen.add(p.programId);return true;});
}
export function evidenceForMode(mode){
 const evidence=mode==='contract'?CONTRACT_EVIDENCE:mode==='bundle'?BUNDLE_EVIDENCE:mode==='deals'||mode==='cheap'?DEAL_EVIDENCE.filter(e=>mode==='deals'||e.programId!=='att-fiber'):['fast','gig','fiber','gaming','work','best'].includes(mode)?ADDITIONAL_FIBER_EVIDENCE.filter(e=>['fast','gig'].includes(mode)||e.programId!=='att-fiber'):[];
 return evidence.flatMap(e=>{const p=byId.get(e.programId);return p?[{...e,id:p.brandId,programName:p.name,connection:serviceTypes[p.id]}]:[];});
}

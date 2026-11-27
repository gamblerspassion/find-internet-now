/** Unified public price boundary; never grants authorization or promotes held research. */
import {getPartnerStartingPrice} from './currentPartnerPriceGuide.mjs';
import {getInformationalPrice} from './informationalPricing.mjs';
export {getPublishedPartnerGuide,getPartnerStartingPrice,getPartnerPublishedSpeedMbps,getPartnerCardHeadline} from './currentPartnerPriceGuide.mjs';
export {INTERNET4ALL_RETAIL_PLANS} from './internet4allRetailPlans.mjs';
export {PARTNER_PROGRAMS,examplePriceSummary} from './partnerCatalog.mjs';
export function shoppingPrice(option,state='',{includeResearch=false}={}){
 if(!option)return null;
 if(option.offer?.sellable===true){
  const plans=(option.offer.plans||[]).filter(p=>!p.isDemo&&!p.isHistoricalExample&&!p.marketSpecificPromotion&&Number.isFinite(p.priceMonthly)&&p.priceMonthly>0);
  if(plans.length){const plan=plans.reduce((a,b)=>a.priceMonthly<=b.priceMonthly?a:b);return {amount:plan.priceMonthly,label:'Plans from',planName:plan.name,historical:false,sourceKind:'address_qualified_offer',terms:'Offer terms confirmed in checkout'};}
 }
 if(option.partnerProgram?.id){const price=getPartnerStartingPrice(option.partnerProgram.id,state,option.commercialTechnology);if(price)return price;}
 if(!includeResearch)return null;
 const reference=getInformationalPrice(option,state);
 return reference?{...reference,historical:false,sourceKind:'informational_reference',informationalOnly:true,label:'Research example',terms:reference.marketScope+' · checked '+(reference.checkedOn||'November 2026')+' · confirm current rate by address.'}:null;
}
export function isCheckoutPrice(price){return Boolean(price&&!price.informationalOnly&&!price.historical);}

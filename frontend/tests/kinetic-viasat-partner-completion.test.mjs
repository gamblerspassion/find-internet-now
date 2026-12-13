import test from 'node:test';
import assert from 'node:assert/strict';
import {getProviderPlanExamples,providerPageRequestOffer,providerPriceHeadline,checkoutRequestPlans,planMatchesRequestState} from '../src/content/providerPlans.mjs';
import {getProgramForBrand,getProgramForCandidate,getPublicCheckoutHref,PARTNER_PROGRAMS} from '../src/data/commercial/partnerCatalog.mjs';
import {getPublishedPartnerGuide,getPartnerStartingPrice} from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import {requiresI4aIdentity} from '../src/content/i4aSignupContract.mjs';
const current=plans=>plans.filter(p=>!p.isHistoricalExample&&!p.isDemo);
test('Kinetic national fiber and copper prices remain selectable; local fiber scope is strict',()=>{
 const all=current(getProviderPlanExamples('kinetic'));
 assert.equal(all.length,6);assert.equal(providerPriceHeadline(all).from,24.99);
 assert.deepEqual(all.filter(p=>p.technology!=='dsl').map(p=>p.priceMonthly),[24.99,39.99,59.99,79.99,89.99]);
 assert.equal(all.find(p=>p.technology==='dsl').priceMonthly,44.99);
 assert.equal(current(getProviderPlanExamples('kinetic','OH')).length,5);
 assert.equal(current(getProviderPlanExamples('kinetic','CA')).length,0);
 assert.equal(getPublishedPartnerGuide('kinetic'),null);assert.equal(getPartnerStartingPrice('kinetic','CA'),null);
 assert.ok(all.filter(p=>p.technology!=='dsl').every(p=>planMatchesRequestState(p,'OH')&&!planMatchesRequestState(p,'CA')));
 assert.equal(checkoutRequestPlans(all,[]).length,6);assert.equal(providerPageRequestOffer('kinetic','Kinetic',all).programId,'kinetic');assert.ok(requiresI4aIdentity('kinetic'));
});
test('Viasat uses the three current provider rates, with request-only checkout and no invented speeds',()=>{
 const plans=current(getProviderPlanExamples('viasat'));
 assert.deepEqual(plans.map(p=>[p.shortName,p.priceMonthly]),[['Essentials',39.99],['Unleashed',69.99],['Unleashed Max',109.99]]);
 assert.ok(plans.every(p=>p.technology==='satellite'&&p.downloadMbps===null&&p.priceNote.includes('$15/mo')));
 assert.equal(providerPriceHeadline(plans).from,39.99);assert.equal(checkoutRequestPlans(plans,[]).length,3);
 const offer=providerPageRequestOffer('viasat','Viasat',plans);assert.equal(offer.programId,'viasat');assert.equal(offer.sellable,false);assert.equal(offer.orderHref,null);assert.equal(requiresI4aIdentity('viasat'),false);
 const program=getProgramForBrand('viasat',['satellite']);assert.equal(program.id,'viasat');assert.equal(getPublicCheckoutHref(program,{}),null);
 assert.equal(getProgramForCandidate({provider:'Viasat',provider_id:'viasat'},[{providerId:'viasat',technology:'cable'}],'viasat'),null);
 assert.equal(getProgramForCandidate({provider:'Viasat',provider_id:'viasat'},[{providerId:'viasat',technology:'satellite'}],'viasat').id,'viasat');
 assert.ok(!PARTNER_PROGRAMS.some(p=>['altafiber','hughesnet'].includes(p.brandId)));
});

import {expandViasatFootprint} from '../src/data/commercial/allSpeedMarketPolicy.mjs';
import {readLocalShoppingIndex} from '../src/content/localShoppingIndex.mjs';
import {selectCityPartnerPrograms} from '../src/content/cityPartnerPrograms.mjs';
import {featuredDirectoryProviders} from '../src/content/providerDirectoryMerchandising.mjs';
test('Viasat becomes an address-request partner from positive satellite evidence only',()=>{
 const optimum={provider:'Optimum',provider_id:'optimum',technology:'cable',address_qualified:false,status:'area_candidate'};
 const net={providerId:'viasat',technology:'satellite',reportedCoveragePct:99};
 const result=expandViasatFootprint([optimum],[net]);
 assert.deepEqual(result.map(x=>x.provider),['Viasat','Optimum']);
 assert.equal(result[0].address_qualified,false);assert.equal(result[0].order_href,null);
 assert.deepEqual(expandViasatFootprint(result,[net]),result);
 for(const n of [{...net,reportedCoveragePct:0},{...net,technology:'cable'},{...net,providerId:'hughesnet'}])assert.deepEqual(expandViasatFootprint([optimum],[n]),[optimum]);
 const review={...result[0],status:'territory_review_required'};assert.deepEqual(expandViasatFootprint([review],[net]),[review]);
 const compact=readLocalShoppingIndex({schema:'fin.local-shopping.v1',state:'TX',zips:{'75001':{n:[['viasat','viasat','Viasat','satellite',100,99],['optimum','optimum','Optimum','cable',1000,90]],p:[['Optimum','cable',8,'area_candidate',null]]}}},['75001'],'TX');
 assert.deepEqual(selectCityPartnerPrograms(compact.partnerCityEvidence,['75001'],'TX',compact.localNetworkRows).map(x=>x.id),['viasat','optimum']);
 assert.deepEqual(featuredDirectoryProviders([{profileId:'optimum',name:'Optimum'},{profileId:'viasat',name:'Viasat'}]).map(x=>x.profileId),['viasat','optimum']);
});

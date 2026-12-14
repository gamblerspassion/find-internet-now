import test from 'node:test';
import assert from 'node:assert/strict';
import {planAfterMarketEdit,scopedRequestOffers} from '../src/content/requestOfferScope.mjs';
import {commercialPlans} from '../src/content/commercialPlanSelection.mjs';
import {selectGuidePlans} from '../src/content/commercialGuideTools.mjs';
import {COMMERCIAL_LANDINGS} from '../src/content/commercialLandingPages.mjs';
import {getProviderPlanExamples} from '../src/content/providerPlans.mjs';
import {requestVerificationRequirement} from '../src/content/requestVerificationRequirements.mjs';
test('unchanged location preserves selected plan, even after changing provider; changed ZIP or state clears local plan',()=>{
 const offer={providerId:'att',sellable:true,plans:[{planId:'local'}],orderHref:'https://example.invalid'};
 const initial={initialZip:'45240',initialState:'OH',planId:'local',offer};
 assert.equal(planAfterMarketEdit({...initial,state:'oh',zip:'45240'}),'local');
 assert.equal(planAfterMarketEdit({...initial,state:'OH',zip:'45241'}),'');
 assert.equal(planAfterMarketEdit({...initial,state:'IN',zip:'45240'}),'');
 assert.equal(planAfterMarketEdit({...initial,previousZip:'46201',previousState:'IN',state:'IN',zip:'46201',planId:'another-provider'}),'another-provider');
 assert.deepEqual(scopedRequestOffers({...initial,zip:'45241',state:'OH'}),[]);
});
test('commercial filters can find actual faster tiers hidden by the default cheapest shortlist',()=>{
 const shortlist=commercialPlans('fiber');assert.equal(selectGuidePlans(shortlist,{minSpeed:1000,budget:100}).length,0);
 const all=commercialPlans('fiber',{allTiers:true});const matches=selectGuidePlans(all,{minSpeed:1000,budget:100,onePerProgram:true});
 assert.deepEqual(new Set(matches.map(p=>p.programId)),new Set(['t-mobile-fiber','frontier','att-fiber','verizon-fios','kinetic']));
 assert.ok(matches.every(p=>p.downloadMbps>=1000&&p.priceMonthly<=100));
});
test('all 12 commercial modes preserve initial shortlist and match the full eligible catalog for each filter combination',()=>{
 for(const {mode} of Object.values(COMMERCIAL_LANDINGS)){
 const all=commercialPlans(mode,{allTiers:true});assert.deepEqual(selectGuidePlans(all,{onePerProgram:true}),commercialPlans(mode));
 for(const budget of [0,40,50,75,100,150])for(const minSpeed of [0,100,300,500,1000,2000])for(const sort of ['recommended','price','speed']){
 const matching=all.filter(p=>(!budget||p.priceMonthly<=budget)&&(!minSpeed||p.downloadMbps>=minSpeed));
 const result=selectGuidePlans(all,{budget,minSpeed,sort,onePerProgram:true});assert.deepEqual(new Set(result.map(p=>p.programId)),new Set(matching.map(p=>p.programId)),`${mode}/${budget}/${minSpeed}/${sort}`);
 for(const p of result){assert.ok(matching.includes(p));const alternatives=matching.filter(x=>x.programId===p.programId);if(sort==='price')assert.equal(p.priceMonthly,Math.min(...alternatives.map(x=>x.priceMonthly)));if(sort==='speed')assert.equal(p.downloadMbps||0,Math.max(...alternatives.map(x=>x.downloadMbps||0)));}
 }
 }
});
test('actual historical plan identifiers retain correct provider-specific verification guidance',()=>{
 for(const [brand,expected] of [['att','full-ssn'],['verizon','full-ssn'],['spectrum','full-ssn'],['optimum','full-ssn'],['tmobile','ssn-last4'],['metronet','pin6'],['kinetic','pin4']])for(const p of getProviderPlanExamples(brand))assert.equal(requestVerificationRequirement(p.programId,brand),expected,`${brand}/${p.planId}`);
 assert.equal(requestVerificationRequirement('tmobile','tmobile'),null);assert.equal(requestVerificationRequirement('tmobile-5g','metronet'),null);
});

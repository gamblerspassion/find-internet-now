import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {getProviderPlanExamples,mergeRequestPlans,providerPageRequestOffer} from '../src/content/providerPlans.mjs';
import {INTERNET4ALL_RETAIL_PLANS} from '../src/data/commercial/internet4allRetailPlans.mjs';

const source = f=>fs.readFileSync(path.resolve(import.meta.dirname,'..',f),'utf8');
const brandIds=Object.keys(JSON.parse(source('public/data/providers/consumer-brands.json')).brands);

test('every public provider profile has real existing price plans',()=>{
 assert.equal(brandIds.length,14);
 for(const id of brandIds){
  const plans=getProviderPlanExamples(id);
  assert.ok(plans.length,`Missing plan prices for ${id}`);
  assert.ok(plans.every(p=>p.priceMonthly>0&&p.shortName&&p.planId));
  assert.equal(new Set(plans.map(p=>p.planId)).size,plans.length);
  const request=providerPageRequestOffer(id,id);
  assert.equal(request.plans.length,plans.length);
 }
});

test('fallback plan uses Internet4All source price, not invented compensation amounts',()=>{
 const starlink=INTERNET4ALL_RETAIL_PLANS.providers.starlink.plans[0];
 const actual=getProviderPlanExamples('starlink').find(p=>p.shortName===starlink.name);
 assert.ok(actual);
 assert.equal(actual.priceMonthly,starlink.price_monthly);
 for(const id of brandIds)assert.ok(getProviderPlanExamples(id).every(p=>!('commission' in p)&&!('payout' in p)));
});

test('ZIP-specific tiers win, and original catalog supplements missing plan choices',()=>{
 const fallback=getProviderPlanExamples('frontier');
 const favorite=fallback[0];
 const result=mergeRequestPlans([{planId:'local-'+favorite.planId,name:favorite.shortName,downloadMbps:favorite.downloadMbps,priceMonthly:favorite.priceMonthly}],fallback);
 assert.equal(result[0].planId,'local-'+favorite.planId);
 assert.equal(result.some(p=>p.planId===favorite.planId),false);
 assert.ok(result.length>1);
 const tmPlans=mergeRequestPlans([],getProviderPlanExamples('tmobile'));
 assert.equal(tmPlans.length,6);
 assert.equal(tmPlans.filter(p=>p.programId==='t-mobile-home-internet').length,3);
 assert.equal(tmPlans.filter(p=>p.programId==='tmobile-5g').length,3);
 assert.equal(mergeRequestPlans([{planId:'fake-demo',name:'Demo',isDemo:true}],[]).length,0);
});

test('ZIP options can bridge to original brand plans and request intake even without a market match',()=>{
 const zipPage=source('src/pages/Zip/ZipPage.jsx');
 const zipHero=source('src/pages/Zip/ZipHero.jsx');
 const form=source('src/components/checkout/OnlineRequestDialog.jsx');
 assert.match(zipPage,/const brandOffer = brandId \? providerPageRequestOffer\(brandId, providerName, programPlans\)/);
 assert.match(zipPage,/chosenOffer\?\.providerId/);
 assert.match(zipPage,/zip-not-found-request/);
 assert.match(zipHero,/zip-request-without-networks/);
 assert.doesNotMatch(zipHero,/No networks in this data release/);
 assert.match(form,/checkoutRequestPlans/);
 assert.match(form,/getProviderPlanExamples\(selectedProviderId, form.state, selectedTechnology\)/);
 assert.match(form,/source:"FindInternetNow"/);
 assert.match(form,/orderRequestEndpoint/);
});

test('provider, local, and comparison shopping panels present prices without internal research disclaimers',()=>{
 const provider=source('src/components/providers/ProviderShoppingSections.jsx');
 const local=source('src/components/providers/LocalOfferCards.jsx');
 const compare=source('src/pages/Compare/ComparePage.jsx');
 const form=source('src/components/checkout/OnlineRequestDialog.jsx');
 assert.match(provider,/Request This Plan/);
 assert.match(local,/local-offers-helpful-fallback/);
 assert.doesNotMatch(local,/Historical plan examples are shown/);
 assert.doesNotMatch(compare,/archived examples/);
 assert.doesNotMatch(form,/No ZIP-scoped catalog plan is confirmed/);
 assert.doesNotMatch(form,/Internet4All order intake/);
});

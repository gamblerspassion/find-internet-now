import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getProviderPlanExamples, providerPageRequestOffer } from '../src/content/providerPlans.mjs';
const root=path.resolve(import.meta.dirname,'..');
const code=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const read=rel=>JSON.parse(code(rel));

test('local offer cards use the recovered price examples and preselect an existing order request',()=>{
 const shopping=code('src/components/providers/LocalOfferCards.jsx');
 assert.match(shopping,/scopedPublishedPlans\(getProviderPlanExamples\(b\.id,state,b\.technology\)/);
 assert.match(shopping,/onChoose\(b, plan\.planId\)/);
 assert.match(shopping,/onChoose\(b, ''\)/);
 assert.match(shopping,/customerPlanTerms\(plan.terms\)/);
 assert.match(shopping,/confirm pricing and installation for your address/);
 assert.match(shopping,/Local details/);
 const plans=getProviderPlanExamples('frontier');
 assert.ok(plans.length>0);
 const chosen=providerPageRequestOffer('frontier','Frontier',plans);
 assert.ok(chosen.plans.some(x=>x.planId===plans[0].planId));
 assert.equal(chosen.sellable,false);
});

test('city and state pages connect local brand identities to shared plan and FAQ sections',()=>{
 const source=code('src/pages/Area/AreaPages.jsx');
 assert.match(source,/LocalOfferCards place=\{place\} brands=\{shopperBrands\}/);
 assert.match(source,/kind === 'city' \? localBrands\.map/);
 assert.match(source,/stateBrands\.map/);
 assert.match(source,/OnlineRequestDialog open=\{request\.open\}/);
 assert.match(source,/initialPlanId=\{request\.planId\}/);
 assert.match(source,/ld\.faq\(localFaq\)/);
});

test('provider-state and provider-city pages keep the selected plan through the same existing sheet intake',()=>{
 for(const rel of ['src/pages/ProviderCity/ProviderCityPage.jsx','src/pages/ProviderState/ProviderStatePage.jsx']){
  const source=code(rel);
  assert.match(source,/<RegionalProviderPlans/);
  assert.match(source,/plans=\{displayPlans\}/);
  assert.match(source,/LocalShoppingFaq/);
  assert.match(source,/OnlineRequestDialog/);
  assert.match(source,/initialPlanId=/);
  assert.match(source,/providerPageRequestOffer/);
  assert.match(source,/ld\.faq\(faqs\)/);
 }
 const form=code('src/components/checkout/OnlineRequestDialog.jsx');
 assert.match(form,/source:"FindInternetNow"/);
 assert.match(form,/siteConfig\.orderRequestEndpoint\|\|"\/api\/order-request"/);
});

test('the national market identity files cover all local page families without adding bogus provider pairs',()=>{
 const seo=read('reports/SEO_PUBLICATION_AUDIT.json');
 assert.equal(seo.totals.selectedCities,2481);
 assert.equal(seo.totals.selectedProviderCities,6849);
 assert.equal(seo.totals.selectedProviderStates,256);
 assert.ok(read('public/data/provider-states/manifest.json').paths.length>=238);
 assert.ok(read('public/data/provider-cities/seo-eligibility.json').providerCityPaths.length>=6849);
});

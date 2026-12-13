import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { PROVIDER_SHOPPING_CONTENT, providerShoppingContent } from '../src/content/providerShoppingContent.mjs';
import { getProviderPlanExamples, providerPageRequestOffer, providerPriceHeadline } from '../src/content/providerPlans.mjs';
import { PARTNER_PROGRAMS } from '../src/data/commercial/partnerCatalog.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const source=(file)=>fs.readFileSync(resolve(here,'../',file),'utf8');
const consumerBrands=JSON.parse(source('public/data/providers/consumer-brands.json')).brands;

test('every one of the 14 retail-brand profiles has individual editorial content',()=>{
  assert.equal(Object.keys(consumerBrands).length,14);
  assert.deepEqual(Object.keys(PROVIDER_SHOPPING_CONTENT).sort(),Object.keys(consumerBrands).sort());
  for(const [brand,details] of Object.entries(PROVIDER_SHOPPING_CONTENT)){
    assert.ok(details.lead.length>=100, `${brand} should have an informative introduction`);
    assert.ok(details.angle.length>20);
    assert.equal(details.advice.length,3);
    assert.ok(details.faq.length>=3);
    assert.equal(new Set(details.advice.map(row=>row[0])).size,details.advice.length);
    assert.equal(new Set(details.faq.map(row=>row[0])).size,details.faq.length);
    assert.deepEqual(providerShoppingContent(brand),details);
  }
  assert.equal(new Set(Object.values(PROVIDER_SHOPPING_CONTENT).map(x=>x.lead)).size,14);
});

test('all 14 consumer profiles have real researched plan prices, preserving marketing prices first',()=>{
  const expectedMinimum = {att:5,spectrum:4,xfinity:9,verizon:3,frontier:6,brightspeed:4,optimum:5,kinetic:10,metronet:4,tmobile:3,starlink:3,hughesnet:3,viasat:2,altafiber:4};
  assert.deepEqual(Object.keys(expectedMinimum).sort(),Object.keys(consumerBrands).sort());
  for (const [brand,minCount] of Object.entries(expectedMinimum)) {
    const plans=getProviderPlanExamples(brand);
    assert.ok(plans.length>=minCount, `${brand} should have ${minCount}+ plan prices, found ${plans.length}`);
    assert.equal(new Set(plans.map(p=>p.planId)).size,plans.length,`${brand} unique plan IDs`);
    assert.ok(plans.every(p=>!p.isDemo && p.checkedOn && p.programName && p.priceMonthly>0));
    assert.ok(plans.filter(p=>!p.isHistoricalExample).every(p=>p.sourceType==='PROVIDER_PUBLISHED_OFFER'));
    assert.ok(plans.every((p,i)=>i===0|| Number(plans[i-1].isHistoricalExample)<=Number(p.isHistoricalExample)));
    const offer=providerPageRequestOffer(brand,consumerBrands[brand].name);
    assert.equal(offer.providerId,brand);
    assert.equal(offer.sellable,false);
    assert.equal(offer.orderHref,null);
    assert.equal(offer.plans.length,plans.length);
    assert.equal(providerPriceHeadline(plans).from,Math.min(...plans.filter(p=>!p.marketSpecificPromotion).map(p=>p.priceMonthly)));
  }
  // Maintain partner-program prices where both sources mention a given speed tier.
  assert.equal(getProviderPlanExamples('att').find(p=>p.downloadMbps===300).priceMonthly,35); // New official AT&T published offer supersedes October retail snapshot.
  assert.equal(getProviderPlanExamples('brightspeed').find(p=>p.downloadMbps===1000).priceMonthly,79.99);
  assert.ok(getProviderPlanExamples('verizon').some(p=>p.isHistoricalExample)); // Preserve older Verizon 5G plan research behind new public offers.
  assert.equal(getProviderPlanExamples('starlink').find(p=>p.priceMonthly===39).terms.includes('select areas'),true);
  assert.equal(getProviderPlanExamples('starlink').find(p=>!p.isHistoricalExample).priceMonthly,55);
  assert.equal(getProviderPlanExamples('metronet').some(p=>p.shortName==='T-Mobile Fiber 500'),true);
});

test('fallback plans match the original public Internet4All catalog without internal payout data',async()=>{
  const { INTERNET4ALL_RETAIL_PLANS }=await import('../src/data/commercial/internet4allRetailPlans.mjs');
  const original=JSON.parse(source('public/data/offers/internet4all-catalog.json'));
  assert.deepEqual(INTERNET4ALL_RETAIL_PLANS,original);
  assert.equal(Object.keys(original.providers).length,29);
  assert.equal(Object.values(original.providers).reduce((n,p)=>n+p.plans.length,0),120);
  for(const [brand,id] of [['starlink','starlink'],['hughesnet','hughesnet'],['viasat','viasat'],['altafiber','altafiber'],['tmobile','tmobile-5g']]){
    const examples=getProviderPlanExamples(brand);
    for (const plan of examples.filter(p=>p.isHistoricalExample)) {
      const originalPlan=original.providers[id].plans.find(p=>plan.shortName===p.name);
      assert.ok(originalPlan,`${brand} ${plan.name} source missing`);
      assert.equal(plan.priceMonthly,originalPlan.price_monthly);
      assert.equal(plan.terms,originalPlan.promo_terms || '');
    }
  }
  assert.ok(PARTNER_PROGRAMS.some(p=>p.id==='verizon-5g-home'&&p.featuredInSearch===false));
});

test('provider page has visible price cards, FAQs, consumer comparisons and order handoff',()=>{
  const page=source('src/pages/Provider/ProviderPages.jsx');
  const sections=source('src/components/providers/ProviderShoppingSections.jsx');
  const loader=source('src/data/routeLoaders.js');
  const form=source('src/components/checkout/OnlineRequestDialog.jsx');
  for(const tag of ['ProviderPlanCards','ProviderBuyingGuide','ProviderComparisons','ProviderFaq','OnlineRequestDialog']){
    assert.ok(page.includes(`<${tag}`),`Missing ${tag}`);
  }
  assert.match(page,/ld\.faq\(/);
  assert.match(page,/consumerComparisons/);
  assert.match(loader,/consumerComparisons = brandProfiles\.filter/);
  assert.match(sections,/provider-plan-request-\$\{p\.planId\}/);
  assert.match(sections,/Request This Plan/);
  assert.match(sections,/provider-no-price-catalog/);
  assert.match(form,/initialPlanId/);
  assert.match(form,/planId:planOnLocationEdit\(f,f\.state,e\.target\.value/);
  assert.match(form,/source:"FindInternetNow"/);
  assert.match(form,/siteConfig\.orderRequestEndpoint/);
});

// National cards must use current, selectable tiers; historical rows alone are insufficient.
test('all authorized partner national pages return visible current plans and starting price',()=>{
 for (const p of PARTNER_PROGRAMS) {
  const plans=getProviderPlanExamples(p.brandId).filter(x=>x.programId===p.id&&!x.isHistoricalExample&&!x.isDemo);
  assert.ok(plans.length,p.id+' has no visible current plans');
  assert.ok(providerPriceHeadline(plans),p.id+' has no current price');
 }
});

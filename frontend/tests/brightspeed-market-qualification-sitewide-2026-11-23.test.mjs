import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CURRENT_PARTNER_PRICE_GUIDE, getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProviderPlanExamples, providerPriceHeadline } from '../src/content/providerPlans.mjs';
import { comparisonPlanHighlights, comparisonEligibility } from '../src/content/comparisonSeo.mjs';
import { providerPriceSummary } from '../src/components/providers/providerPriceSummary.mjs';

const source = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('select-market Brightspeed 200 remains a priced optional plan but never supplies an unqualified starting-price headline', () => {
  const guide = CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.plans.length, 6);
  assert.deepEqual(guide.plans.map(p=>p.monthlyUsd), [29.99,59.99,79.99,89.99,89.99,119.99]);
  assert.equal(guide.plans.find(p=>p.downloadMbps===200).marketSpecificPromotion,true);
  assert.match(guide.plans.find(p=>p.downloadMbps===200).marketScope,/select qualifying markets/i);
  assert.equal(getPartnerStartingPrice('brightspeed','OH').amount,59.99);
  assert.equal(getPartnerStartingPrice('frontier','OH').amount,29.99);
  for(const state of ['AL','OH','TX','VA']) {
    const plans = getProviderPlanExamples('brightspeed',state).filter(p=>p.programId==='brightspeed'&&!p.isHistoricalExample);
    assert.equal(plans.length,6);
    assert.deepEqual(plans.map(p=>p.downloadMbps),[500,1000,2000,8000,200,5000]);
    assert.equal(plans[0].priceMonthly,59.99);
    assert.deepEqual(plans.filter(p=>p.marketSpecificPromotion).map(p=>p.downloadMbps),[200,5000]);
    assert.equal(providerPriceHeadline(plans).from,59.99);
    assert.equal(comparisonPlanHighlights(plans)[0].priceMonthly,59.99);
    assert.equal(providerPriceSummary({partnerProgram:{id:'brightspeed'},offer:{sellable:false}},state).amount,59.99);
  }
});

test('actual authorized address-level offer takes precedence over generic partner catalog',()=>{
  const result=providerPriceSummary({partnerProgram:{id:'brightspeed'},offer:{sellable:true,
    plans:[{planId:'real-verified-200',name:'Qualified Fiber 200',priceMonthly:29.99,isDemo:false,isHistoricalExample:false}]}},'OH');
  assert.equal(result.amount,29.99);
  assert.equal(result.sourceKind,'address_qualified_offer');
});

test('Brightspeed market promos stay clearly separate from the partner approved 1G and 2G catalog',()=>{
  const guide=CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.plans.find(p=>p.downloadMbps===1000).monthlyUsd,79.99);
  assert.equal(guide.plans.find(p=>p.downloadMbps===2000).monthlyUsd,89.99);
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===1000).monthlyUsd,49.99);
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===2000).monthlyUsd,59.99);
  assert.ok(!getProviderPlanExamples('brightspeed','OH').some(p=>p.priceMonthly===19.99&&!p.isHistoricalExample));
});

test('city featured cards, provider-city/state summaries and comparison prices apply the same market-qualification rule',()=>{
  const city=source('components/providers/CityPartnerOffers.jsx');
  assert.match(city,/!p\.marketSpecificPromotion/);
  assert.doesNotMatch(city,/\.sort\(\(a,b\) => a\.priceMonthly - b\.priceMonthly\)/);
  for(const page of ['pages/ProviderCity/ProviderCityPage.jsx','pages/ProviderState/ProviderStatePage.jsx']){
    const s=source(page);
    assert.match(s,/<RegionalProviderMetrics plans=\{displayPlans\}/);
    assert.match(s,/scopedPublishedPlans\(/);
    assert.doesNotMatch(s,/Math\.min\(\.\.\.\w+\.map\(p=>p\.priceMonthly\)\)/);
  }
  const presentation=source('content/providerCommercePresentation.mjs');
  assert.match(presentation,/isDisplayPlan\(p\)&&!p.marketSpecificPromotion/);
  const compar=source('content/comparisonSeo.mjs');
  assert.match(compar,/!p\.marketSpecificPromotion/);
  const sampleA=getProviderPlanExamples('brightspeed','OH');
  const sampleB=getProviderPlanExamples('frontier','OH');
  const result=comparisonEligibility('frontier','brightspeed',500,sampleB,sampleA);
  assert.equal(result.eligible,true);
  assert.equal(result.evidence.priceB,59.99);
});

test('select-market promo price is labeled explicitly in the plan selector, not silently preselected on the city hero',()=>{
  const dialog=source('components/checkout/OnlineRequestDialog.jsx');
  assert.match(dialog,/select-market offer \$\{customerPlanPrice\(p\.priceMonthly\)\}/);
  assert.match(dialog,/Select-market promotion \(address verification required\)/);
  assert.match(source('components/providers/ProviderShoppingSections.jsx'),/Select-market offer/);
});

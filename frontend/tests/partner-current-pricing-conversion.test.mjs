import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTNER_PROGRAMS } from '../src/data/commercial/partnerCatalog.mjs';
import { getPartnerStartingPrice, getPublishedPartnerGuide, CURRENT_PARTNER_PRICE_GUIDE } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { providerPriceSummary } from '../src/components/providers/providerPriceSummary.mjs';
import { getProviderPlanExamples, providerPageRequestOffer } from '../src/content/providerPlans.mjs';
const source = name => readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

test('every partner program has an explicit independently sourced pricing guide, with no fabricated quote status',()=>{
 assert.equal(PARTNER_PROGRAMS.length,13);
 for(const program of PARTNER_PROGRAMS){
  const guide=CURRENT_PARTNER_PRICE_GUIDE[program.id];
  assert.ok(guide,program.id);
  assert.match(guide.sourceUrl,/^https:\/\//);
  assert.match(guide.verifiedOn,/^2026-11-23$/);
  assert.ok(guide.terms.length>15);
  assert.ok(guide.plans.length>=1,program.id);
  assert.ok(guide.plans.every(p=>p.monthlyUsd>0),program.id);
 }
});
test('published plans visibly price the partner card even though a partner candidate is not carrier-checkout sellable',()=>{
 assert.equal(providerPriceSummary({partnerProgram:{id:'att-fiber'},offer:{sellable:false}},'CA').amount,35);
 assert.equal(providerPriceSummary({partnerProgram:{id:'verizon-fios'},offer:{sellable:false}},'NY').amount,30);
 assert.equal(providerPriceSummary({partnerProgram:{id:'starlink'},offer:{sellable:false}},'GA').amount,55);
 const old={partnerProgram:{priceExamples:[{monthlyUsd:1,checkedOn:'2026-10-24'}]},offer:{sellable:false,plans:[{priceMonthly:1}]}};
 assert.equal(providerPriceSummary(old),null);
});
test('regional published prices do not pretend to apply to all states',()=>{
 assert.equal(getPartnerStartingPrice('kinetic','OH').amount,24.99);
 assert.equal(getPartnerStartingPrice('kinetic','CA'),null);
 assert.equal(getPartnerStartingPrice('att-internet-air','CT').amount,55);
 assert.equal(getPartnerStartingPrice('att-internet-air','CA').amount,55);
});
test('newer provider-published plan wins its tier in the existing order flow; other Internet4All tiers survive',()=>{
 const att=getProviderPlanExamples('att','CA');
 const fresh=att.find(p=>p.programId==='att-fiber' && p.downloadMbps===300 && !p.isHistoricalExample);
 assert.ok(fresh);assert.equal(fresh.priceMonthly,35);
 assert.ok(att.some(p=>p.programId==='att-fiber' && p.downloadMbps===500));
 const scoped=att.filter(p=>p.programId==='att-fiber');
 const offer=providerPageRequestOffer('att','AT&T Fiber',scoped);
 assert.equal(offer.programId,'att-fiber');
 assert.ok(offer.plans.every(p=>p.programId==='att-fiber'));
 assert.ok(getProviderPlanExamples('frontier','CT').length>=5);
 assert.ok(getProviderPlanExamples('optimum','CT').length>=5);
});
test('order dialog preserves provider plan family and does not market archived prices as live',()=>{
 const form=source('components/checkout/OnlineRequestDialog.jsx');
 const cards=source('components/providers/ProviderCard.jsx');
 assert.match(form,/p\.programId === activeOffer\.programId/);
 assert.match(form,/p\.isHistoricalExample \?/);
 assert.match(form,/p\.isHistoricalExample \? " — check price"/);
 assert.doesNotMatch(form,/reference price/i);
 assert.match(form,/!selected\.isHistoricalExample && customerPlanPrice/);
 assert.match(form,/Check your address for available plans and offers/i);
 assert.match(cards,/visible-price/);
 assert.doesNotMatch(cards,/Past advertised from/);
});

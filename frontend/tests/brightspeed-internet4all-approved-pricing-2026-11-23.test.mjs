import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENT_PARTNER_PRICE_GUIDE, getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProviderPlanExamples } from '../src/content/providerPlans.mjs';

test('Brightspeed preserves R13 approved tiers and documented December 7 higher-speed additions', () => {
  const guide = CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.approvalArchive, 'SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip');
  assert.deepEqual(guide.plans.map(p=>[p.downloadMbps,p.monthlyUsd]),
    [[200,29.99],[500,59.99],[1000,79.99],[2000,89.99],[5000,89.99],[8000,119.99]]);
  const current=getProviderPlanExamples('brightspeed','OH').filter(p=>p.programId==='brightspeed'&&!p.isHistoricalExample);
  assert.deepEqual(current.map(p=>[p.downloadMbps,p.priceMonthly]),
    [[500,59.99],[1000,79.99],[2000,89.99],[8000,119.99],[200,29.99],[5000,89.99]]);
  assert.equal(getPartnerStartingPrice('brightspeed','OH').amount,59.99);
  assert.ok(current.every(p=>p.downloadMbps>0));
  for(const speed of [5000,8000]){const p=guide.plans.find(p=>p.downloadMbps===speed);assert.equal(p.verifiedOn,'2026-12-07');assert.match(p.sourceUrl,/^https:\/\/www\.brightspeed\.com\//);}
  assert.equal(current.find(p=>p.downloadMbps===5000).marketSpecificPromotion,true);
});

test('market-specific Brightspeed promotional alternatives never silently replace standard partner prices',()=>{
  const guide = CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===1000).monthlyUsd,49.99);
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===2000).monthlyUsd,59.99);
  assert.equal(guide.plans.find(p=>p.downloadMbps===1000).monthlyUsd,79.99);
  assert.equal(guide.plans.find(p=>p.downloadMbps===2000).monthlyUsd,89.99);
  assert.ok(!guide.plans.some(p=>p.downloadMbps===null));
});

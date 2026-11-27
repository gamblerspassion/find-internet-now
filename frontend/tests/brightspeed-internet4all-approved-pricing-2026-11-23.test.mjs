import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENT_PARTNER_PRICE_GUIDE, getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProviderPlanExamples } from '../src/content/providerPlans.mjs';

test('Brightspeed has individual plan tiers from recovered Internet4All R13 approved catalog', () => {
  const guide = CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.approvalArchive, 'SIGNAL_R13_APPROVED_PRICING_MARKET_ENGINE_2026-10-30.zip');
  assert.deepEqual(guide.plans.map(p=>[p.downloadMbps,p.monthlyUsd]),
    [[200,29.99],[500,59.99],[1000,79.99],[2000,89.99]]);
  const current=getProviderPlanExamples('brightspeed','OH').filter(p=>p.programId==='brightspeed'&&!p.isHistoricalExample);
  assert.deepEqual(current.map(p=>[p.downloadMbps,p.priceMonthly]),
    [[500,59.99],[1000,79.99],[2000,89.99],[200,29.99]]);
  assert.equal(getPartnerStartingPrice('brightspeed','OH').amount,59.99);
  assert.ok(current.every(p=>p.downloadMbps>0));
});

test('market-specific Brightspeed promotional alternatives never silently replace standard partner prices',()=>{
  const guide = CURRENT_PARTNER_PRICE_GUIDE.brightspeed;
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===1000).monthlyUsd,49.99);
  assert.equal(guide.marketPromotionReferences.find(p=>p.downloadMbps===2000).monthlyUsd,59.99);
  assert.equal(guide.plans.find(p=>p.downloadMbps===1000).monthlyUsd,79.99);
  assert.equal(guide.plans.find(p=>p.downloadMbps===2000).monthlyUsd,89.99);
  assert.ok(!guide.plans.some(p=>p.downloadMbps===null));
});

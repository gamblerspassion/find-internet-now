import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTNER_CATALOG } from '../src/data/commercial/partnerCatalog.mjs';
import { CURRENT_PARTNER_PRICE_GUIDE, getPartnerStartingPrice, getPublishedPartnerGuide, getPartnerPublishedSpeedMbps } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProviderPlanExamples } from '../src/content/providerPlans.mjs';

const states = 'AL AR FL GA IA KY MN MO MS NC NE NM NY OH OK PA SC TX'.split(' ');

test('all 14 commercial partner programs have provider-sourced current advertised pricing', () => {
  assert.equal(PARTNER_CATALOG.programs.length, 14);
  assert.equal(Object.keys(CURRENT_PARTNER_PRICE_GUIDE).length, 14);
  for (const program of PARTNER_CATALOG.programs) {
    const guide = CURRENT_PARTNER_PRICE_GUIDE[program.id];
    assert.ok(guide, `${program.id} has no current price guide`);
    assert.match(guide.sourceUrl, /^https:\/\//);
    assert.equal(guide.verifiedOn, program.id==='viasat'?'2026-12-13':'2026-11-23');
    assert.ok(guide.plans.length >= 1);
    for (const plan of guide.plans) {
      assert.ok(Number.isFinite(plan.monthlyUsd) && plan.monthlyUsd > 0, `${program.id} invalid price`);
      assert.ok(plan.name.trim());
    }
    const state = program.id === 'kinetic' ? 'PA' : 'OH';
    const plans = getProviderPlanExamples(program.brandId, state).filter(p => p.programId === program.id && !p.isHistoricalExample);
    assert.equal(plans.length, guide.plans.length, `${program.id} tiers in shopping view`);
    assert.equal(plans[0].priceMonthly, Math.min(...guide.plans.filter(p => !p.marketSpecificPromotion).map(p => p.monthlyUsd)), `${program.id} starting price`);
    assert.equal(getPartnerStartingPrice(program.id, state).amount, plans[0].priceMonthly);
  }
});

test('Kinetic state rate cards appear throughout its 18 provider-published service states', () => {
  for (const state of states) {
    const guide = getPublishedPartnerGuide('kinetic', state);
    assert.ok(guide, `missing Kinetic state guide ${state}`);
    assert.equal(guide.sourceUrl, `https://www.gokinetic.com/locations/${state.toLowerCase()}`);
    assert.equal(guide.plans.length, 5);
    assert.equal(getPartnerStartingPrice('kinetic', state).amount, 24.99);
    assert.equal(getPartnerPublishedSpeedMbps('kinetic', state), 2000);
  }
  // WV is not represented by Kinetic's 18-state published service rate list.
  assert.equal(getPublishedPartnerGuide('kinetic', 'WV'), null);
});

test('fiber and satellite current tier pricing does not use October legacy snapshots', () => {
  const examples = [
    ['t-mobile-fiber','metronet','OH',[35,55,70,90]],
    ['frontier','frontier','OH',[29.99,44.99,64.99,79.99,104.99,124.99]],
    ['kinetic','kinetic','TX',[24.99,39.99,59.99,79.99,89.99]],
    ['att-fiber','att','OH',[35,50,60,100,93]],
    ['xfinity','xfinity','IN',[45,50,60,85,90]],
    ['starlink','starlink','OH',[55,85,130]],
    ['verizon-5g-home','verizon','OH',[35,45,60]],
  ];
  for(const [id,brand,state,expected] of examples){
    const plans=getProviderPlanExamples(brand,state).filter(x=>x.programId===id&&!x.isHistoricalExample);
    assert.deepEqual(plans.map(x=>x.priceMonthly),expected,`${id} current-tier price list`);
  }
});

test('order form prioritizes verified current partner price tiers over archived price samples', () => {
  const dialog=readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.jsx',import.meta.url),'utf8');
  assert.match(dialog,/\.\.\.partnerPlans\.filter\(p=>!p\.isHistoricalExample\)/);
  assert.match(dialog,/\.\.\.partnerPlans\.filter\(p=>p\.isHistoricalExample\)/);
  assert.ok(dialog.indexOf("...partnerPlans.filter(p=>!p.isHistoricalExample)") < dialog.indexOf("...partnerPlans.filter(p=>p.isHistoricalExample)"));
});

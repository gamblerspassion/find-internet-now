import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRENT_PARTNER_PRICE_GUIDE, getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProviderPlanExamples } from '../src/content/providerPlans.mjs';
const expected={
 'verizon-fios':[[300,30],[500,65],[1000,80],[2000,90],[5000,100]],
 'spectrum':[[100,30],[500,40],[1000,60]],
 'optimum':[[300,35],[500,45],[1000,55]],
 'frontier':[[200,29.99],[500,44.99],[1000,64.99],[2000,79.99],[5000,104.99],[7000,124.99]],
};
for(const [id,tiers] of Object.entries(expected)){
 test(`${id} shows the sourced speed/price lineup in current shopping plans`,()=>{
 const guide=CURRENT_PARTNER_PRICE_GUIDE[id];
 assert.deepEqual(guide.plans.map(p=>[p.downloadMbps,p.monthlyUsd]),tiers);
 assert.equal(getPartnerStartingPrice(id,'OH').amount,Math.min(...tiers.map(p=>p[1])));
 const brand={'verizon-fios':'verizon','spectrum':'spectrum','optimum':'optimum','frontier':'frontier'}[id];
 const ui=getProviderPlanExamples(brand,'OH').filter(p=>p.programId===id&&!p.isHistoricalExample);
 assert.deepEqual(ui.map(p=>[p.downloadMbps,p.priceMonthly]),tiers);
 });
}

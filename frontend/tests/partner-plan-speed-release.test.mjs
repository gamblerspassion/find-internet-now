import test from 'node:test';
import assert from 'node:assert/strict';
import {getProviderPlanExamples} from '../src/content/providerPlans.mjs';
import {getPartnerPublishedSpeedMbps,getPartnerStartingPrice} from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import {readFileSync} from 'node:fs';
test('five added residential speed tiers are selectable, not cheap headline claims',()=>{
 const cases=[
 ['att',5000,100,5000,'att-fiber'],
 ['brightspeed',8000,119.99,8000,'brightspeed'],
 ['spectrum',2000,80,2000,'spectrum'],
 ['optimum',8000,90,8000,'optimum'],
 ['xfinity',2000,90,2000,'xfinity']
 ];
 for(const [brand,mbps,price,max,id] of cases){
  const plans=getProviderPlanExamples(brand,'OH');
  const tier=plans.find(p=>p.programId===id&&p.downloadMbps===mbps&&!p.isHistoricalExample);
  assert.ok(tier,id+' plan missing');
  assert.equal(tier.priceMonthly,price,id);
  assert.equal(getPartnerPublishedSpeedMbps(id,'OH'),max,id);
 }
 assert.equal(getPartnerStartingPrice('att-fiber','OH').amount,35);
 assert.equal(getPartnerStartingPrice('optimum','OH').amount,35);
 assert.equal(getPartnerStartingPrice('xfinity','OH').amount,45);
 const x=getProviderPlanExamples('xfinity','OH').find(p=>p.downloadMbps===2000&&!p.isHistoricalExample);
 assert.equal(x.marketSpecificPromotion,true,'Xfinity 2Gig indicative price never advertised nationally');
 assert.match(x.terms,/Verify/i);
});
test('promotion and checkout copy remain compact; no card redesign',()=>{
 const read=p=>readFileSync(p,'utf8');
 assert.match(read('src/components/providers/CommercialCandidatesPanel.jsx'),/PromotionTerms/);
 assert.match(read('src/components/providers/ProviderCard.jsx'),/PromotionTerms/);
 assert.match(read('src/components/providers/CityPartnerOffers.jsx'),/PromotionTerms/);
 const promo=read('src/components/providers/PromotionTerms.jsx');
 assert.equal((promo.match(/setInterval\(/g)||[]).length,1,'one shared refresh interval');
 assert.match(promo,/useSyncExternalStore/);
});

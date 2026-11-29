import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {getProgramByName,getProgramById} from '../src/data/commercial/partnerCatalog.mjs';
import {candidateRank,mergeZipCommercialCandidates,mergeCityCommercialEvidence} from '../src/data/commercial/allSpeedMarketPolicy.mjs';
import {getProviderPlanExamples,providerPageRequestOffer} from '../src/content/providerPlans.mjs';
import {getPartnerStartingPrice,getPartnerCardHeadline} from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import {selectCityPartnerPrograms} from '../src/content/cityPartnerPrograms.mjs';
const root=new URL('../public/data/commercial/all-speed/',import.meta.url);
const row=(provider,technology,rank)=>({provider,technology,rank,address_qualified:false,status:'area_candidate'});
test('DSL price and checkout plans are independent of fiber plans',()=>{
 for(const [id,price] of [['kinetic',44.99],['brightspeed',65],['frontier',64.99]]){
  const p=getProgramById(id);const plans=getProviderPlanExamples(p.brandId,'OH','dsl');
  assert.equal(plans.length,1);assert.equal(plans[0].priceMonthly,price);assert.equal(plans[0].downloadMbps,null);
  assert.equal(getPartnerStartingPrice(id,'OH','dsl').amount,price);assert.equal(getPartnerCardHeadline(id,'dsl','100 Mbps'),'Unlimited Data');
  assert.equal(getPartnerCardHeadline(id,'fiber','1 Gig'),'1 Gig');
  const request=providerPageRequestOffer(p.brandId,p.name,plans);assert.equal(request.technology,'dsl');assert.equal(request.sellable,false);assert.equal(request.orderHref,null);
 }
});
test('compensation priority is preserved across DSL and satellite',()=>{
 const rank=(n,t,r)=>candidateRank(getProgramByName(n),row(n,t,r));
 assert.ok(rank('Kinetic','dsl')<rank('Starlink','satellite'));
 assert.ok(rank('Brightspeed','dsl',5)<rank('Starlink','satellite'));
 assert.ok(rank('Brightspeed','dsl',12.2)>rank('Starlink','satellite'));
 assert.ok(rank('Frontier','dsl')>rank('Starlink','satellite'));
 assert.ok(rank('Frontier','fiber')<rank('Starlink','satellite'));
});
test('ZIP overlay preserves fiber-first decision, retains nationally authorized Xfinity and retains tracked handoff',()=>{
 const base=[row('Frontier','dsl',12.3),row('Xfinity','cable',9),{...row('Starlink','satellite',12),order_href:'https://example.test/tracked'}];
 const result=mergeZipCommercialCandidates(base,{upsert:[row('Frontier','fiber',2)]},'CA');
 assert.deepEqual(result.map(r=>[r.provider,r.technology]),[['Frontier','fiber'],['Xfinity','cable'],['Starlink','satellite']]);
 assert.equal(result[1].rank,9);
 assert.equal(result[2].order_href,base[2].order_href);
});
test('city candidate technology resolves mixed market to fiber, not duplicate DSL cards',()=>{
 const fiber={programId:'frontier',brandId:'frontier',technology:'fiber',rank:2,zips:['45240']};
 const dsl={...fiber,technology:'dsl',rank:12.3,zips:['45241']};
 const e=mergeCityCommercialEvidence({frontier:[dsl]},{frontier:[fiber]},'OH');
 const p=selectCityPartnerPrograms(e,['45240','45241'],'OH');
 assert.equal(p.length,1);assert.equal(p[0].technology,'fiber');assert.equal(p[0].rank,2);assert.equal(p[0].zips.length,2);
});
test('all generated ZIP overlays use only paid program names, valid scope, and non-qualified requests',()=>{
 let count=0;for(const name of fs.readdirSync(new URL('zip/',root))){const f=JSON.parse(fs.readFileSync(new URL('zip/'+name,root)));for(const [zip,c] of Object.entries(f.markets)){
 assert.match(zip,/^\d{5}$/);assert.match(c.state,/^[A-Z]{2}$/);
 const seen=new Set();for(const p of c.upsert){assert.ok(getProgramByName(p.provider)?.featuredInSearch);assert.equal(p.address_qualified,false);assert.ok(!seen.has(p.provider));seen.add(p.provider);assert.ok(!Object.hasOwn(p,'commission'));}
 count++;}}
 assert.equal(count,8988);
});

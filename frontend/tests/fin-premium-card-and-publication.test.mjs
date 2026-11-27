import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { featuredOfferPresentation } from '../src/content/featuredOfferPresentation.mjs';
import { getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
const s=p=>readFileSync(p,'utf8');
test('featured card uses current starting price, never preselects historical, market-specific or unrelated offers',()=>{
 const program={id:'att-fiber',technology:'fiber'};
 const amount=getPartnerStartingPrice(program.id,'OH',program.technology).amount;
 const base={programId:program.id,priceMonthly:amount};
 const p=featuredOfferPresentation(program,'OH',[{...base,planId:'old',isHistoricalExample:true},{...base,planId:'promo',marketSpecificPromotion:true},{...base,programId:'frontier',planId:'other'},{...base,planId:'current'}]);
 assert.equal(p.price.amount,amount);assert.equal(p.planId,'current');assert.equal(p.serviceType,'Fiber internet');
 assert.equal(featuredOfferPresentation(program,'OH',[{...base,priceMonthly:amount+1,planId:'other-price'}]).planId,'');
});
test('wireless speed is not fabricated and unknown provider gets no price',()=>{
 const w=featuredOfferPresentation({id:'att-internet-air',technology:'fixed_wireless'},'CA');assert.equal(w.maxDown,null);assert.equal(w.price.amount,55);assert.ok(w.benefit);
 const u=featuredOfferPresentation({id:'unknown',technology:'fiber'},'OH');assert.equal(u.price,null);assert.equal(u.maxDown,null);assert.equal(u.planId,'');
});
test('standalone ZIP widget inline scripts parse, publication list has no duplicate or missing destinations',()=>{
 const html=s('public/zip-map/map-widget.html');for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(!/\bsrc=/.test(m[1])&&m[2].trim())new vm.Script(m[2]);}
 const p=JSON.parse(s('public/data/seo/locked-city-first-manifest.json'));const paths=Object.values(p.familyPaths).flat();assert.equal(new Set(paths).size,55781);assert.equal(paths.length,55781);const eligible=new Set(p.sourceReviewEligiblePaths);assert.equal(eligible.size,54144);assert.ok([...eligible].every(x=>paths.includes(x)));assert.equal(paths.filter(x=>!eligible.has(x)).length,1637);
});

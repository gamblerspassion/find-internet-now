import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectPromotion,mergePromotionFeeds} from '../src/content/promotionDisplay.mjs';
const seed=JSON.parse(fs.readFileSync(new URL('../src/data/commercial/activePromotions.json',import.meta.url),'utf8'));
const now=Date.parse('2026-12-08T12:00:00Z');
const get=(args,f=seed)=>selectPromotion(f,{now,...args});
test('plan-specific promos, broad provider headers and region filters',()=>{
 assert.equal(get({programId:'t-mobile-fiber',speed:1000}).headline,'1 month FREE');
 assert.equal(get({programId:'t-mobile-fiber',speed:2000}).headline,'1 month FREE');
 assert.equal(get({programId:'t-mobile-fiber',speed:5000}).headline,'1st & 3rd months FREE');
 assert.equal(get({programId:'t-mobile-fiber',speed:300}),null);
 assert.equal(get({programId:'t-mobile-fiber',providerLevel:true}).label,'Up to 2 months FREE');
 assert.equal(get({programId:'frontier',speed:1000}).headline,'2 months on us');
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true}).headline,'50% off for 6 mo');
 assert.equal(get({programId:'starlink',state:'AK',providerLevel:true}),null);
 assert.equal(get({programId:'t-mobile-fiber',speed:1000,eligible:false}),null);
 const ct={...seed.offers[0],id:'ct-promo',states:['CT'],zipPrefixes:['06']};
 assert.equal(get({programId:'t-mobile-fiber',state:'NY',zip:'06001',speed:5000},{...seed,offers:[ct]}),null);
 assert.equal(get({programId:'t-mobile-fiber',state:'CT',zip:'06001',speed:5000},{...seed,offers:[ct]}).id,'ct-promo');
});
test('real expiry, not a premature 48-hour approval timeout',()=>{
 assert.ok(get({programId:'starlink',state:'OH',providerLevel:true,now:Date.parse('2026-12-20T12:00:00Z')}));
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true,now:Date.parse('2026-12-27T08:00:00Z')}),null);
 assert.equal(get({programId:'frontier',speed:1000,now:Date.parse('2026-12-22T00:00:00Z')}),null);
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true},{...seed,offers:[{...seed.offers[3],approval:'pending_channel'}]}),null);
});
test('R2 promotions override seed by revision and permit quick cancellation',()=>{
 const updated={...seed.offers[0],headline:'NEW verified deal',verifiedAt:'2026-12-09T12:00:00Z'};
 const remote={schema:'fin-active-promotions-v1',offers:[updated,{...seed.offers[3],status:'inactive',verifiedAt:'2026-12-09T12:00:00Z'}]};
 const merged=mergePromotionFeeds(seed,remote);
 assert.equal(merged.offers.find(x=>x.id===updated.id).headline,'NEW verified deal');
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true},merged),null);
 assert.equal(merged.offers.length,seed.offers.length);
 assert.equal(mergePromotionFeeds(seed,{schema:'other',offers:[]}),seed);
});

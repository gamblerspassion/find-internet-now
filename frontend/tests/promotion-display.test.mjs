import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectPromotion} from '../src/content/promotionDisplay.mjs';
const feed=JSON.parse(fs.readFileSync(new URL('../src/data/commercial/activePromotions.json',import.meta.url),'utf8'));
const now=Date.parse('2026-12-06T00:00:00Z');
test('promotion display is plan-specific, approved, geographically scoped and expires',()=>{
 const get=(args,f=feed)=>selectPromotion(f,{now,...args});
 assert.equal(get({programId:'t-mobile-fiber',speed:1000}).headline,'1 month free');
 assert.equal(get({programId:'t-mobile-fiber',speed:2000}).headline,'1 month free');
 assert.equal(get({programId:'t-mobile-fiber',speed:300}),null);
 assert.equal(get({programId:'t-mobile-fiber',speed:5000}),null);
 assert.equal(get({programId:'starlink',state:'AK',providerLevel:true}),null);
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true}).headline,'50% off for 6 mo');
 assert.equal(get({programId:'t-mobile-fiber',speed:1000,eligible:false}),null);
 assert.equal(get({programId:'t-mobile-fiber',speed:1000,now:Date.parse('2026-12-08')}),null);
 assert.equal(get({programId:'starlink',state:'OH',providerLevel:true,now:Date.parse('2026-12-27T08:00:00Z')}),null);
 assert.equal(get({programId:'t-mobile-fiber',speed:1000},{...feed,offers:[{...feed.offers[0],approval:'pending_channel'}]}),null);
});

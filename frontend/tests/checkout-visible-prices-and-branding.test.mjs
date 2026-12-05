import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkoutRequestPlans,getProviderPlanExamples} from '../src/content/providerPlans.mjs';
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Spectrum and Xfinity request menus use current catalog prices only',()=>{
 for(const [id,prices] of [['spectrum',[30,40,60]],['xfinity',[45,50,60]]]){
  const rows=checkoutRequestPlans([],getProviderPlanExamples(id,'OH'));
  assert.deepEqual(rows.map(p=>p.priceMonthly),prices);
  assert.ok(rows.every(p=>!p.isHistoricalExample));
 }
});
test('current matching local offer wins and archive duplicates are excluded',()=>{
 const current={planId:'local',name:'Internet 500',programId:'spectrum',technology:'cable',downloadMbps:500,priceMonthly:40};
 const same={...current,planId:'published',name:'Premier 500'};
 const old={...current,planId:'old',priceMonthly:50,isHistoricalExample:true};
 assert.deepEqual(checkoutRequestPlans([current],[same,old]),[current]);
 assert.deepEqual(checkoutRequestPlans([],[old]),[old]);
});
test('shared browser and SSR template retains compact brand favicon',()=>{
 assert.match(source('public/index.html'),/rel="icon"[^>]*favicon\.svg/);
 assert.match(source('public/favicon.svg'),/viewBox="0 0 34 34"/);
 assert.ok(Buffer.byteLength(source('public/favicon.svg'))<1024);
});
test('logo fallback catches failed images before hydration; SSR key matches browser build',()=>{
 assert.match(source('src/components/providers/ProviderMark.jsx'),/naturalWidth===0/);
 assert.doesNotMatch(source('src/data/providers/logoDev.mjs'),/typeof process !==/);
 assert.match(source('scripts/build-render-function.mjs'),/REACT_APP_LOGO_DEV_PUBLISHABLE_KEY/);
});

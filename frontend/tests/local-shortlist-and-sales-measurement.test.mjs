import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webcrypto } from 'node:crypto';
import { providerLocalReason } from '../src/content/providerLocalReason.mjs';
import { currentShopSession, shopEvent } from '../src/analytics/shopEvents.mjs';
import { makeLead } from '../../netlify/functions/internet4all-sheet.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=f=>fs.readFileSync(path.join(ROOT,f),'utf8');

test('provider cards use the strongest real tech-specific local reach, not an invented plan promise',()=>{
 const sample={technologies:['fiber','cable'],partnerCandidate:true,networks:[
  {technology:'fiber',reportedCoveragePct:23.74},
  {technology:'cable',reportedCoveragePct:86.13},
 ]};
 assert.equal(providerLocalReason(sample),"Cable internet reported in 86.1% of this ZIP's service locations.");
 assert.equal(providerLocalReason({technologies:['fiber'],networks:[{technology:'fiber',reportedCoveragePct:99.92}]}),"Fiber internet reported in 99.9% of this ZIP's service locations.");
 assert.equal(providerLocalReason({technologies:['fiber'],partnerCandidate:true,networks:[{technology:'fiber',reportedCoveragePct:null}]}),"Fiber internet plans to explore for your address.");
 assert.equal(providerLocalReason({technologies:['dsl'],networks:[{technology:'dsl',reportedCoveragePct:120}]}),"DSL internet network to explore in your area.");
 assert.equal(providerLocalReason({technologies:['fixed_wireless'],networks:[{technology:'fixed_wireless',reportedCoveragePct:3}]}),"Wireless home internet reported in 3% of this ZIP's service locations.");
 const card=source('src/components/providers/ProviderCard.jsx');
 const hero=source('src/pages/Zip/ZipHero.jsx');
 assert.doesNotMatch(card,/providerLocalReason\(option\)|Why this provider appears/);
 assert.match(card,/const reach = fmtPct\(option.reportedCoveragePct\)/);
 assert.match(hero,/zip-evidence-mobile/);
 assert.match(hero,/Plans, prices and speeds vary by address/);
});

test('existing provider rankings remain untouched; there is no outcomes-based sort without real sales data',()=>{
 const ranking=source('src/data/adapters/shoppingAdapter.ts');
 assert.match(ranking,/partnerPriority/);
 assert.match(ranking,/offer\?\.sellable === true/);
 assert.doesNotMatch(ranking,/completedOrders|conversionRate|clickCount/);
});

test('anonymous organic landing session and receipt are joinable with existing Sheet lead, without PII in events',()=>{
 const old=globalThis.window;
 const saved=new Map(),events=[];
 globalThis.window={
  sessionStorage:{getItem:key=>saved.get(key)||null,setItem:(key,value)=>saved.set(key,value)},
  location:{pathname:'/zip/45240',search:'?utm_medium=organic&address=PRIVATE'},
  document:{referrer:'https://www.google.com/search?q=internet+plans'},
  crypto:webcrypto,
  matchMedia:()=>({matches:true}), dataLayer:events, dispatchEvent(){},
 };
 try {
  const s=currentShopSession();
  assert.match(s.sessionId,/^[a-f\d-]{36}$/i);
  assert.equal(s.trafficSource,'organic');
  assert.equal(s.landingFamily,'zip');
  assert.deepEqual(currentShopSession(),s);
  const view=shopEvent('results_viewed',{zip:'45240',state:'OH',page:'zip-results',street:'PRIVATE',email:'PRIVATE'});
  assert.equal(view.sessionId,s.sessionId);
  assert.equal(view.trafficSource,'organic');
  assert.equal(view.landingFamily,'zip');
  assert.equal(view.email,undefined);
  assert.equal(view.street,undefined);
  const receipt='FIN-ABCD1234';
  const complete=shopEvent('request_received',{zip:'45240',providerId:'brightspeed',receipt});
  assert.equal(complete.receipt,receipt);
  assert.equal(complete.sessionId,s.sessionId);
  const lead=makeLead({zip:'45240',provider:'Brightspeed',name:'Test Customer',
    request_session_id:s.sessionId,request_traffic_source:s.trafficSource,request_landing_family:s.landingFamily
  },{receipt});
  assert.equal(lead.order_ref,receipt);
  assert.match(lead.message,new RegExp(`Session: ${s.sessionId}; Traffic: organic; Referred by: Unknown \\(not recorded\\); Landing: zip`));
  assert.equal(events[0].step,'results_viewed');
  assert.equal(events.at(-1).receipt,receipt);
  assert.ok(!JSON.stringify(events).includes('PRIVATE'));
 } finally { if(old===undefined)delete globalThis.window;else globalThis.window=old; }
 const form=source('src/components/checkout/OnlineRequestDialog.jsx');
 const zip=source('src/pages/Zip/ZipPage.jsx');
 assert.match(form,/request_session_id:session\.sessionId/);
 assert.match(form,/receipt:data\.receipt/);
 assert.match(zip,/shopEvent\("results_viewed"/);
});

test('marketing attribution cannot put user-controlled markup or personal info in the Sheet message',()=>{
 const raw='x; Name: SENSITIVE';
 const lead=makeLead({provider:'Optimum',request_session_id:raw,request_traffic_source:raw,request_landing_family:raw},{receipt:'FIN-TEST1234'});
 assert.match(lead.message,/Session: untracked; Traffic: unknown; Referred by: Unknown \\(not recorded\\); Landing: other/);
 assert.doesNotMatch(lead.message,/SENSITIVE/);
});

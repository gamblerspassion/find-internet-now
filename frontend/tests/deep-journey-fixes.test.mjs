import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rememberSelectedAddressDraft, getAddressDraft, forgetAddressDraft } from '../src/data/client/addressDraft.mjs';
import { needForIntent } from '../src/content/requestIntent.mjs';
import { shopEvent, currentShopAttribution } from '../src/analytics/shopEvents.mjs';
import { makeLead } from '../../netlify/functions/internet4all-sheet.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=p=>fs.readFileSync(path.join(ROOT,p),'utf8');

test('Comparison appears below the hero at mobile and desktop with both choices and direct actions',()=>{
 const list=source('src/components/providers/ProviderList.jsx');
 const control=source('src/components/providers/LocalShoppingControls.jsx');
 const tray=source('src/components/providers/MobileCompareTray.jsx');
 assert.doesNotMatch(list,/href="#local-provider-compare"/);
 assert.match(source("src/pages/Zip/ZipPage.jsx"),/<LocalProviderCompare/);
 assert.match(control,/id="local-provider-compare"/);
 assert.match(control,/show&&first&&second&&a!==b/);
 assert.match(control,/options.map\(o=>/);
 assert.match(tray,/grid grid-cols-2 gap-3/);
 assert.doesNotMatch(tray,/xl:hidden/);
 assert.match(tray,/mobile-comparison-action-\$\{o.providerId\}/);
 assert.match(tray,/ProviderAction option=\{o\}/);
 assert.match(tray,/onClick=\{onClose\}/);
 assert.match(control,/onClose=\{\(\)=>setShow\(false\)\}/);
});

test('one-match and multi-match address choices prefill only the selected ZIP, no URL PII',()=>{
 forgetAddressDraft();
 const typed='4600 Silver Hill Rd, Washington, DC 20233';
 assert.equal(rememberSelectedAddressDraft(typed,{kind:'address',zip:'20233'}),true);
 assert.deepEqual(getAddressDraft('20233'),{street:'4600 Silver Hill Rd',city:'Washington',state:'DC'});
 assert.equal(getAddressDraft('45240'),null);
 assert.equal(rememberSelectedAddressDraft(typed,{kind:'address',zip:'45240'}),false);
 assert.equal(getAddressDraft('20233'),null);
 assert.equal(rememberSelectedAddressDraft('some address',{kind:'address',zip:'45240',structuredAddress:{street:'123 East St',city:'Forest Park',state:'OH',zip:'45240'}}),true);
 assert.deepEqual(getAddressDraft('45240'),{street:'123 East St',city:'Forest Park',state:'OH'});
 assert.equal(rememberSelectedAddressDraft('some address',{zip:'45240',structuredAddress:{street:'123 East St',city:'Forest Park',state:'OH',zip:'10001'}}),false);
 forgetAddressDraft();
 const search=source('src/components/search/LocationSearch.jsx');
 assert.match(search,/resolvedAddress\.current = q\.trim\(\)/);
 assert.match(search,/if \(resolvedAddress\.current && s\.zip\) rememberSelectedAddressDraft\(resolvedAddress\.current, s\)/);
 assert.doesNotMatch(search,/navigate\(.*address=\$\{/);
});

test('intent never becomes new-service in selected provider, empty ZIP or search flows',()=>{
 for(const [key,expected] of [['moving','moving'],['lower-bill','cheaper'],['disconnected','no-service']])assert.equal(needForIntent(key),expected);
 const zip=source('src/pages/Zip/ZipPage.jsx');
 const checkout=source('src/components/checkout/OnlineRequestDialog.jsx');
 const search=source('src/components/search/LocationSearch.jsx');
 assert.match(zip,/offer=\{inquiry\.offer\} intent=\{requestedIntent\}/);
 assert.match(zip,/offer=\{offer\} intent=\{requestedIntent\}/);
 assert.match(search,/sourceParams\.get\("intent"\)/);assert.match(search,/shoppingSearchDestination\(s\.href, \{ providerId: brand, intent \}\)/);
 assert.match(checkout,/need:needForIntent\(intent\)/);
 assert.match(checkout,/\[open,provider,providerId,city,state,zip,initialPlanId,intent,initialGuided,initialStreet\]/);
});

test('comparison pair survives from start through accepted request and existing Sheet message',()=>{
 const saved=new Map();const events=[];
 const original=globalThis.window;
 globalThis.window={sessionStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)},matchMedia:()=>({matches:true}),dataLayer:events,dispatchEvent(){}};
 try {
  const start=shopEvent('comparison_request_opened',{compareA:'frontier',compareB:'spectrum',providerId:'frontier',planId:'gig'});
  assert.equal(start.step,'comparison_request_opened');
  assert.equal(start.compareA,'frontier');
  assert.equal(start.compareB,'spectrum');
  const attribution=currentShopAttribution('45240');
  assert.equal(attribution.entryPoint,'comparison-page');
  assert.equal(attribution.compareA,'frontier');
  assert.equal(attribution.compareB,'spectrum');
  const lead=makeLead({name:'Test User',zip:'45240',provider:'Frontier',request_origin:attribution.entryPoint,request_device:attribution.device,request_comparison_a:attribution.compareA,request_comparison_b:attribution.compareB},{receipt:'FIN-TEST1234'});
  assert.match(lead.message,/Compared: frontier vs spectrum/);
  const result=shopEvent('request_received',{zip:'45240',providerId:'frontier'});
  assert.equal(result.compareA,'frontier');assert.equal(result.compareB,'spectrum');assert.equal(result.entryPoint,'comparison-page');
  assert.equal(result.device,'mobile');
  assert.equal(events.at(-1).step,'request_received');
  assert.equal(currentShopAttribution('45240').entryPoint,'direct');
  // A later unrelated ZIP request cannot inherit an old comparison.
  shopEvent('comparison_request_opened',{compareA:'frontier',compareB:'spectrum'});
  shopEvent('request_opened',{zip:'10001',providerId:'verizon',page:'zip-results'});
  const newAttribution=currentShopAttribution('10001');
  assert.equal(newAttribution.compareA,undefined);
  assert.equal(newAttribution.entryPoint,'zip-results');
  const unsafe=makeLead({request_comparison_a:'frontier;DROP',request_comparison_b:'spectrum'}, {receipt:'FIN-TEST1234'});
  assert.doesNotMatch(unsafe.message,/Compared:/);
 } finally { if(original===undefined)delete globalThis.window;else globalThis.window=original; }
 const form=source('src/components/checkout/OnlineRequestDialog.jsx');
 assert.match(form,/request_comparison_a:attribution\.compareA\|\|""/);
 assert.match(form,/request_comparison_b:attribution\.compareB\|\|""/);
 assert.match(form,/shopEvent\("request_received"/);
});

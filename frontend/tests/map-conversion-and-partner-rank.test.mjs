import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildProviderOptions } from '../src/data/adapters/shoppingAdapter.ts';
import { shopEvent } from '../src/analytics/shopEvents.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const network=(providerId,technology='cable',coverage=80)=>({providerId,providerName:providerId,technology,reportedCoveragePct:coverage,maxDownMbps:1000,maxUpMbps:100});
const brand={spectrum:{name:'Spectrum',operator_ids:['spectrum']},xfinity:{name:'Xfinity',operator_ids:['xfinity']},tmobile:{name:'T-Mobile Fiber',operator_ids:['metronet']}};
const market=(networks)=>({networks,zip:"45240",state:"OH",dataStatus:"DIRECT"});
const partner=(provider,provider_id)=>({provider,provider_id,address_qualified:false,status:"area_candidate"});
const commercial={candidates:[partner('Spectrum','spectrum'),partner('T-Mobile Fiber','metronet')]};

test('archived price never ranks above the owner-ranked sellable partner candidates',()=>{
  const result=buildProviderOptions(market([network('xfinity','cable',99),network('spectrum','cable',20),network('metronet','fiber',65)]),{
   offers:[{providerId:'xfinity',sellable:false,featured:true,plans:[{planId:'historic',priceMonthly:30}]}],featuredProviderId:'xfinity'
  },{},brand,commercial);
  assert.deepEqual(result.map(o=>o.providerId),['metronet','spectrum','xfinity']);
  assert.equal(result.find(o=>o.providerId==='xfinity').featured,false);
  assert.ok(result.find(o=>o.providerId==='xfinity').offer?.plans.length,'Historical plans still visible as shopper information');
  assert.deepEqual(result.filter(o=>o.partnerCandidate).map(o=>o.partnerPriority),[1,7]);
});

test('currently sellable offer outranks partner candidates; partner rank stays unchanged',()=>{
 const result=buildProviderOptions(market([network('xfinity','cable',99),network('spectrum','cable',20),network('metronet','fiber',65)]),{
   offers:[{providerId:'xfinity',sellable:true,featured:false,plans:[{planId:'available'}]}],featuredProviderId:null
 },{},brand,commercial);
 assert.deepEqual(result.map(o=>o.providerId),['xfinity','metronet','spectrum']);
});

test('V14 geographic ZIP map preserves the provider-row checkout/request action',()=>{
 const map=source('src/components/map/MarketMap.jsx');
 const overlay=source('src/components/map/MapOverlays.jsx');
 const row=source('src/components/providers/ProviderCard.jsx');
 const action=source('src/components/providers/ProviderAction.jsx');
 const hero=source('src/pages/Zip/ZipHero.jsx');
 assert.match(hero,/<StaticShoppingMap zip=\{market\.zip\}/);
 assert.match(hero,/<ProviderList options=\{options\} onCheck=\{onCheck\}/);
 assert.match(overlay,/<ProviderAction option=\{option\} onCheck=\{onCheck\}/);
 assert.match(row,/<ProviderAction option={option} onCheck={pid => { choose\(\); onCheck\?\.\(pid\); }}/);
 assert.match(action,/option\.checkoutHref/);
 assert.match(action,/onCheck\?\.\(option\.providerId\)/);
 assert.match(map,/map-selected-provider-mobile|mapSelectionMade/);
 assert.match(map,/shopEvent\("map_provider_selected"/);
});

test('map click and map-to-checkout events retain ZIP and provider without customer PII',()=>{
 const event=shopEvent('map_provider_selected',{zip:'45240',state:'OH',providerId:'spectrum',programId:'spectrum',page:'zip-map',street:'PRIVATE',email:'PRIVATE@example.test'});
 assert.equal(event.step,'map_provider_selected');
 assert.equal(event.zip,'45240');
 assert.equal(event.state,'OH');
 assert.equal(event.providerId,'spectrum');
 assert.equal(event.page,'zip-map');
 assert.equal(event.street,undefined);
 assert.equal(event.email,undefined);
 assert.equal(shopEvent('request_opened',{zip:'45240',providerId:'spectrum',page:'zip-map'}).page,'zip-map');
 assert.equal(shopEvent('provider_checkout_handoff',{zip:'45240',providerId:'starlink',page:'zip-map',destination:'starlink.com'}).destination,'starlink.com');
});

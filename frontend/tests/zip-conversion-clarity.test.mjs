import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { visibleCommercialCandidates, shouldShowPartnerChoices } from '../src/content/zipShoppingChoices.mjs';
import { needForIntent } from '../src/content/requestIntent.mjs';
import { shopEvent, currentShopAttribution } from '../src/analytics/shopEvents.mjs';
import { makeLead } from '../../netlify/functions/internet4all-sheet.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=p=>fs.readFileSync(path.join(root,p),'utf8');
const candidate=provider=>({provider,provider_id:provider.toLowerCase(),address_qualified:false});

test('partner paths become primary for sparse ZIPs and never duplicate shown partner rows',()=>{
 const rows=[candidate('Brightspeed'),candidate('T-Mobile Home Internet'),candidate('Starlink')];
 assert.deepEqual(visibleCommercialCandidates({candidates:rows},['brightspeed']).map(v=>v.provider),['T-Mobile Home Internet','Starlink']);
 assert.equal(shouldShowPartnerChoices([],rows),true);
 assert.equal(shouldShowPartnerChoices([{partnerCandidate:false},{partnerCandidate:false},{partnerCandidate:false},{partnerCandidate:false}],rows),true);
 assert.equal(shouldShowPartnerChoices([{partnerCandidate:true},{partnerCandidate:true},{partnerCandidate:false}],rows),true);
 assert.equal(shouldShowPartnerChoices([{partnerCandidate:true},{partnerCandidate:true},{partnerCandidate:false},{partnerCandidate:false}],rows),false);
 assert.equal(shouldShowPartnerChoices([],[]),false);
});

test('moving, lower-bill and disconnected ZIP intents still carry into the order request',()=>{
 assert.equal(needForIntent('moving'),'moving');
 assert.equal(needForIntent('lower-bill'),'cheaper');
 assert.equal(needForIntent('disconnected'),'no-service');
 assert.equal(needForIntent('unknown'),'new-service');
 const hero=file('src/pages/Zip/ZipHero.jsx');
 const request=file('src/components/checkout/OnlineRequestDialog.jsx');
 assert.match(hero,/intent={intent}/);
 assert.match(request,/needForIntent\(intent\)/);
 assert.match(request,/getAddressDraft\(zip\)/);
});

test('mobile primary actions consistently say Order [provider] for eligible providers',()=>{
 const card=file('src/components/providers/ProviderCard.jsx');
 const action=file('src/components/providers/ProviderAction.jsx');
 assert.match(card,/const eligible = !researchOnly && Boolean\(option.partnerCandidate \|\| option.offer\?\.sellable === true \|\| option.checkoutHref\)/);
 assert.match(card,/eligible \? <ProviderAction/);
 assert.match(card,/eligible && leading && <span/);
 assert.match(card,/fin-results-order-button/);
 assert.match(action,/const label = `Order \$\{name\}`/);
 assert.doesNotMatch(action,/See plans & availability|Check availability|Continue with Starlink/);
 assert.doesNotMatch(card,/onCompare|onViewCoverage|Why this provider appears/);
});

test('ZIP partner candidates use named order request or the existing tracked Starlink handoff',()=>{
 const zip=file('src/pages/Zip/ZipPage.jsx');
 const panel=file('src/components/providers/CommercialCandidatesPanel.jsx');
 assert.match(zip,/getProgramByName\(candidate\?\.provider\)/);
 assert.match(zip,/const ownPlans = allPlans\.filter\(p => p\.programId === program\?\.id\)/);
 assert.match(zip,/page:"zip-candidate"/);
 assert.match(panel,/onInquiry\?\.\(c\)/);
 assert.match(panel,/commercial-starlink-featured/);
 assert.match(panel,/Order \{name\}/);
 assert.match(panel,/getPublicCheckoutHref/);
 const hero=file('src/pages/Zip/ZipHero.jsx');
 assert.match(hero,/<ProviderList options=\{options\} onCheck=\{onCheck\}/);
 assert.doesNotMatch(hero,/partnerChoices=|<CommercialCandidatesPanel/);
 const adapter=file('src/data/adapters/shoppingAdapter.ts');
 assert.match(adapter,/localCandidateAllowed\(c,market.state/);
 assert.match(adapter,/candidateOnly:true,commercialCandidate:c/);
 assert.match(zip,/option\?\.candidateOnly && option.commercialCandidate/);
 assert.match(file('src/components/providers/ProviderAction.jsx'),/getPublicCheckoutHref/);
});

test('confirmed order request attribution keeps map/card route, ZIP and device without PII',()=>{
 const stored=new Map();const events=[];
 const old=globalThis.window;
 globalThis.window={sessionStorage:{getItem:k=>stored.get(k)||null,setItem:(k,v)=>stored.set(k,v)},matchMedia:()=>({matches:true}),dataLayer:events,dispatchEvent() {}};
 try{
  shopEvent('map_provider_selected',{zip:'45240',providerId:'brightspeed',street:'123 PRIVATE',email:'secret@test.invalid'});
  shopEvent('request_opened',{zip:'45240',providerId:'brightspeed',page:'zip-map',intent:'moving'});
  const before=currentShopAttribution('45240');assert.deepEqual(before,{entryPoint:'zip-map',mapAssisted:'yes',device:'mobile'});
  assert.deepEqual(currentShopAttribution('10001'),{entryPoint:'direct',mapAssisted:'no',device:'mobile'});
  const result=shopEvent('request_received',{zip:'45240',providerId:'brightspeed',planId:'fiber500',email:'PRIVATE'});
  assert.equal(result.entryPoint,'zip-map');assert.equal(result.mapAssisted,'yes');assert.equal(result.device,'mobile');
  assert.equal(result.email,undefined);assert.equal(result.street,undefined);
  assert.equal(events.at(-1).step,'request_received');
  assert.equal(currentShopAttribution('45240').entryPoint,'direct');
  shopEvent('request_opened',{zip:'10001',providerId:'frontier',page:'zip-results'});
  const card=shopEvent('request_received',{zip:'10001',providerId:'frontier'});
  assert.equal(card.entryPoint,'zip-results');assert.equal(card.mapAssisted,'no');
 }finally {if(old===undefined) delete globalThis.window;else globalThis.window=old;}
});

test('existing Internet4All lead payload stores safe conversion context without Apps Script changes',()=>{
 const lead=makeLead({name:'Test User',zip:'45240',provider:'Brightspeed',request_origin:'zip-map',map_assisted:'yes',request_device:'mobile'}, {receipt:'FIN-TEST1234'});
 assert.match(lead.message,/Entry: zip-map; Map assisted: yes; Device: mobile/);
 assert.equal(lead.source,'FindInternetNow');
 assert.equal(lead.site_source,'FindInternetNow');
 const bad=makeLead({request_origin:'contact; injected',request_device:'other',map_assisted:'other'},{receipt:'FIN-TEST1234'});
 assert.match(bad.message,/Entry: direct; Map assisted: no; Device: unknown/);
});

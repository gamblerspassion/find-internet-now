import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { PARTNER_PROGRAMS, getProgramById, getPublicCheckoutHref } from '../src/data/commercial/partnerCatalog.mjs';
import { shopEvent } from '../src/analytics/shopEvents.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=rel=>JSON.parse(fs.readFileSync(path.join(root,'public/data',rel),'utf8'));
const index=(st,city)=>read(`commercial/partner-city-by-state/${st}.json`).cities[city]||{};

test('local candidate ZIPs determine partner prominence; not all US markets get each partner',()=>{
 const houston=index('TX','houston');
 const cincinnati=index('OH','cincinnati');
 const elkhart=index('IN','elkhart');
 assert.ok(!houston.spectrum, 'Do not imply Spectrum dealership in Houston from national FCC data');
 assert.ok(cincinnati.spectrum?.some(x=>x.programId==='spectrum'));
 assert.ok(elkhart.metronet?.some(x=>x.programId==='t-mobile-fiber'));
 assert.ok(elkhart.xfinity?.some(x=>x.programId==='xfinity'));
});

test('one local provider brand can have separate fiber and wireless candidates',()=>{
 const houston=index('TX','houston');
 assert.ok(houston.att?.some(p=>p.programId==='att-fiber'));
 assert.ok(houston.att?.some(p=>p.programId==='att-internet-air'));
 assert.ok(houston.att.every(p=>p.zips.length>0));
 const expected=read('overviews/cities_by_state/TX.json').cities.houston.zips.map(v=>v.zip);
 const allZips=new Set(expected);
 for(const p of houston.att)assert.ok(p.zips.every(z=>allZips.has(z)));
});

test('partner-city evidence is limited to direct network market ZIPs',()=>{
 const from= index('OH','cincinnati').spectrum[0].zips;
 for(const zip of from){
  const m=read(`markets/${zip.slice(0,3)}.json`).markets[zip];
  assert.equal(m.network_data_status,'DIRECT');
  assert.ok(m.networks.some(n=>n.operator_key==='spectrum' && ['fiber','cable'].includes(n.technology)));
 }
});

test('only one real tracked provider checkout is present; no internal commissions',()=>{
 const active=PARTNER_PROGRAMS.filter(p=>p.checkout.href);
 assert.deepEqual(active.map(p=>p.id),['starlink']);
 assert.ok(getPublicCheckoutHref(getProgramById('starlink'),{order_href:active[0].checkout.href}).includes('referral='));
 assert.ok(!PARTNER_PROGRAMS.some(p=>Object.keys(p).some(k=>/commission|upstream|agent|private|pay/i.test(k))));
});

test('analytics interface does not leak shopper addresses, email or names',()=>{
 const e=shopEvent('provider_selected',{zip:'45240',providerId:'spectrum',email:'PRIVATE@example.test',street:'PRIVATE STREET',name:'PRIVATE NAME',intent:'moving'});
 assert.equal(e.zip,'45240');assert.equal(e.intent,'moving');
 assert.equal(e.email,undefined);assert.equal(e.street,undefined);assert.equal(e.name,undefined);
 assert.equal(shopEvent('unapproved',{providerId:'frontier'}),false);
});

test('one shared retailer action is reachable from ZIP, city and national provider routes',()=>{
 const zip=fs.readFileSync(path.join(root,'src/components/providers/ProviderCard.jsx'),'utf8');
 const city=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 const provider=fs.readFileSync(path.join(root,'src/pages/Provider/ProviderPages.jsx'),'utf8');
 for(const c of [zip,city,provider]) assert.ok(/checkoutHref|PartnerCheckoutLink/.test(c));
 const worker=fs.readFileSync(path.join(root,'workers/fin-site-data/index.js'),'utf8');
 assert.ok(worker.includes('commercial\\/partner-city-by-state'));
});

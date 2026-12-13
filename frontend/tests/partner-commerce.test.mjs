import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { PARTNER_PROGRAMS, getProgramForBrand, getProgramForCandidate, getPublicCheckoutHref, examplePriceSummary, partnerBrandRank } from '../src/data/commercial/partnerCatalog.mjs';
const cwd = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const getCandidate = (zip, name) => JSON.parse(fs.readFileSync(path.join(cwd, 'public/data/commercial-candidates',zip.slice(0,3)+'.json'))).markets[zip]?.candidates?.find(x=>x.provider===name);

test('owner program sequence uses the owner-approved priorities, not generic FCC ranking',()=>{
 const names=PARTNER_PROGRAMS.filter(x=>x.rank).sort((a,b)=>a.rank-b.rank).map(x=>x.name);
 assert.deepEqual(names.slice(0,10),['T-Mobile Fiber','Frontier','Kinetic','AT&T Fiber','Brightspeed','Verizon Fios','Spectrum','Viasat','Optimum','Xfinity']);
 assert.equal(new Set(PARTNER_PROGRAMS.map(x=>x.id)).size,PARTNER_PROGRAMS.length);
 assert.equal(PARTNER_PROGRAMS.find(x=>x.name==='T-Mobile Home Internet').featuredInSearch,true);
 assert.equal(partnerBrandRank('altafiber'),1000);
});

test('historic price examples are explicitly not live or address-qualified',()=>{
 const all=PARTNER_PROGRAMS.flatMap(p=>p.priceExamples);
 assert.ok(all.length>=30);
 assert.ok(all.every(p=>p.status==='historical_price_example_not_orderable'));
 assert.ok(all.every(p=>p.checkedOn.startsWith('2026-10-')));
 assert.ok(all.every(p=>!('commission' in p) && !('margin' in p)));
 assert.equal(examplePriceSummary(getProgramForBrand('frontier',['fiber'])).from,29.99);
});

test('retail service variant is chosen by technology, not shared brand',()=>{
 assert.equal(getProgramForBrand('att',['fiber']).name,'AT&T Fiber');
 assert.equal(getProgramForBrand('att',['fixed_wireless']).name,'AT&T Internet Air');
 assert.equal(getProgramForBrand('verizon',['fiber']).name,'Verizon Fios');
 assert.equal(getProgramForBrand('verizon',['fixed_wireless']),null);
});

test('real ZIP candidate drives priority only when reporter and technology correspond',()=>{
 const spec=getCandidate('45240','Spectrum');
 assert.ok(spec);
 assert.equal(getProgramForCandidate(spec,[{providerId:'spectrum',technology:'cable'}],'spectrum')?.id,'spectrum');
 assert.equal(getProgramForCandidate(spec,[{providerId:'spectrum',technology:'fixed_wireless'}],'spectrum'),null);
 assert.equal(getProgramForCandidate(spec,[{providerId:'not-spectrum',technology:'cable'}],null),null);
 const fiber=getCandidate('46514','T-Mobile Fiber');
 assert.ok(fiber);
 assert.equal(getProgramForCandidate(fiber,[{providerId:'metronet',technology:'fiber'}],'metronet')?.id,'t-mobile-fiber');
});

test('only owner supplied Starlink tracked link can start a direct external handoff',()=>{
 const c=getCandidate('45240','Starlink');
 const p=getProgramForCandidate(c,[{providerId:'starlink',technology:'satellite'}],'starlink');
 assert.equal(p?.id,'starlink');
 assert.equal(getPublicCheckoutHref(p,c),c.order_href);
 assert.equal(getPublicCheckoutHref(p,{...c,order_href:'https://evil.invalid/'}),null);
 assert.equal(getPublicCheckoutHref(getProgramForBrand('spectrum',['cable']),c),null);
});

test('customer app source does not embed private route/commission records',()=>{
 const js=fs.readFileSync(path.join(cwd,'src/data/commercial/partnerCatalog.mjs'),'utf8');
 assert.ok(!/commission|DSI Systems|PerfectVision|Network Mobile|P3 Fiber|\bCOP Events\b/.test(js));
});


test('published price terms never leak internal partner distribution/channel notes',()=>{
 const all=PARTNER_PROGRAMS.flatMap(p=>p.priceExamples);
 const forbidden=/\b(?:stance|d2d|sales channel|contract events|not general online fulfillment|perfectvision|upstream|commission|internal routing)\b/i;
 assert.ok(all.length>30);
 for(const p of all) assert.equal(forbidden.test(p.terms || ''),false, `Internal text on ${p.name}`);
 const publicCatalog=JSON.parse(fs.readFileSync(path.join(cwd,'src/data/commercial/partnerCatalog.json'),'utf8'));
 for(const program of publicCatalog.programs){
   for(const price of program.priceExamples) assert.equal(forbidden.test(price.terms || ''),false);
 }
});

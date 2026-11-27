import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getInformationalPrice,INFORMATIONAL_PRICE_INDEX as rows} from '../src/data/commercial/informationalPricing.mjs';
const lookup=(providerId,technologies=['fiber'],state='OH',extra={})=>getInformationalPrice({providerId,technologies,...extra},state);
test('research references use exact operator IDs, never name matching',()=>{assert.ok(Object.keys(rows).length>100);assert.equal(lookup('0007282312',['cable']).amount,30);assert.equal(lookup('Mediacom'),null);assert.equal(lookup('random'),null)});
test('partner order and price paths are isolated',()=>{for(const id of ['frontier','kinetic','brightspeed','att','spectrum','xfinity','starlink','0006945950'])assert.equal(lookup(id),null);for(const extra of [{partnerCandidate:true},{partnerProgram:{id:'x'}},{offer:{sellable:true}},{checkoutHref:'https://example.org'}])assert.equal(lookup('0007282312',['cable'],'OH',extra),null)});
test('retail siblings and region-specific identities remain distinct',()=>{assert.equal(lookup('0001520980',['fiber'],'HI').amount,119);assert.equal(lookup('0001886944',['fiber'],'SC').amount,49.95);assert.equal(lookup('0001856566',['fiber'],'GA'),null);assert.equal(lookup('0016966806',['fiber'],'VI'),null);assert.equal(lookup('0001731470',['fiber'],'PR').amount,199.99)});
test('fiber rate does not leak into copper-only market',()=>{assert.equal(lookup('0018421941',['dsl']),null);assert.equal(lookup('0018421941',['fiber']).amount,50)});
test('reference values are valid and sourced and cannot create checkout metadata',()=>{for(const v of Object.values(rows)){assert.ok(v.amount>0);assert.ok(v.sourceUrl.startsWith('https://'));assert.ok(!('checkoutHref' in v));assert.ok(!('sellable' in v));assert.ok(v.note)}});
test('shopping cards omit reference-only prices and maintain research action',()=>{let s=readFileSync(new URL('../src/components/providers/ProviderCard.jsx',import.meta.url),'utf8');assert.doesNotMatch(s,/getInformationalPrice|informationalPrice/);assert.match(s,/eligible \? <ProviderAction/);assert.match(s,/View coverage/)});

test('all eligible reference prices consistently distinguish examples from orderable prices',()=>{let count=0;for(const [providerId,row] of Object.entries(rows)){const p=lookup(providerId,row.technology,row.state||'OH');if(!p)continue;count++;assert.equal(p.label,'Example price');assert.match(p.note,/confirm by address/);assert.equal(p.amount,row.amount);assert.equal(p.sourceUrl,row.sourceUrl);}assert.ok(count>100);});

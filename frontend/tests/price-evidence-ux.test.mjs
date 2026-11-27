import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {PARTNER_CATALOG,examplePriceSummary} from '../src/data/commercial/partnerCatalog.mjs';
test('all historical provider price examples preserve a dated snapshot status, qualifiers and no checkout assertions',()=>{
 const programs=PARTNER_CATALOG.programs.filter(p=>p.priceExamples?.length);
 assert.ok(programs.length>=8);
 for(const program of programs){
   assert.ok(examplePriceSummary(program)?.count>0);
   for(const p of program.priceExamples){
     assert.match(p.status,/historical_price_example_not_orderable/);
     assert.match(p.checkedOn,/^2026-\d{2}-\d{2}$/);
     assert.ok(p.terms?.length>0);
   }
 }
});
test('the shopping UI shows dated terms, market restrictions and all tiers on demand, without fabricated current offers',()=>{
 const root=path.resolve(import.meta.dirname,'..');
 const ui=fs.readFileSync(path.join(root,'src/components/providers/PartnerPriceExamples.jsx'),'utf8');
 for(const token of ['p.checkedOn','p.terms','p.marketScope','prices.length > limit','Previous advertised prices','p.checkedOn']) assert.ok(ui.includes(token),token);
 const copy=fs.readFileSync(path.join(root,'src/content/editorial.js'),'utf8');
 assert.match(copy,/dated plan example may appear for research/);
 assert.match(copy,/U\.S\. Census Geocoder/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
const root=path.resolve(import.meta.dirname,'..');
const dir=path.join(root,'reports');
test('full nation has a usable and unique navigation manifest, not a 260-page demo',()=>{
 const qa=JSON.parse(fs.readFileSync(path.join(dir,'NATIONAL_WORKING_ROUTE_QA.json'),'utf8'));
 assert.equal(qa.status,'PASS');
 assert.equal(qa.zip,41730);
 assert.equal(qa.city,28527);
 assert.equal(qa.provider_city,10387);
 assert.equal(qa.state,55);
 assert.equal(qa.provider,14);
 assert.equal(qa.missing_source_zips.length,0);
 assert.equal(qa.invalid_provider_city_pairs.length,0);
 const text=gunzipSync(fs.readFileSync(path.join(dir,'NATIONAL_WORKING_ROUTE_INVENTORY.jsonl.gz'))).toString('utf8');
 const lines=text.trimEnd().split('\n');
 assert.equal(lines.length,qa.all);
 const paths=new Set();
 const kinds={};
 for(const line of lines){
   const row=JSON.parse(line);
   assert.ok(row.path.startsWith('/'));
   assert.equal(paths.has(row.path),false,row.path);
   paths.add(row.path);
   kinds[row.kind]=(kinds[row.kind]||0)+1;
 }
 assert.equal(paths.size,80736);
 assert.equal(kinds.zip,41730);
 assert.equal(kinds.provider_city,10387);
 assert.ok(paths.has('/providers/spectrum'));
 assert.ok(paths.has('/internet/tx/houston/spectrum'));
 assert.ok(paths.has('/internet/il/champaign/att'));
 assert.ok(!paths.has('/internet/xx/nonexistent/spectrum'));
});

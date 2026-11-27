import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'../public/data/offers');
const read=x=>JSON.parse(fs.readFileSync(path.join(root,x),'utf8'));

test('archived Internet4All price catalog and zipped market bridge are populated',()=>{
 const audit=read('COMPILE_AUDIT.json'),catalog=read('internet4all-catalog.json');
 assert.equal(audit.prefixes,893);
 assert.equal(audit.zip_markets,32931);
 assert.ok(audit.catalog_providers>=28);
 assert.ok(audit.catalog_plans>=117);
 assert.ok(catalog.providers.spectrum.plans.length>0);
 const m=read('by-prefix/452.json').markets['45240'];
 assert.ok(m.offers.find(p=>p.catalog_provider_id==='spectrum'));
 assert.ok(m.offers.every(p=>p.historical_only===true&&p.fcc_zip_geography_only===true));
});

test('all ZIP-shard price IDs resolve to catalog and no compensation/private rankings leak',()=>{
 const catalog=read('internet4all-catalog.json').providers;
 let shardCount=0;
 for(const name of fs.readdirSync(path.join(root,'by-prefix'))){
   const obj=read(`by-prefix/${name}`);
   for(const [zip,market] of Object.entries(obj.markets)){
     assert.match(zip,/^[0-9]{5}$/);
     for(const rec of market.offers){
       const provider=catalog[rec.catalog_provider_id];
       assert.ok(provider,`Catalog provider not found: ${rec.catalog_provider_id}`);
       const planIds=new Set(provider.plans.map(p=>p.plan_id));
       for(const id of rec.plan_ids)assert.ok(planIds.has(id),`Missing ${id} for ${zip}`);
       assert.equal(rec.historical_only,true);
       for(const field of Object.keys(rec))assert.ok(!/commission|payout|margin|score|internal|customer/i.test(field),field);
     }
   }
   shardCount++;
 }
 assert.equal(shardCount,893);
});

test('public offers have no carrier order URL and retain archived price provenance',()=>{
 const catalog=read('internet4all-catalog.json');
 assert.deepEqual(Object.keys(catalog).sort(),['providers','schema','sources']);
 for(const provider of Object.values(catalog.providers)){
  assert.ok(provider.recorded);
  for(const plan of provider.plans){
    assert.equal(typeof plan.price_monthly,'number');
    assert.ok(!('order_url' in plan) && !('checkout' in plan));
    for(const field of Object.keys(plan))assert.ok(!/commission|payout|margin|score|internal/i.test(field),field);
  }
 }
});

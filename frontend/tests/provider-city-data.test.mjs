import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const data=path.resolve(import.meta.dirname,'../public/data');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const brands=read('providers/consumer-brands.json').brands;
const registry=read('providers/registry.json').providers;
const marketIndex=read('providers/market-zip-index.json').providers;
const manifest=read('provider-cities/manifest.json');
const ids=Object.values(brands).flatMap(b=>b.operator_ids);
// Build immutable membership sets once instead of rebuilding a nationwide ZIP list for each city/brand pair.
const operatorZipSets=new Map(ids.map(id=>[id,new Set(marketIndex[id]?.zips||[])]));

test('explicit consumer brand mapping has valid, non-duplicated original operator IDs',()=>{
 assert.equal(new Set(ids).size,ids.length);
 ids.forEach(id=>{assert.ok(registry[id]);assert.ok(marketIndex[id]);});
 assert.equal(registry['0006945950'].name,'T-Mobile');
});

test('nationwide provider-city routes match documented source ZIP lists',()=>{
 let counted=0;let indexable=0;const paths=new Set();const states=new Set();
 for(const [st] of Object.entries(manifest.by_state)){
   const shard=read(`provider-cities/${st}.json`);states.add(st);
   assert.equal(shard.schema,'fin.provider-city-shard.v1');
   const cityOriginals=read(`overviews/cities_by_state/${st}.json`).cities;
   for(const [slug,c] of Object.entries(shard.cities)){
     const orig=cityOriginals[slug];assert.ok(orig);
     const cityZips=new Set(orig.zips.map(z=>z.zip));
     for(const [brand,r] of Object.entries(c.brands)){
       counted++;if(r.index_candidate)indexable++;
       const route=`/internet/${st.toLowerCase()}/${slug}/${brand}`;
       assert.ok(!paths.has(route));paths.add(route);
       assert.equal(r.brand_id,brand);assert.equal(r.state,st);assert.equal(r.city_slug,slug);
       assert.equal(r.reported_zip_count,r.reported_zips.length);
       assert.ok(r.reported_zip_count>=2);
       assert.ok(r.technologies.some(t=>t!=='satellite'));
       const sources=r.operator_ids.map(id=>{assert.ok(marketIndex[id],`Missing operator ${id}`);return operatorZipSets.get(id)||new Set(marketIndex[id].zips);});
       for(const zip of r.reported_zips){assert.ok(cityZips.has(zip),`Not in city: ${route}, ${zip}`);assert.ok(sources.some(source=>source.has(zip)),`No source: ${route}, ${zip}`);}
       for(const alt of r.alternatives){assert.ok(c.brands[alt.brand_id],`Alternative route absent: ${route}, ${alt.brand_id}`);}
       const d=r.local_zip_difference;
       if(d){assert.ok(r.reported_zips.includes(d.higher_zip));assert.ok(r.reported_zips.includes(d.lower_zip));assert.ok(d.higher_pct>d.lower_pct);assert.ok(d.difference_points>=15);}
     }
   }
 }
 assert.equal(states.size,55);assert.equal(counted,manifest.valid_pairs);assert.equal(indexable,manifest.index_candidates);assert.equal(counted,10387);
});

test('national examples resolve to source-backed and correctly identified brands',()=>{
 const checks=[['TX','houston','att'],['TX','houston','spectrum'],['IL','champaign','att'],['CA','los-angeles','spectrum']];
 for(const [st,city,brand] of checks){const c=read(`provider-cities/${st}.json`).cities[city];assert.ok(c);const p=c.brands[brand];assert.ok(p);assert.ok(p.reported_zip_count>=2);assert.equal(p.brand_id,brand);}
});

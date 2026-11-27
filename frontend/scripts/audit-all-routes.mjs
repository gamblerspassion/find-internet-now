#!/usr/bin/env node
/** Verify every nationwide *working navigation route* against the original data.
 * No SEO approval, synthetic pages, generated pricing, or sample-only shortcut.
 * Each line in the output manifest can be served using the existing SSR handler.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGzip } from 'node:zlib';
import { pipeline } from 'node:stream/promises';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public','data');
const out=process.env.FIN_ROUTE_AUDIT_DIR || path.join(root,'reports');
fs.mkdirSync(out,{recursive:true});
const read=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const fail=[];
const pages=new Map();
const summary={status:'PASS',zip:0,city:0,state:0,provider_city:0,provider:0,static:0,research:0,all:0,duplicates:0,missing_source_zips:[],invalid_provider_city_pairs:[],source_market_shards:0,brand_profiles:0,offers_active_files:0};
const add=(p,kind,detail)=>{if(pages.has(p)){summary.duplicates++;fail.push(`Duplicate route ${p}`)}else pages.set(p,{path:p,kind,...detail})};
const lookup=read('lookup/locations.json').zips;
const lookupByZip=new Map(lookup.map(z=>[z.zip,z]));
const marketZips=new Set();
for(const f of fs.readdirSync(path.join(data,'markets')).filter(n=>/^\d{3}\.json$/.test(n)).sort()) {
  const shard=read('markets/'+f);summary.source_market_shards++;
  if(shard.schema!=='signal.market-shard.v1.2')fail.push(`Unsupported market schema ${f}`);
  for(const [zip,market] of Object.entries(shard.markets||{})) {
    if(marketZips.has(zip))fail.push(`Duplicate market: ${zip}`);
    marketZips.add(zip);
    if(!/^\d{5}$/.test(zip)||zip.slice(0,3)!==f.slice(0,3))fail.push(`Misplaced ZIP: ${zip}`);
    if(!lookupByZip.has(zip))fail.push(`Market missing lookup: ${zip}`);
  }
}
for(const z of lookup){
  if(!marketZips.has(z.zip))summary.missing_source_zips.push(z.zip);
  add('/zip/'+z.zip,'zip',{zip:z.zip,state:z.state}); summary.zip++;
}
const brands=read('providers/consumer-brands.json').brands;
summary.brand_profiles=Object.keys(brands).length;
const brandOperator=new Set(Object.values(brands).flatMap(b=>b.operator_ids));
const providerIndex=read('providers/market-zip-index.json').providers;
// Reuse brand network ZIP sets across every city. Previously this script
// reconstructed nationwide sets for each provider-city pair (~10k times).
const supportedByBrand=new Map(Object.entries(brands).map(([id,info])=>
  [id,new Set(info.operator_ids.flatMap(op=>providerIndex[op]?.zips||[]))]));
const providerRegistry=read('providers/registry.json').providers;
for(const [brand,info] of Object.entries(brands)){
  for(const op of info.operator_ids){if(!providerIndex[op]||!providerRegistry[op])fail.push(`Unresolved brand mapping ${brand}:${op}`)}
  const supported=info.operator_ids.some(op=>(providerIndex[op]?.zips||[]).length>0);
  if(supported){add('/providers/'+brand,'provider',{brand});summary.provider++}
}
const citiesByState=new Map();
const states=fs.readdirSync(path.join(data,'overviews/states')).filter(x=>/^[A-Z]{2}\.json$/.test(x)).sort();
for(const file of states){
  const st=file.slice(0,2);
  add('/internet/'+st.toLowerCase(),'state',{state:st});summary.state++;
  const payload=read(`overviews/cities_by_state/${file}`);
  const cities=payload.cities||{};citiesByState.set(st,cities);
  for(const [slug,city] of Object.entries(cities)){
    if(!/^[a-z0-9-]+$/.test(slug))fail.push(`Invalid city slug ${st}/${slug}`);
    const route=`/internet/${st.toLowerCase()}/${slug}`;
    add(route,'city',{state:st,city:slug,city_zip_count:city.zips?.length||0});summary.city++;
    for(const z of city.zips||[])if(!lookupByZip.has(z.zip))fail.push(`Unknown city ZIP ${route}:${z.zip}`);
  }
}
for(const st of states.map(x=>x.slice(0,2))){
  const shard=read(`provider-cities/${st}.json`);
  const cities=citiesByState.get(st);
  for(const [slug,record] of Object.entries(shard.cities||{})) {
    const city=cities[slug];
    if(!city){summary.invalid_provider_city_pairs.push(`${st}/${slug}`);continue;}
    const set=new Set(city.zips.map(z=>z.zip));
    for(const [brand,r] of Object.entries(record.brands||{})) {
      const url=`/internet/${st.toLowerCase()}/${slug}/${brand}`;
      if(!brands[brand])fail.push(`Unrecognized consumer brand ${url}`);
      if(r.brand_id!==brand||r.state!==st||r.city_slug!==slug)fail.push(`Broken provider-city identity ${url}`);
      if(!Array.isArray(r.reported_zips)||r.reported_zips.length<2||r.reported_zip_count!==r.reported_zips.length)fail.push(`Incomplete provider-city page ${url}`);
      const supported=supportedByBrand.get(brand)||new Set();
      for(const z of r.reported_zips||[])if(!set.has(z)||!supported.has(z))fail.push(`Unsupported provider-city ZIP ${url} -> ${z}`);
      add(url,'provider_city',{state:st,city:slug,brand,zip_count:r.reported_zip_count});summary.provider_city++;
    }
  }
}
const fixed=['/','/find','/explore','/providers','/compare','/research','/technology','/about','/how-it-works','/methodology','/contact','/privacy','/terms','/technology/fiber','/technology/cable','/technology/fixed-wireless','/technology/dsl','/technology/satellite'];
for(const p of fixed){add(p,'static',{});summary.static++}
const articles=read('research/index.json').articles||[];
for(const article of articles){
  if(!article.slug||!/^[a-z0-9-]+$/.test(article.slug))fail.push(`Invalid research route ${article.slug}`);
  add('/research/'+article.slug,'research',{slug:article.slug});summary.research++;
}
summary.all=pages.size;
summary.missing_source_zips=summary.missing_source_zips.slice(0,100);
summary.failures=fail.slice(0,60);
summary.status=fail.length===0 && summary.missing_source_zips.length===0 && summary.duplicates===0 && summary.source_market_shards===918 && summary.zip===41730 && summary.state===55 && summary.city===28527 && summary.provider_city===10387 ? 'PASS' : 'FAIL';
summary.offer_feed='not present — service request only';
summary.source_release='national source included; browser HTML and retailer checkout require separate runtime verification';
const destination=path.join(out,'NATIONAL_WORKING_ROUTE_INVENTORY.jsonl.gz');
await pipeline((await import('node:stream')).Readable.from([...pages.values()].sort((a,b)=>a.path.localeCompare(b.path)).map(x=>JSON.stringify(x)+'\n')),createGzip({level:9}),fs.createWriteStream(destination));
fs.writeFileSync(path.join(out,'NATIONAL_WORKING_ROUTE_QA.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify({status:summary.status,zip:summary.zip,city:summary.city,provider_city:summary.provider_city,provider:summary.provider,states:summary.state,static:summary.static,research:summary.research,total:summary.all,errors:fail.length,manifest:destination},null,2));
if(summary.status!=='PASS')process.exitCode=1;

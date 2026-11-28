import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../workers/fin-site-data/index.js';
const data=path.resolve(import.meta.dirname,'../public/data');
const prefix='site/fin-data/releases/FIN-2026-11-15-NATIONAL-SHOPPING/data';
const makeEnv={FIN_SITE_RELEASE_PREFIX:prefix,FIN_SITE_R2:{get:async()=>({httpEtag:'"fake-etag"',body:null})}};
const req=(pathname,method='HEAD')=>new Request('https://data.example.test/data/'+pathname,{method});

test('worker supports every published national JSON and CSV data path',async()=>{
 let count=0;
 for(const cat of fs.readdirSync(data)){
  const root=path.join(data,cat);if(!fs.statSync(root).isDirectory())continue;
  const walk=(dir)=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(dir,d.name)):[path.join(dir,d.name)]);
  for(const filename of walk(root)){
   if(!/\.(json|csv)$/.test(filename))continue;
   const rel=path.relative(data,filename).replaceAll('\\','/');
   const response=await worker.fetch(req(rel),makeEnv);
   assert.equal(response.status,200,`Worker refused public release object ${rel}`);
   assert.equal(response.headers.get('content-encoding'),'gzip');
   assert.ok(response.headers.get('content-type').includes(filename.endsWith('.csv')?'text/csv':'application/json'));
   count++;
  }
 }
 const packagedFamilies = new Set([...fs.readFileSync(path.resolve(import.meta.dirname,'../scripts/prepare-public-r2-release.py'),'utf8').match(/^INCLUDE=\{([^}]+)\}/m)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]));
 const inventory = [...packagedFamilies].filter(cat=>fs.existsSync(path.join(data,cat))).flatMap(cat=>fs.readdirSync(path.join(data,cat),{recursive:true}).filter(f=>/\.(json|csv)$/.test(f)&&fs.statSync(path.join(data,cat,f)).isFile()));
 assert.equal(count,inventory.length,'Every packaged data object must be served by the Worker');
 assert.ok(count>11000,'National package must not silently lose source families');
});

test('worker rejects private paths, path traversal, missing bucket, writes',async()=>{
 const disallowed=['../../secrets.json','private/sales.json','markets/00.json','markets/xxx.json','provider-cities/ZZZ.json','providers/internal.json','local-shopping/ZZZ.json','local-shopping/ak.json','local-shopping/AK/private.json'];
 for(const p of disallowed){const r=await worker.fetch(req(p),makeEnv);assert.equal(r.status,404,p);}
 assert.equal((await worker.fetch(req('markets/770.json','POST'),makeEnv)).status,405);
 assert.equal((await worker.fetch(req('markets/770.json'),{})).status,503);
});

test('worker caches public immutable data so repeated page views avoid R2 reads',async()=>{
 const old=globalThis.caches;
 const store=new Map();let reads=0;let pending=[];
 globalThis.caches={default:{
   match:async key=>store.has(key.url)?store.get(key.url).clone():undefined,
   put:async(key,response)=>{store.set(key.url,response.clone());}
 }};
 try{
  const env={FIN_SITE_RELEASE_PREFIX:prefix,FIN_SITE_R2:{get:async()=>{reads++;return{httpEtag:'"versioned"',body:new TextEncoder().encode('{"ok":true}')}}}};
  const ctx={waitUntil:p=>pending.push(p)};
  let one=await worker.fetch(req('markets/770.json','GET'),env,ctx);
  assert.equal(one.status,200);
  assert.equal((await one.text()).includes('ok'),true);
  await Promise.all(pending);pending=[];
  const two=await worker.fetch(new Request('https://data.example.test/data/markets/770.json?unused=1'),env,ctx);
  assert.equal(two.status,200);
  assert.equal(reads,1);
  assert.equal((await two.text()).includes('ok'),true);
  const head=await worker.fetch(req('markets/770.json','HEAD'),env,ctx);
  assert.equal(head.status,200);
  assert.equal(await head.text(),'');
  assert.equal(reads,1);
 }finally{globalThis.caches=old;}
});

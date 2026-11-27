import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {handler} from '../../netlify/functions/location-resolve.mjs';
const address='4600 Silver Hill Rd, Washington, DC 20233';
const event=(value=address)=>({httpMethod:'POST',headers:{origin:'https://findinternetnow.com',host:'findinternetnow.com'},body:JSON.stringify({address:value})});
const parse=async e=>{const r=await handler(e);return {code:r.statusCode,body:JSON.parse(r.body),headers:r.headers};};
test('invalid HTTP, origin and incomplete address are rejected',async()=>{
 assert.equal((await parse({...event(),httpMethod:'GET'})).code,405);
 assert.equal((await parse(event('123'))).code,400);
 assert.equal((await parse(event('123 Main St\nCC: malicious'))).code,400);
 assert.equal((await parse({...event(),headers:{origin:'https://example.com',host:'findinternetnow.com'}})).code,403);
 assert.equal((await parse({...event(),body:'{'})).code,400);
});
test('Census geocoder returns ZIP, state, Census block and approximate coordinate without street details',async()=>{
 const old=globalThis.fetch;const oldEnv=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;let upstream;
 try{
  globalThis.fetch=async(url,opts)=>{upstream=String(url);return{ok:true,json:async()=>({result:{addressMatches:[{addressComponents:{zip:'20233',state:'DC'},coordinates:{x:-76.927,y:38.846},matchedAddress:address,geographies:{'Census Blocks':[{GEOID:'110010001001001'}]}}]}})}};
  const r=await parse(event());assert.equal(r.code,200);assert.equal(r.body.status,'zip_matched');assert.equal(r.body.zip,'20233');assert.equal(r.body.precision,'census_block');assert.equal(r.body.state,'DC');assert.equal(r.body.census_block,'110010001001001');
  assert.match(upstream,/geocoding\.geo\.census\.gov/);assert.doesNotMatch(JSON.stringify(r.body),/Silver Hill|qualified|orderable/i);assert.match(r.headers['Cache-Control'],/no-store/);
 }finally{globalThis.fetch=old;if(oldEnv===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=oldEnv;}
});
test('original indexed-address API is preferred when configured, and returns safe provider evidence',async()=>{
 const old=globalThis.fetch;const oldEnv=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;process.env.FIN_INTERNET4ALL_ADDRESS_API_URL='https://api.internet-4-all.com/api/providers';
 try{
  globalThis.fetch=async()=>({ok:true,json:async()=>({zip:'20233',resolution:'H3_CELL',providers:[{provider:'Example Fiber',technology:'fiber',max_mbps:1000,internal_note:'do not expose',address:'private'}]})});
  const r=await parse(event());assert.equal(r.code,200);assert.equal(r.body.source,'internet4all_indexed_fcc');assert.equal(r.body.precision,'fcc_h3');assert.equal(r.body.zip,'20233');assert.equal(r.body.candidates[0].name,'Example Fiber');assert.doesNotMatch(JSON.stringify(r.body),/internal_note|private/i);
 }finally{globalThis.fetch=old;if(oldEnv===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=oldEnv;}
});
test('V7-style ZIP fallback remains useful if geocoder is down; unknown geography asks for location',async()=>{
 const old=globalThis.fetch;const oldEnv=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;
 try{
  globalThis.fetch=async()=>{throw new Error('offline');};
  const r=await parse(event());assert.equal(r.code,200);assert.equal(r.body.source,'entered_zip_fallback');assert.equal(r.body.zip,'20233');
  const r2=await parse(event('123 Example Road, Unknown City, OH'));assert.equal(r2.code,503);
  globalThis.fetch=async()=>({ok:true,json:async()=>({result:{addressMatches:[]}})});
  assert.equal((await parse(event('123 Example Road, Unknown City, OH'))).body.status,'not_found');
 }finally{globalThis.fetch=old;if(oldEnv===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=oldEnv;}
});
test('React search connects V9 evidence, ZIP fallback and multi-step online request dialog',()=>{
 const root=path.resolve(import.meta.dirname,'..');
 const location=fs.readFileSync(path.join(root,'src/components/search/LocationSearch.jsx'),'utf8');
 const adapter=fs.readFileSync(path.join(root,'src/data/adapters/lookupAdapter.ts'),'utf8');
 const dialog=fs.readFileSync(path.join(root,'src/components/checkout/OnlineRequestDialog.jsx'),'utf8');
 assert.match(location,/resolveAddressToZip\(q\)/);assert.match(location,/addressEvidence/);
 assert.match(adapter,/zipFallback/);assert.match(adapter,/sameState/);assert.match(adapter,/addressEvidence/);
 assert.match(dialog,/request-step-provider/);assert.match(dialog,/request-step-person/);assert.match(dialog,/request-step-confirm/);
});

test('indexed service must provide its own ZIP; typed ZIP cannot upgrade precision',async()=>{
 const old=globalThis.fetch;const oldEnv=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;process.env.FIN_INTERNET4ALL_ADDRESS_API_URL='https://api.internet-4-all.com/api/providers';
 try{
  globalThis.fetch=async(url)=>String(url).includes('api.internet-4-all.com')?{ok:true,json:async()=>({resolution:'H3_CELL',providers:[{provider:'Example Fiber',technology:'fiber'}]})}:{ok:true,json:async()=>({result:{addressMatches:[]}})};
  const r=await parse(event());assert.equal(r.body.source,'entered_zip_fallback');assert.notEqual(r.body.precision,'fcc_h3');assert.ok(!r.body.candidates?.length);
 }finally{globalThis.fetch=old;if(oldEnv===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=oldEnv;}
});

test('indexed coverage and independent Census street point retain separate precision and no address echo',async()=>{
 const old=globalThis.fetch, env=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;process.env.FIN_INTERNET4ALL_ADDRESS_API_URL='https://example.test/index';
 try{globalThis.fetch=async u=>String(u).includes('example.test')?{ok:true,json:async()=>({zip:'20233',resolution:'H3_CELL',providers:[]})}:{ok:true,json:async()=>({result:{addressMatches:[{addressComponents:{zip:'20233',state:'DC'},coordinates:{x:-76.927,y:38.846}}]}})};
 const r=await parse(event());assert.equal(r.body.precision,'fcc_h3');assert.equal(r.body.streetMapSource,'census_address_range');assert.deepEqual(r.body.center,[-76.927,38.846]);assert.doesNotMatch(JSON.stringify(r.body),/Silver Hill/);
 }finally{globalThis.fetch=old;if(env===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=env;}
});
test('ambiguous street matches are not presented as a street pin',async()=>{
 const old=globalThis.fetch,env=process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;
 try{globalThis.fetch=async()=>({ok:true,json:async()=>({result:{addressMatches:[{addressComponents:{zip:'20233',state:'DC'},coordinates:{x:-76.927,y:38.846}},{addressComponents:{zip:'20233',state:'DC'},coordinates:{x:-76.88,y:38.84}}]}})});
 const r=await parse(event());assert.equal(r.body.zip,'20233');assert.equal(r.body.center,undefined);assert.equal(r.body.streetMapSource,undefined);
 }finally{globalThis.fetch=old;if(env===undefined)delete process.env.FIN_INTERNET4ALL_ADDRESS_API_URL;else process.env.FIN_INTERNET4ALL_ADDRESS_API_URL=env;}
});

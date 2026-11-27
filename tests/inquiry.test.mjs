import {resetLeadDedupForTests} from '../netlify/functions/lead-dedup.mjs';
import { handler } from '../netlify/functions/internet-inquiry.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const valid={name:'Real Customer',email:'person@example.org',phone:'5135550199',street:'123 Test Street',zip:'45240',provider:'T-Mobile Home Internet',consent:true};
const event=(v=valid,headers={origin:'https://findinternetnow.com',host:'findinternetnow.com'})=>({httpMethod:'POST',body:JSON.stringify(v),headers});
test('inquiry preserves original form validation and uses acknowledged Google Sheets delivery',async()=>{
 const keys=['FIN_INTERNET4ALL_WEBHOOK_URL','INTERNET4ALL_LEAD_WEBHOOK_URL','PUBLIC_LEAD_WEBHOOK_URL'];const env=Object.fromEntries(keys.map(k=>[k,process.env[k]]));const old=globalThis.fetch;
 try{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='not-a-url';
  assert.equal((await handler(event())).statusCode,503);
  assert.equal((await handler(event({...valid,consent:false}))).statusCode,400);
  assert.equal((await handler(event(valid,{origin:'https://evil.tld',host:'findinternetnow.com'}))).statusCode,403);
  assert.equal((await handler({httpMethod:'GET',headers:{}})).statusCode,405);
  assert.equal((await handler(event({...valid,zip:'12'}))).statusCode,400);
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/TEST/exec';let delivered;
  globalThis.fetch=async(url,opts)=>{delivered=JSON.parse(opts.body);return {ok:true,text:async()=>'{"status":"success","row":3}'}};
  const r=await handler(event());assert.equal(r.statusCode,202);assert.equal(JSON.parse(r.body).status,'received');assert.equal(delivered.provider,valid.provider);assert.equal(delivered.zip,valid.zip);assert.equal(delivered.form_type,'contact');
  resetLeadDedupForTests();globalThis.fetch=async()=>({ok:false,status:500,text:async()=>''});assert.equal((await handler(event())).statusCode,503);
  globalThis.fetch=async()=>{throw Error('simulated timeout')};assert.equal((await handler(event())).statusCode,503);
 }finally{globalThis.fetch=old;for(const k of keys){if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}}
});

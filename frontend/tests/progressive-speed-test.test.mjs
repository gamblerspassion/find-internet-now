import test from 'node:test';
import assert from 'node:assert/strict';
import {runProgressiveSpeedTest,PROGRESSIVE_MAX_BYTES} from '../src/content/progressiveSpeedTest.mjs';
test('progressive measurement uses actual bytes, phases, sample readings and bounded requests',async()=>{
 let time=0;const phases=[],samples=[],progress=[],calls=[];
 const fetcher=async(url,opts)=>{const u=new URL(url);const size=Number(u.searchParams.get('bytes'));calls.push({path:u.pathname,size,body:opts.body?.byteLength});time+=size?1500:20;return new Response(u.pathname==='/__up'?new Uint8Array(0):new Uint8Array(size),{headers:{'content-type':'application/octet-stream'}});};
 const r=await runProgressiveSpeedTest({fetcher,clock:()=>time,pause:async ms=>{time+=ms;},onStage:x=>phases.push(x),onSample:x=>samples.push(x),onProgress:x=>progress.push(x)});
 assert.equal(r.httpMs,20);assert.equal(r.httpVariationMs,0);assert.equal(r.download,1000000*8/(1500*1000));assert.equal(r.upload,500000*8/(1500*1000));assert.equal(progress.at(-1),1);
 assert.ok(r.downloadBytes+r.uploadBytes<=PROGRESSIVE_MAX_BYTES);assert.ok(phases.includes('Download')&&phases.includes('Upload')&&phases.includes('Response variation'));assert.ok(samples.some(x=>x.kind==='upload'));assert.ok(calls.filter(x=>x.path==='/__up').every(x=>x.body===x.size));
});
test('failed or truncated samples reject instead of inventing results',async()=>{
 let t=0;await assert.rejects(runProgressiveSpeedTest({clock:()=>++t,pause:async()=>{},fetcher:async()=>new Response('failure',{status:503})}),/server unavailable/);
 await assert.rejects(runProgressiveSpeedTest({clock:()=>++t,pause:async()=>{},fetcher:async()=>new Response(new Uint8Array(0),{headers:{'content-type':'application/octet-stream'}})}),/Incomplete transfer/);
});

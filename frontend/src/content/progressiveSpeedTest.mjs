/** Progressive, bounded measurement. Unlike the legacy I4A fallback, no guessed samples. */
import {measuredMbps} from './consumerTools.mjs';
const CDN='https://speed.cloudflare.com';
const DL=[100000,1000000,5000000,10000000,25000000,35000000];
const UL=[100000,500000,1000000,2000000,3000000,5000000,8000000,10000000];
export const PROGRESSIVE_MAX_BYTES=[...DL,...UL].reduce((a,b)=>a+b,0);
const median=a=>{const s=[...a].sort((x,y)=>x-y),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2;};
function wait(ms,signal){return new Promise((resolve,reject)=>{if(signal?.aborted){reject(signal.reason);return;}const done=()=>{signal?.removeEventListener('abort',abort);resolve();};const t=setTimeout(done,ms);const abort=()=>{clearTimeout(t);signal?.removeEventListener('abort',abort);reject(signal.reason);};signal?.addEventListener('abort',abort,{once:true});});}
export async function runProgressiveSpeedTest({fetcher=fetch,clock=()=>performance.now(),signal,onStage=()=>{},onSample=()=>{},onProgress=()=>{},pause=wait,random=globalThis.crypto,base=CDN}={}){
 let completed=0;const total=7+DL.length+UL.length+6;
 const req=async(path,opts={})=>{signal?.throwIfAborted();const r=await fetcher(base+path,{cache:'no-store',credentials:'omit',mode:'cors',redirect:'error',signal,...opts});if(!r.ok)throw Error('Measurement server unavailable ('+r.status+')');return r;};
 const progress=f=>onProgress(Math.min(.99,(completed+Math.min(1,f))/total));
 const phase=async(kind,min,work)=>{onStage(kind);const start=clock();const value=await work();const remaining=min-(clock()-start);if(remaining>0){onStage(kind+' · sample complete');await pause(remaining,signal);}signal?.throwIfAborted();return value;};
 const latency=async(rounds,kind)=>{const a=[];for(let i=0;i<rounds;i++){const start=clock(),r=await req('/__down?bytes=0');await r.arrayBuffer();const ms=clock()-start;if(!(ms>0))throw Error('Invalid response timing');a.push(ms);onSample({kind,value:ms});completed++;progress(0);}return a;};
 const throughput=async(kind,sizes)=>{const rates=[];let bytes=0;for(let i=0;i<sizes.length;i++){const size=sizes[i];let actual=0;let start;if(kind==='Download'){
  start=clock();const r=await req('/__down?bytes='+size);
  if(!r.headers.get('content-type')?.includes('application/octet-stream'))throw Error('Unexpected download response');
  const reader=r.body?.getReader();if(reader){try{for(;;){const {done,value}=await reader.read();if(done)break;actual+=value.byteLength;const rate=measuredMbps(actual,clock()-start);if(rate!==null)onSample({kind:'download',value:rate});progress(actual/size);}}finally{reader.releaseLock();}}else actual=(await r.arrayBuffer()).byteLength;
 }else{
  const data=new Uint8Array(size);for(let j=0;j<size;j+=65536)random.getRandomValues(data.subarray(j,j+65536));start=clock();
  const r=await req('/__up?bytes='+size,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:data});await r.arrayBuffer();actual=size;
 }
 if(actual!==size)throw Error('Incomplete transfer');const ms=clock()-start,rate=measuredMbps(actual,ms);if(rate===null)throw Error('Invalid measurement');
 bytes+=actual;if(i>0)rates.push(rate);onSample({kind:kind.toLowerCase(),value:rate});completed++;progress(0);
 // End the ramp after a sufficiently long sample instead of sending needless large transfers.
 if(i>=1&&ms>=1400){completed+=sizes.length-i-1;progress(0);break;}
 }if(!rates.length)throw Error('No valid measured samples');return {rate:median(rates.slice(-3)),bytes};};
 const pings=await phase('Response time',1300,()=>latency(7,'latency'));
 const dl=await phase('Download',5000,()=>throughput('Download',DL));
 const ul=await phase('Upload',5000,()=>throughput('Upload',UL));
 const variation=await phase('Response variation',1300,()=>latency(6,'latency'));
 const httpVariationMs=variation.slice(1).reduce((a,x,i)=>a+Math.abs(x-variation[i]),0)/(variation.length-1);
 onProgress(1);
 return {download:dl.rate,upload:ul.rate,httpMs:median(pings.slice(1)),httpVariationMs,downloadBytes:dl.bytes,uploadBytes:ul.bytes,endpoint:'Cloudflare edge'};
}

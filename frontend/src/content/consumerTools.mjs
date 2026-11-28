export const TOOL_PAGES=Object.freeze({
 '/internet-speed-test':{title:'Internet Speed Test',description:'Test your internet and WiFi speed. Measure download, upload and HTTP response time, then compare internet options for your home.'},
 '/internet-speed-calculator':{title:'Internet Speed Calculator',description:'Estimate download and upload bandwidth for simultaneous streaming, calls, gaming and other household activities.'},
 '/internet-cost-calculator':{title:'Internet Cost Calculator',description:'Compare first-year and ongoing internet bills including promotional periods, equipment and installation.'},
 '/internet-plan-comparison':{title:'Internet Plan Comparison Tool',description:'Filter sourced published internet plan examples by budget, speed and connection type.'}
});
export const TOOL_PATHS=Object.keys(TOOL_PAGES);
// Transparent planning assumptions, not provider guarantees. Simultaneous device counts, not total connected devices.
export const ACTIVITIES=[['Browsing / email',3,1],['HD streaming',5,1],['4K streaming',25,2],['Video calls / remote work',5,5],['Online gaming (not downloads)',5,3],['Cloud backup / large uploads',10,20]];
export function bandwidthEstimate(counts){if(!Array.isArray(counts)||counts.length!==ACTIVITIES.length||counts.some(n=>!Number.isInteger(n)||n<0||n>50))return null;const raw=ACTIVITIES.reduce((a,x,i)=>[a[0]+x[1]*counts[i],a[1]+x[2]*counts[i]],[0,0]);return {down:Math.ceil(raw[0]*1.25),up:Math.ceil(raw[1]*1.25),devices:counts.reduce((a,b)=>a+b,0)};}
export function annualCost({intro,regular,months,equipment,fees,credit}){if([intro,regular,months,equipment,fees,credit].some(n=>!Number.isFinite(n)||n<0)||!Number.isInteger(months)||months>12)return null;const gross=intro*months+regular*(12-months)+equipment*12+fees;if(credit>gross)return null;return {yearOne:Math.round((gross-credit)*100)/100,ongoingMonthly:Math.round((regular+equipment)*100)/100,yearTwo:Math.round((regular+equipment)*1200)/100};}
export const measuredMbps=(bytes,ms)=>Number.isFinite(bytes)&&bytes>0&&Number.isFinite(ms)&&ms>0?bytes*8/(ms*1000):null;
export function filteredPlans(plans,{budget=0,down=0,connection='all',sort='price'}={}){return plans.filter(p=>Number.isFinite(p.priceMonthly)&&p.priceMonthly>0&&(!budget||p.priceMonthly<=budget)&&(!down||p.downloadMbps>=down)&&(connection==='all'||p.connection===connection)).sort((a,b)=>sort==='speed'?(b.downloadMbps||0)-(a.downloadMbps||0)||a.priceMonthly-b.priceMonthly:a.priceMonthly-b.priceMonthly||(b.downloadMbps||0)-(a.downloadMbps||0));}
// Piecewise speedometer scale; values and tick positions use the same mapping.
export const SPEED_GAUGE_MARKS=Object.freeze([0,10,25,50,100,250,500,1000,2000,5000]);
export function speedGaugeFraction(value){if(!Number.isFinite(value)||value<=0)return 0;const marks=SPEED_GAUGE_MARKS,last=marks.length-1;for(let i=1;i<=last;i++){if(value<=marks[i])return (i-1+(value-marks[i-1])/(marks[i]-marks[i-1]))/last;}return 1;}
// Bounded same-origin measurement. Probe once, then extend fast transfers using parallel
// independently acknowledged requests. No fabricated fallback, latency subtraction or extrapolation.
const DOWNLOAD_SIZE=3*1024*1024, UPLOAD_PROBE_SIZE=512*1024, UPLOAD_SIZE=3*1024*1024;
export const SPEED_TEST_MAX_BYTES=DOWNLOAD_SIZE*9+UPLOAD_PROBE_SIZE+UPLOAD_SIZE*8;
function batchCount(ms){return ms<200?8:ms<450?4:0;}
export async function runSpeedMeasurement({fetcher=fetch,clock=()=>performance.now(),signal,random=globalThis.crypto,onStage=()=>{},onSample=()=>{}}={}){
 const endpoint='/api/speed-measurement',controller=new AbortController();
 const abort=()=>controller.abort(signal?.reason);
 if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 const req=async(url,opts={})=>{const r=await fetcher(url,{...opts,cache:'no-store',signal:controller.signal,credentials:'same-origin',redirect:'error'});if(!r.ok)throw Error('Measurement endpoint unavailable');return r;};
 try {
 const now=()=>clock(),times=[];onStage('HTTP response time');
 for(let i=0;i<3;i++){const start=now(),r=await req(endpoint+'?mode=ping');if(await r.text()!=='pong')throw Error('Unexpected measurement endpoint response');times.push(now()-start);}
 const downloadOne=async(suffix='')=>{const r=await req(endpoint+'?mode=download'+suffix);if(!r.headers.get('content-type')?.includes('application/octet-stream'))throw Error('Invalid download response');const data=await r.arrayBuffer();if(data.byteLength!==DOWNLOAD_SIZE)throw Error('Incomplete download');return data.byteLength;};
 const uploadPayload=size=>{const payload=new Uint8Array(size);for(let i=0;i<size;i+=65536)random.getRandomValues(payload.subarray(i,i+65536));return payload;};
 const uploadOne=async(payload,suffix='')=>{const u=await req(endpoint+'?mode=upload'+suffix,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:payload});const ack=await u.json();if(ack.bytes!==payload.byteLength)throw Error('Incomplete measurement');return ack.bytes;};
 const timeBatch=async(tasks)=>{const start=now(),counts=await Promise.all(tasks.map(task=>task())),ms=now()-start,bytes=counts.reduce((a,b)=>a+b,0),rate=measuredMbps(bytes,ms);if(rate===null)throw Error('Incomplete measurement');return {ms,bytes,rate};};
 onStage('Download');let down=await timeBatch([()=>downloadOne()]),downloadBytes=down.bytes;onSample({kind:'download',value:down.rate,provisional:true});
 const downCount=batchCount(down.ms);if(downCount){onStage('Download · extended measurement');down=await timeBatch(Array.from({length:downCount},(_,i)=>()=>downloadOne('&sample='+i)));downloadBytes+=down.bytes;}onSample({kind:'download',value:down.rate,provisional:false});
 onStage('Upload');const probe=uploadPayload(UPLOAD_PROBE_SIZE);let up=await timeBatch([()=>uploadOne(probe)]),uploadBytes=up.bytes;onSample({kind:'upload',value:up.rate,provisional:true});
 const upCount=batchCount(up.ms);if(upCount){onStage('Upload · extended measurement');const payloads=Array.from({length:upCount},()=>uploadPayload(UPLOAD_SIZE));up=await timeBatch(payloads.map((p,i)=>()=>uploadOne(p,'&size='+UPLOAD_SIZE+'&sample='+i)));uploadBytes+=up.bytes;}onSample({kind:'upload',value:up.rate,provisional:false});
 if(times.some(t=>!Number.isFinite(t)||t<=0))throw Error('Incomplete measurement');
 const httpVariationMs=(Math.abs(times[1]-times[0])+Math.abs(times[2]-times[1]))/2;
 return {download:down.rate,upload:up.rate,httpMs:[...times].sort((a,b)=>a-b)[1],httpVariationMs,downloadBytes,uploadBytes};
 } finally { controller.abort();signal?.removeEventListener('abort',abort); }
}

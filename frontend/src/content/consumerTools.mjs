export const TOOL_PAGES=Object.freeze({
 '/internet-speed-test':{title:'Internet Speed Test',description:'Measure actual download and upload throughput and HTTP response time to our test endpoint. No results are invented.'},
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
// Bounded same-origin measurement, explicitly initiated by the user. No results persist or are submitted.
export async function runSpeedMeasurement({fetcher=fetch,clock=()=>performance.now(),signal,random=globalThis.crypto,onStage=()=>{}}={}){
 const endpoint='/api/speed-measurement',size=3*1024*1024,upSize=512*1024;
 const req=async(url,opts={})=>{const r=await fetcher(url,{...opts,cache:'no-store',signal,credentials:'same-origin',redirect:'error'});if(!r.ok)throw Error('Measurement endpoint unavailable');return r;};
 const now=()=>clock();const times=[];onStage('HTTP response time');
 for(let i=0;i<3;i++){const start=now(),r=await req(endpoint+'?mode=ping');if(await r.text()!=='pong')throw Error('Unexpected measurement endpoint response');times.push(now()-start);}
 onStage('Download');const start=now(),r=await req(endpoint+'?mode=download');if(!r.headers.get('content-type')?.includes('application/octet-stream'))throw Error('Invalid download response');const data=await r.arrayBuffer(),download=measuredMbps(data.byteLength,now()-start);if(data.byteLength!==size||download===null)throw Error('Incomplete download');
 onStage('Upload');const payload=new Uint8Array(upSize);for(let i=0;i<upSize;i+=65536)random.getRandomValues(payload.subarray(i,i+65536));const upStart=now(),u=await req(endpoint+'?mode=upload',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:payload});const ack=await u.json(),upload=measuredMbps(ack.bytes,now()-upStart);if(ack.bytes!==upSize||upload===null||times.some(t=>!Number.isFinite(t)||t<=0))throw Error('Incomplete measurement');
 return {download,upload,httpMs:times.sort((a,b)=>a-b)[1],downloadBytes:size,uploadBytes:upSize};
}

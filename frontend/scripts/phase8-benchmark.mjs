/** Opt-in, dependency-free PageSpeed Insights benchmark. No site changes or submissions. */
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';
export const competitors = [
 ['BroadbandNow','home','https://broadbandnow.com/'],['BroadbandNow','city','https://broadbandnow.com/Idaho/Boise'],
 ['Allconnect','home','https://www.allconnect.com/'],['Allconnect','city','https://www.allconnect.com/local/id/boise'],['Allconnect','zip','https://www.allconnect.com/local/id/boise/zip-83704'],
 ['HighSpeedInternet','home','https://www.highspeedinternet.com/'],['HighSpeedInternet','city','https://www.highspeedinternet.com/id/boise'],
 ['InMyArea','home','https://www.inmyarea.com/'],['InMyArea','city','https://www.inmyarea.com/internet/idaho/boise'],['InMyArea','zip','https://www.inmyarea.com/internet/83704/providers']
];
export const targets = {mobile:{score:95,lcpMs:1800,tbtMs:150,cls:0.05,transferBytes:1500000,jsBytes:250000},desktop:{score:95,lcpMs:1200,tbtMs:100,cls:0.05,transferBytes:2000000,jsBytes:250000}};
export const fieldTargets={lcpMs:1800,inpMs:150,cls:0.05};
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0;
const value=n=>valid(n)?n:null;
const median=xs=>{const a=xs.filter(valid).sort((a,b)=>a-b);return a.length? (a[(a.length-1)>>1]+a[a.length>>1])/2:null;};
function norm(u){const a=new URL(u);return a.hostname.replace(/^www\./,'')+a.pathname.replace(/\/$/,'');}
export function matrix(base){
 const list=competitors.map(([site,family,url])=>({site,family,url}));
 if(base){const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw new Error('FIN base must be a publicly reachable HTTPS origin, not a private or credentialed URL.');for(const [family,path] of [['home','/'],['city','/internet/id/boise-city'],['zip','/zip/83704?lookup=1']])list.push({site:'Find Internet Now',family,url:new URL(path,u).href});}return list;
}
function field(x,scope){const m=x?.metrics||{};const lcpMs=value(m.LARGEST_CONTENTFUL_PAINT_MS?.percentile),inpMs=value(m.INTERACTION_TO_NEXT_PAINT?.percentile),clsRaw=value(m.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile);if([lcpMs,inpMs,clsRaw].every(v=>v===null))return null;return {scope,id:x.id||null,lcpMs,inpMs,cls:clsRaw===null?null:clsRaw/100,category:x.overall_category||null};}
export function parsePSI(body,request){
 const l=body.lighthouseResult;if(body.error||!l||l.runtimeError)throw new Error(body.error?.message||l?.runtimeError?.message||'Missing Lighthouse result');
 const final=l.finalDisplayedUrl||l.finalUrl;if(!final||norm(final)!==norm(request.url)||(new URL(request.url).searchParams.has('lookup')&&new URL(final).searchParams.get('lookup')!==new URL(request.url).searchParams.get('lookup')))throw new Error('Unexpected final URL: '+(final||'missing'));
 const form=l.configSettings?.formFactor;if(form!==request.device)throw new Error('Unexpected or missing Lighthouse device');
 const a=l.audits||{},get=k=>value(a[k]?.numericValue),res=a['resource-summary']?.details?.items||[],js=res.find(r=>r.resourceType==='script');
 const lab={score:valid(l.categories?.performance?.score)?l.categories.performance.score*100:null,lcpMs:get('largest-contentful-paint'),fcpMs:get('first-contentful-paint'),tbtMs:get('total-blocking-time'),cls:get('cumulative-layout-shift'),speedIndexMs:get('speed-index'),transferBytes:get('total-byte-weight'),jsBytes:value(js?.transferSize),ttfbMs:get('server-response-time')};
 if(Object.keys(targets[request.device]).some(k=>lab[k]===null))throw new Error('Incomplete Lighthouse measurements');
 const page=field(body.loadingExperience,'url');const pageMatches=page?.id&&norm(page.id)===norm(request.url)&&!body.loadingExperience?.origin_fallback;
 return {lab,fieldUrl:pageMatches?page:null,fieldOrigin:field(body.originLoadingExperience,'origin'),lighthouseVersion:l.lighthouseVersion||null,fetchTime:l.fetchTime||null,finalUrl:final,environment:l.environment||null,config:l.configSettings||null};
}
export function summarize(rows, expected=3){
 const groups=new Map();for(const r of rows){const id=[r.site,r.family,r.device].join('|');if(!groups.has(id))groups.set(id,[]);groups.get(id).push(r);}
 const result=[];for(const g of groups.values()){const {site,family,device,url}=g[0];const ok=g.filter(r=>r.status==='ok');const versions=new Set(ok.map(r=>r.data.lighthouseVersion));const configs=new Set(ok.map(r=>JSON.stringify(r.data.config)));const complete=ok.length===expected&&versions.size===1&&![...versions].includes(null)&&configs.size===1;const lab=complete?Object.fromEntries(Object.keys(ok[0].data.lab).map(k=>[k,median(ok.map(r=>r.data.lab[k]))])):null;const checks=lab&&site==='Find Internet Now'?Object.fromEntries(Object.entries(targets[device]).map(([k,v])=>[k,valid(lab[k])&&(k==='score'?lab[k]>=v:lab[k]<=v)])):null;
 result.push({site,family,device,url,status:complete?'measured':'incomplete',validRuns:ok.length,expectedRuns:expected,lab,budgetChecks:checks,budgetPass:checks?Object.values(checks).every(Boolean):null,fieldUrl:ok.at(-1)?.data.fieldUrl||null,fieldOrigin:ok.at(-1)?.data.fieldOrigin||null,lighthouseVersion:complete?ok[0].data.lighthouseVersion:null,config:complete?ok[0].data.config:null});}
 const comparisons=[];for(const f of result.filter(r=>r.site==='Find Internet Now')){const rivals=result.filter(r=>r.site!==f.site&&r.family===f.family&&r.device===f.device);const comparable=f.status==='measured'&&rivals.length>0&&rivals.every(r=>r.status==='measured'&&r.lighthouseVersion===f.lighthouseVersion&&JSON.stringify(r.config)===JSON.stringify(f.config));const fastest=comparable?Math.min(...rivals.map(r=>r.lab.lcpMs)):null;comparisons.push({family:f.family,device:f.device,status:comparable?'measured':'incomplete',finLcpMs:comparable?f.lab.lcpMs:null,fastestCompetitorLcpMs:fastest,finAtLeast20PercentFaster:comparable?f.lab.lcpMs<=fastest*.8:null});}
 return {groups:result,comparisons};
}
async function requestPSI(row,key){const u=new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');u.searchParams.set('url',row.url);u.searchParams.set('strategy',row.device);u.searchParams.set('category','performance');if(key)u.searchParams.set('key',key);const res=await fetch(u,{signal:AbortSignal.timeout(120000)});if(!res.ok)throw new Error(`PageSpeed HTTP ${res.status}`);return parsePSI(await res.json(),row);}
async function main(){const args=process.argv.slice(2);const arg=(name,def)=>{const i=args.indexOf(name);return i<0?def:args[i+1];};const base=arg('--fin-base',null),runs=Number(arg('--runs','3')),output=arg('--out','phase8-results.json');if(!Number.isInteger(runs)||runs<1||runs>5)throw new Error('Use 1–5 runs; three recommended.');const devices=['mobile','desktop'];const plan=matrix(base);const rows=[];const key=process.env.PSI_API_KEY;for(let run=1;run<=runs;run++)for(const page of plan)for(const device of devices){const row={...page,device,run,startedAt:new Date().toISOString()};try{row.data=await requestPSI(row,key);row.status='ok';}catch(e){row.status='unavailable';row.error=String(e.cause?.code||e.message).replaceAll(key||'\0','[redacted]');}rows.push(row);console.log(`${row.status}: ${row.site} ${row.family} ${device} run ${run}`);fs.writeFileSync(output,JSON.stringify({generatedAt:new Date().toISOString(),scope:'Actual PSI lab measurements and separately reported CrUX p75; no simulated values',finIncluded:!!base,plannedRuns:plan.length*devices.length*runs,completed:rows.length,targets,fieldTargets,rows,...summarize(rows,runs)},null,2));if(args.includes('--probe')){process.exitCode=row.status==='ok'?0:2;return;}await sleep(700);}
 if(!base||runs<3||rows.some(r=>r.status!=='ok'))process.exitCode=2;else{const s=summarize(rows,runs);if(s.groups.some(g=>g.status!=='measured'||g.budgetPass===false)||s.comparisons.some(c=>c.status!=='measured'||!c.finAtLeast20PercentFaster))process.exitCode=3;}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});

import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
export const sha256 = x=>createHash('sha256').update(x).digest('hex');
export function routeInventory(plan,lookup,release=null){
 const candidates=plan.candidatePaths;
 if(!Array.isArray(candidates)||candidates.length!==plan.candidateTotal||new Set(candidates).size!==candidates.length||sha256(candidates.join('\n')+'\n')!==plan.candidateSha256)throw Error('Invalid candidate inventory');
 const zips=lookup.zips?.map(x=>String(x.zip));
 if(!Array.isArray(zips)||zips.length!==41730||new Set(zips).size!==41730||zips.some(z=>!/^\d{5}$/.test(z)))throw Error('Incomplete ZIP lookup inventory');
 const approved=new Set(release?.paths||[]), redirects=new Set(release?.approvedZipRedirectPaths||[]), c=new Set(candidates), zipSet=new Set(zips);
 if([...approved].some(p=>!c.has(p))||[...redirects].some(p=>approved.has(p)||!/^\/zip\/\d{5}$/.test(p)||!zipSet.has(p.slice(5))))throw Error('Invalid release route selection');
 const family=new Map();for(const [f,paths] of Object.entries(plan.familyPaths||{}))for(const p of paths){if(family.has(p))throw Error('Duplicate route family: '+p);family.set(p,f);}
 const all=new Set([...candidates,...zips.map(z=>'/zip/'+z)]);
 // All customer destinations remain accounted for; migration redirects are not shadowed by static files.
 const records=[...all].sort().map(route=>({route,family:family.get(route)||(/^\/zip\//.test(route)?'zip_lookup':'other'),approved:approved.has(route),kind:redirects.has(route)?'redirect':'document'}));
 for(const {route} of records)documentPath('.',route);
 return records;
}
export function documentPath(root,route){if(typeof route!=='string'||!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route))throw Error('Unsafe route: '+route);return path.join(root,...route.split('/').filter(Boolean),'index.html');}
export function atomicWrite(file,bytes){fs.mkdirSync(path.dirname(file),{recursive:true});const tmp=file+'.tmp-'+process.pid;try{fs.writeFileSync(tmp,bytes);fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}}
export function stats(html,preload){const b=Buffer.from(html);return {htmlBytes:b.length,gzipBytes:gzipSync(b,{level:6}).length,brotliBytes:brotliCompressSync(b,{params:{[constants.BROTLI_PARAM_QUALITY]:4}}).length,preloadBytes:Buffer.byteLength(JSON.stringify(preload||{})),sha256:sha256(b)};}
export function resumeEntry(record,entry,dir){if(!entry||entry.route!==record.route||entry.kind!==record.kind||entry.approved!==record.approved||entry.status!=='ok')return false;if(record.kind==='redirect')return true;try{const b=fs.readFileSync(documentPath(dir,record.route));return b.length===entry.htmlBytes&&sha256(b)===entry.sha256;}catch{return false;}}
export function summarize(records,entries){const totals={routes:records.length,documents:0,redirects:0,failed:0,pending:0,htmlBytes:0,gzipBytes:0,brotliBytes:0,preloadBytes:0},families={};for(const r of records){const e=entries.get(r.route),f=families[r.family]??={routes:0,documents:0,redirects:0,failed:0,pending:0,htmlBytes:0,gzipBytes:0,brotliBytes:0,preloadBytes:0};f.routes++;for(const s of [totals,f]){if(!e)s.pending++;else if(e.status!=='ok')s.failed++;else if(r.kind==='redirect')s.redirects++;else{s.documents++;for(const key of ['htmlBytes','gzipBytes','brotliBytes','preloadBytes'])s[key]+=e[key];}}}return {totals,families,complete:totals.failed===0&&totals.pending===0};}
export function readJournal(file){const entries=new Map();if(!fs.existsSync(file))return entries;const bytes=fs.readFileSync(file,'utf8'),lines=bytes.split('\n');if(lines.at(-1)!==''){lines.pop();atomicWrite(file,lines.length?lines.join('\n')+'\n':'');}for(const line of lines){if(!line)continue;const e=JSON.parse(line);entries.set(e.route,e);}return entries;}
export function validateDocument(result,record,origin){if(result.notFound||!result.html?.trim()||!result.head?.title||!result.head?.description||result.head.canonical!==origin+record.route||result.head.noindex!==!record.approved)throw Error('Incomplete or inconsistent route render: '+record.route);if(/data-testid=["']page-loading["']/.test(result.html))throw Error('Initial page loading state: '+record.route);}

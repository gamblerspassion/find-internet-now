#!/usr/bin/env node
/** P4.8: generate complete React documents without changing deployment routing. */
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {fileURLToPath} from 'node:url';import {fork} from 'node:child_process';
import {routeInventory,sha256,atomicWrite,resumeEntry,readJournal,summarize} from './national-static-lib.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
import {canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {assertPublicationBuild} from './check-phase7-publication.mjs';
import {releaseSnapshot} from './release-snapshot.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),pub=path.join(root,'public'),buildDir=path.join(root,'build');
const read=p=>JSON.parse(fs.readFileSync(path.join(pub,'data',p),'utf8'));
const mode=process.env.REACT_APP_SEO_INDEX_MODE||'staging',origin=canonicalOrigin(process.env.REACT_APP_SITE_URL||'https://findinternetnow.com');
if(!['staging','public'].includes(mode)||!origin)throw Error('Invalid mode or site origin');
process.env.REACT_APP_SITE_URL=origin;process.env.REACT_APP_SEO_INDEX_MODE=mode;
const raw=read('seo/release-manifest.json');if(raw.schema!=='fin.seo-release-manifest.v2'||raw.rawMarketShardCount!==918||raw.rawZipRowsValidated!==41730||raw.allZipsSearchable!==41730||!raw.rawMarketIntegrityComplete)throw Error('National source manifest incomplete');
const plan=expansionPublicationPlan(read('seo/locked-city-first-manifest.json'));
const release=mode==='public'?assertPublicationBuild():null;
if(mode==='public'&&!release)throw Error('Missing release approval');
const records=routeInventory(plan,read('lookup/locations.json'),release);
if(records.some(r=>!validPublicPagePath(r.route)))throw Error('Unsupported national route');
const args=process.argv.slice(2);if(args.some(a=>!/^--(?:inventory-only|workers=\d+|batch=\d+|limit=\d+)$/.test(a)))throw Error('Invalid argument');
const option=(name,fallback)=>Number(args.find(a=>a.startsWith('--'+name+'='))?.split('=')[1]??fallback);
const workers=option('workers',Math.min(2,os.availableParallelism())),batch=option('batch',256),limit=option('limit',0);
if(workers<1||workers>8||batch<1||batch>512||limit<0||mode==='public'&&limit)throw Error('Invalid generation bounds');
const inventory={mode,candidateCount:plan.candidateTotal,lookupCount:41730,uniqueRoutes:records.length,approvedCount:records.filter(r=>r.approved).length,redirectCount:records.filter(r=>r.kind==='redirect').length,routeDigest:sha256(JSON.stringify(records)),families:summarize(records,new Map()).families};
if(args.includes('--inventory-only')){console.log(JSON.stringify(inventory,null,2));process.exit(0);}
const templatePath=path.join(buildDir,'index.html'),template=fs.readFileSync(templatePath,'utf8');
if(!/<div id="root"><\/div>/.test(template)||!/<script\b[^>]*src=["'][^"']+\.js/i.test(template)||!/<link\b[^>]*href=["'][^"']+\.css/i.test(template))throw Error('Clean compiled browser shell required');
// Bind resume to actual source, approval, browser assets and all public build settings.
const hashTree=(dir)=>{const entries=[];function walk(p){for(const e of fs.readdirSync(p,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const f=path.join(p,e.name);if(e.isSymbolicLink())throw Error('Unexpected symlink in build');if(e.isDirectory())walk(f);else if(e.isFile())entries.push([path.relative(dir,f),sha256(fs.readFileSync(f))]);}}walk(dir);return sha256(JSON.stringify(entries));};
const publicEnv=Object.fromEntries(Object.keys(process.env).filter(k=>k.startsWith('REACT_APP_')).sort().map(k=>[k,process.env[k]]));
const identity=sha256(JSON.stringify({source:releaseSnapshot().sha256,approval:sha256(fs.readFileSync(path.join(root,'src/seo/publication-approval.json'))),assets:hashTree(buildDir),inventory:inventory.routeDigest,publicEnv}));
const dir=path.join(root,'static-national',identity),documents=path.join(dir,'documents'),journal=path.join(dir,'journal.jsonl');fs.mkdirSync(dir,{recursive:true});
const lock=path.join(dir,'generation.lock');let fd;try{fd=fs.openSync(lock,'wx');fs.writeFileSync(fd,String(process.pid));}catch{throw Error('Generation lock exists; ensure no generator is running before removing '+lock);}
const active=new Set();let tmp, interrupted=false;
const stop=()=>{interrupted=true;for(const c of active)c.kill();};
process.once('SIGINT',stop);process.once('SIGTERM',stop);
try{
 fs.rmSync(path.join(dir,'COMPLETE.json'),{force:true});atomicWrite(path.join(dir,'inventory.json'),JSON.stringify(inventory));
 const previous=readJournal(journal),entries=new Map(),pending=[];
 const save=e=>{fs.appendFileSync(journal,JSON.stringify(e)+'\n');entries.set(e.route,e);};
 for(const r of records){if(resumeEntry(r,previous.get(r.route),documents))entries.set(r.route,previous.get(r.route));else if(r.kind==='redirect'){fs.rmSync(documentPath(documents,r.route),{force:true});save({...r,status:'ok'});}else pending.push(r);}
 tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fin-national-'));const bundle=path.join(tmp,'entry.cjs');
 if(pending.length){const {build}=await import('esbuild');await build({absWorkingDir:root,entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile:bundle,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[{name:'national-ssr',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve('./'+a.path.slice(2),{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}}],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});}
 const selected=limit?pending.slice(0,limit):pending;let cursor=0,finished=0,lowDisk=false;
 const freeBytes=()=>{const f=fs.statfsSync(dir,{bigint:true});return f.bavail*f.bsize;};
 const reserve=512n*1024n*1024n;
 const env={...process.env,NODE_ENV:'production'};
 function runBatch(rows){return new Promise(resolve=>{const child=fork(path.join(root,'scripts/national-static-worker.mjs'),[bundle,pub,templatePath,documents,origin],{env,execArgv:['--max-old-space-size=3072'],stdio:['ignore','inherit','inherit','ipc']});active.add(child);const outstanding=new Map(rows.map(r=>[r.route,r]));let error='Worker terminated before returning route';child.on('message',e=>{if(!outstanding.has(e.route))return;outstanding.delete(e.route);save(e);if(++finished%100===0)console.log(`Generated/attempted ${finished}/${selected.length} pending routes`);});child.on('error',e=>{error=e.message;});child.on('close',()=>{active.delete(child);for(const r of outstanding.values())save({...r,status:'failed',error});resolve();});child.send(rows,e=>{if(e){error=e.message;child.kill();}});});}
 await Promise.all(Array.from({length:workers},async()=>{while(cursor<selected.length&&!lowDisk&&!interrupted){if(freeBytes()<reserve){lowDisk=true;console.error('Stopped at storage reserve; completed documents retained for resume');break;}const rows=selected.slice(cursor,cursor+=batch);await runBatch(rows);}}));
 const report={...inventory,identity,...summarize(records,entries)};atomicWrite(path.join(dir,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({directory:dir,...report.totals,complete:report.complete},null,2));
 if(report.complete){atomicWrite(path.join(dir,'COMPLETE.json'),JSON.stringify({identity,routeDigest:inventory.routeDigest,documents:report.totals.documents,redirects:report.totals.redirects,journalSha256:sha256(fs.readFileSync(journal))}));if(process.env.FIN_NATIONAL_RESULT_FILE)atomicWrite(process.env.FIN_NATIONAL_RESULT_FILE,JSON.stringify({directory:dir}));}else process.exitCode=1;
}finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);for(const c of active)c.kill();if(tmp)fs.rmSync(tmp,{recursive:true,force:true});fs.closeSync(fd);fs.rmSync(lock,{force:true});}

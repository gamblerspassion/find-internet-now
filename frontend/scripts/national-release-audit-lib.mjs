/** P4.10: independently verify the final publish tree before the staging swap. */
import fs from 'node:fs';
import path from 'node:path';
import {sha256,documentPath} from './national-static-lib.mjs';
import {routingRules,hashedAssetHeaders,deploymentFootprint,verifyGeneration} from './static-hosting-lib.mjs';

const read=(dir,name)=>fs.readFileSync(path.join(dir,name),'utf8');
const matches=(dir,name,expected)=>{if(read(dir,name)!==expected)throw Error('Deployment configuration mismatch: '+name);};
export function auditDeployment({build,generation,records,mode,origin,crawlerFiles,assertCrawlerDocument}){
 if(typeof assertCrawlerDocument!=='function')throw Error('Crawler contract required');
 const {summary}=verifyGeneration(generation,records,mode);
 const expectedPaths=new Set(records.filter(r=>r.kind==='document').map(r=>path.relative(build,documentPath(build,r.route))));
 if(fs.existsSync(path.join(build,'data')))throw Error('Raw data leaked into deployment');
 for(const name of ['journal.jsonl','generation.lock','COMPLETE.json','inventory.json','report.json'])if(fs.existsSync(path.join(build,name)))throw Error('Generation metadata leaked into deployment: '+name);
 matches(build,'_redirects',routingRules(true));
 const expectedHeaders=hashedAssetHeaders(build);
 if(expectedHeaders)matches(build,'_headers',expectedHeaders);
 else if(fs.existsSync(path.join(build,'_headers')))throw Error('Unexpected headers');
 for(const [name,content] of Object.entries(crawlerFiles))matches(build,name,content);
 for(const name of fs.readdirSync(build))if(/^sitemap.*\.xml$/i.test(name)&&!Object.hasOwn(crawlerFiles,name))throw Error('Unexpected sitemap: '+name);
 const journal=new Map();
 for(const line of read(generation,'journal.jsonl').trimEnd().split('\n')){const e=JSON.parse(line);journal.set(e.route,e);}
 const assetRefs=new Set();let verified=0,redirects=0;
 for(const record of records){
  const file=documentPath(build,record.route);
  if(record.kind==='redirect'){if(fs.existsSync(file))throw Error('Redirect shadowed in deployment: '+record.route);redirects++;continue;}
  if(!fs.lstatSync(file).isFile())throw Error('Not a regular deployed document: '+record.route);
  const bytes=fs.readFileSync(file),entry=journal.get(record.route);
  if(bytes.length!==entry.htmlBytes||sha256(bytes)!==entry.sha256)throw Error('Deployed HTML integrity mismatch: '+record.route);
  const html=bytes.toString('utf8');
  assertCrawlerDocument(html,{canonical:origin+record.route,noindex:!record.approved});
  const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1]||'';
  // Actual compiled browser scripts and styles must be present; verify route-local
  // chunk preloads as well. Remote provider logos and R2 data are separate checks.
  const assets=[...head.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["'](\/static\/[^"'?#]+)["']/gi)].map(m=>m[1]);
  if(!assets.some(x=>/\.js$/i.test(x))||!assets.some(x=>/\.css$/i.test(x)))throw Error('Compiled browser assets missing from HTML: '+record.route);
  for(const ref of assets){if(!/^\/static\/[a-zA-Z0-9_./-]+$/.test(ref)||ref.split('/').some(x=>x==='.'||x==='..'))throw Error('Unsafe browser asset reference: '+ref);assetRefs.add(ref);}
  verified++;
 }
 for(const ref of assetRefs){const f=path.join(build,ref.slice(1));if(!fs.existsSync(f)||!fs.lstatSync(f).isFile()||!fs.statSync(f).size)throw Error('Missing compiled browser asset: '+ref);}
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else if(e.isFile()&&e.name.toLowerCase()==='index.html'&&!expectedPaths.has(path.relative(build,f)))throw Error('Unregistered HTML destination: '+path.relative(build,f));}}
 walk(build);
 if(verified!==summary.totals.documents||redirects!==summary.totals.redirects||verified+redirects!==records.length)throw Error('Final deploy inventory mismatch');
 return {schema:'fin.national-release-audit.v1',scope:'assembled static HTML and assets; not a live CDN or browser audit',mode,origin,routeDigest:sha256(JSON.stringify(records)),routes:records.length,documents:verified,redirects,assetRefs:assetRefs.size,footprint:deploymentFootprint(build),passed:true,productionPromotionAuthorized:false};
}

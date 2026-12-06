/** P4.9: package validated P4.8 documents into an isolated deployment output.
 * Called only after browser assets, SSR fallback and crawler files are built. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawnSync} from 'node:child_process';
import {routingRules,verifyGeneration,hashedAssetHeaders} from './static-hosting-lib.mjs';
import {auditDeployment} from './national-release-audit-lib.mjs';
import {assertCrawlerDocument} from './html-crawl-contract.mjs';
import {releaseCrawlerFiles} from './publication-release.mjs';
import {canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {documentPath,routeInventory,atomicWrite} from './national-static-lib.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {assertPublicationBuild} from './check-phase7-publication.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),build=path.join(root,'build');
const edge=path.join(root,'../netlify/edge-functions/fin-static-guard.js');
export function clearGeneratedGuard(){fs.rmSync(edge,{force:true});}
export function installHosting(){
 if(process.env.FIN_STATIC_DELIVERY!=='1'){
  atomicWrite(path.join(build,'_redirects'),routingRules());
  // Same reviewed fingerprint-only cache policy used by the static pilot.
  // Do not cache HTML, data, APIs, or mutable image/logo filenames.
  const headers=hashedAssetHeaders(build);
  if(headers){if(fs.existsSync(path.join(build,'_headers')))throw Error('Existing headers require explicit merge');atomicWrite(path.join(build,'_headers'),headers);}
  return;
 }
 if(process.env.CONTEXT==='production')throw Error('Static production rollout blocked until P4.10 acceptance');
 const mode=process.env.REACT_APP_SEO_INDEX_MODE||'staging';
 if(!['staging','public'].includes(mode))throw Error('Invalid SEO mode');
 const release=mode==='public'?assertPublicationBuild():null;
 const read=p=>JSON.parse(fs.readFileSync(path.join(root,'public/data',p),'utf8'));
 const records=routeInventory(expansionPublicationPlan(read('seo/locked-city-first-manifest.json')),read('lookup/locations.json'),release);
 const scratch=fs.mkdtempSync(path.join(root,'.static-hosting-')),pointer=path.join(scratch,'generation.json');
 const next=path.join(scratch,'build'),old=path.join(scratch,'ssr-build');
 let moved=false,installed=false;
 try{
  const run=spawnSync(process.execPath,['scripts/national-static.mjs'],{cwd:root,stdio:'inherit',env:{...process.env,FIN_NATIONAL_RESULT_FILE:pointer}});
  if(run.status!==0)throw Error('National generation incomplete; no static deployment');
  const {directory}=JSON.parse(fs.readFileSync(pointer,'utf8'));
  const nationalRoot=path.join(root,'static-national');
  if(path.dirname(directory)!==nationalRoot||! /^[a-f0-9]{64}$/.test(path.basename(directory)))throw Error('Invalid generation output pointer');
  const {documents,summary}=verifyGeneration(directory,records,mode);
  // Never copy the journal, raw R2 data, or arbitrary generated files into publish/.
  fs.cpSync(build,next,{recursive:true,errorOnExist:true,force:false});
  if(fs.existsSync(path.join(next,'data')))throw Error('Unexpected raw data in deployment');
  for(const r of records){const dst=documentPath(next,r.route);if(r.kind==='redirect'){if(fs.existsSync(dst))throw Error('Existing file shadows redirect: '+r.route);continue;}
   if(r.route!=='/'&&fs.existsSync(dst))throw Error('Generated route collides with browser asset: '+r.route);
   fs.mkdirSync(path.dirname(dst),{recursive:true});if(r.route==='/')fs.rmSync(dst,{force:true});
   // Same filesystem; generation replaces documents atomically rather than editing in place.
   fs.linkSync(documentPath(documents,r.route),dst);
  }
  atomicWrite(path.join(next,'_redirects'),routingRules(true));
  const headers=hashedAssetHeaders(next);if(fs.existsSync(path.join(next,'_headers')))throw Error('Existing headers require explicit merge');if(headers)atomicWrite(path.join(next,'_headers'),headers);
  const audit=auditDeployment({build:next,generation:directory,records,mode,origin:canonicalOrigin(process.env.REACT_APP_SITE_URL),crawlerFiles:releaseCrawlerFiles(release),assertCrawlerDocument});
  atomicWrite(path.join(directory,'deployment-audit.json'),JSON.stringify(audit,null,2));
  const guard=fs.readFileSync(path.join(root,'scripts/static-hosting-edge.mjs'),'utf8');
  atomicWrite(edge,guard+'\nexport default makeStaticGuard('+JSON.stringify(records.filter(r=>r.approved&&r.kind==='document').map(r=>r.route))+');\nexport const config={path:"/*",excludedPath:["/api/*","/.netlify/*","/static/*","/data/*"],method:["GET","HEAD"]};\n');
  fs.renameSync(build,old);moved=true;fs.renameSync(next,build);installed=true;
  console.log(JSON.stringify({staticHosting:true,mode,directory,audit,...summary.totals},null,2));
 }finally{
  if(moved&&!installed)fs.renameSync(old,build);
  if(!installed)clearGeneratedGuard();
  fs.rmSync(scratch,{recursive:true,force:true});
 }
}

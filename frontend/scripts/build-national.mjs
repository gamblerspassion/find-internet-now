#!/usr/bin/env node
/** Real national build: NEVER copy ~700MB of R2-bound public data into CRA output.
 * Data are retained on disk for local development and restored even on failure.
 * Server pages render the original React components, not a second template.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {assertPublicationBuild} from './check-phase7-publication.mjs';
import {releaseCrawlerFiles} from './publication-release.mjs';
import {clearGeneratedGuard,installHosting} from './install-static-hosting.mjs';
import {configuredDataOrigin,publicDataInventory,verifyRemoteRelease} from './public-data-release-identity.mjs';
import {routeRevisions} from './indexnow-route-revisions.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
clearGeneratedGuard();
const data=path.join(root,'public','data');
const temp=path.join(root,`.data-during-build-${process.pid}`);
// The stash is a sibling of public/, not inside public/: CRA copies public/ to build/.
if(!/^https:\/\/[^/]+/.test(process.env.REACT_APP_MARKET_DATA_BASE_URL||''))
  throw new Error('Set REACT_APP_MARKET_DATA_BASE_URL to the public HTTPS R2 data Worker/CDN.');
if(!/^https:\/\/[^/]+/.test(process.env.FIN_PUBLIC_DATA_ORIGIN||''))
  throw new Error('Set FIN_PUBLIC_DATA_ORIGIN to the same public data Worker/CDN host.');
if(!/^https:\/\/[^/]+/.test(process.env.REACT_APP_SITE_URL||''))
  throw new Error('Set REACT_APP_SITE_URL to the website HTTPS origin.');
if(!fs.existsSync(data))throw new Error('National source data is missing.');
if(fs.existsSync(temp))throw new Error('Data build stash already exists.');
const exec=(cmd,args)=>{const r=spawnSync(cmd,args,{cwd:root,env:process.env,stdio:'inherit'});if(r.status!==0)throw new Error(`${cmd} failed with code ${r.status}.`);};
// Keep actual shopping data and public assets ready. Owner-approved pages are
// published from the existing route inventory, not an editorial shortlist.
exec('npm',['run','build:shopping-index']);
exec('node',['scripts/build-original-broadband-studies.mjs','--check']);
exec('node',['scripts/generate-favicons.mjs']);
if(process.env.REACT_APP_SEO_INDEX_MODE==='public')exec('node',['scripts/authorize-publication.mjs']);
const release=assertPublicationBuild();
// Validate matching live data before removing local data from the deploy artifact.
const origin=configuredDataOrigin(),inventory=publicDataInventory(data);
const remoteAudit=await verifyRemoteRelease({origin,inventory});
console.log('Verified immutable data release:',JSON.stringify(remoteAudit));
// IndexNow's dynamic-route revision tracks source and verified public data, not a
// timestamp or deploy ID. Shared material changes can affect the entire inventory.
// This intentionally errs toward notifying potentially affected dynamic pages.
if(process.env.CONTEXT==='production'){
 const {createHash}=await import('node:crypto');
 const h=createHash('sha256');
 h.update('fin-indexnow-v2\0'+origin+'\0');
 const walk=(dir)=>{
  for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
   const p=path.join(dir,e.name);
   if(e.isDirectory())walk(p);
   else if(e.isFile()&&/\.(?:js|jsx|mjs|cjs|ts|tsx|json|md|mdx)$/i.test(e.name)&&!/\.(?:test|spec)\./i.test(e.name)){
    h.update(path.relative(root,p).split(path.sep).join('/')+'\0');
    h.update(createHash('sha256').update(fs.readFileSync(p)).digest('hex')+'\n');
   }
  }
 };
 walk(path.join(root,'src'));
 for(const f of ['scripts/ssr-function-entry.mjs','scripts/build-render-function.mjs','scripts/production-publication-plan.mjs']){
  h.update(f+'\0'+createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')+'\n');
 }
 const zipStates=new Map(JSON.parse(fs.readFileSync(path.join(data,'lookup/locations.json'),'utf8')).zips.map(r=>[r.zip,r.state]));
 const revisions=routeRevisions({paths:release.paths,records:inventory.records,sourceRevision:h.digest('hex'),zipStates});
 fs.writeFileSync(path.join(root,'.indexnow-content-revision'),JSON.stringify(revisions));
}

fs.renameSync(data,temp);
try{exec('npm',['run','build:spa']);}
finally{fs.renameSync(temp,data);}
if(fs.existsSync(path.join(root,'build','data')))
  throw new Error('Build copied public/data unexpectedly; refusing oversized deployment.');
exec('npm',['run','build:server']);
// Ship all existing canonical website routes. No per-page editorial/HTML gate.
// Unknown routes continue to receive normal 404 handling from the SSR layer.
if(release)assertPublicationBuild();
// Generate two standalone public sitemaps and list both in robots.txt.
for(const name of fs.readdirSync(path.join(root,'build')))if(/^sitemap(?:-[a-z0-9-]+)?\.xml$/.test(name))fs.rmSync(path.join(root,'build',name),{force:true});
for(const [name,content] of Object.entries(releaseCrawlerFiles(release)))fs.writeFileSync(path.join(root,'build',name),content);
installHosting();
const htmlSize=fs.statSync(path.join(root,'build','index.html')).size;
console.log(`National build succeeded. Initial HTML ${htmlSize} bytes, source data served separately, SSR function bundled.`);

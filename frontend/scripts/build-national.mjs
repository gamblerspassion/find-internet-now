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
// Validate raw legacy evidence without overwriting its frozen historical ZIP baseline.
exec('node',['scripts/build-seo-publication.mjs','--audit-only']);
exec('node',['scripts/build-locked-source-review.mjs']);
exec('node',['scripts/build-locked-publication-plan.mjs']);
// Derive current local evidence before checking the release snapshot and eligibility.
exec('npm',['run','build:shopping-index']);
exec('node',['scripts/build-original-broadband-studies.mjs','--check']);
exec('node',['scripts/audit-discovery-architecture.mjs','--summary']);
// Stabilize generated assets before freezing the public SEO source snapshot.
exec('node',['scripts/generate-favicons.mjs']);
if(process.env.REACT_APP_SEO_INDEX_MODE==='public')exec('node',['scripts/authorize-publication.mjs']);
const release=assertPublicationBuild();
// Validate matching live data before removing local data from the deploy artifact.
const origin=configuredDataOrigin(),inventory=publicDataInventory(data);
const remoteAudit=await verifyRemoteRelease({origin,inventory});
console.log('Verified immutable data release:',JSON.stringify(remoteAudit));
fs.renameSync(data,temp);
try{exec('npm',['run','build:spa']);}
finally{fs.renameSync(temp,data);}
if(fs.existsSync(path.join(root,'build','data')))
  throw new Error('Build copied public/data unexpectedly; refusing oversized deployment.');
exec('npm',['run','build:server']);
// Recheck against regenerated source decisions before emitting a public sitemap.
if(release){
  assertPublicationBuild();
  // Full route membership, current-source identity, and destination validation run above.
  // Auditing every React page in one process exhausted 6GB in the 2026-12-07 rehearsal.
  // Sample uniformly across every approved family; keep full --release audit available offline.
  exec('node',['scripts/audit-rendered-html.mjs','--release','--release-sample']);
}
// Publish only the exact reviewed release; staging never emits a sitemap.
for(const name of fs.readdirSync(path.join(root,'build')))if(/^sitemap(?:-[a-z0-9-]+)?\.xml$/.test(name))fs.rmSync(path.join(root,'build',name),{force:true});
for(const [name,content] of Object.entries(releaseCrawlerFiles(release)))fs.writeFileSync(path.join(root,'build',name),content);
installHosting();
const htmlSize=fs.statSync(path.join(root,'build','index.html')).size;
console.log(`National build succeeded. Initial HTML ${htmlSize} bytes, source data served separately, SSR function bundled.`);

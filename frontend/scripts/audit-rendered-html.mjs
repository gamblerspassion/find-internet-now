import {TOOL_PATHS} from "../src/content/consumerTools.mjs";
import {STUDY_PATHS} from "../src/content/originalBroadbandStudies.mjs";
import {PROVIDER_EXPANSION_PATHS} from "../src/content/providerExpansion.mjs";
/** Local, non-deployment SEO smoke audit. Requires the real installed frontend deps.
 * Uses the existing React SSR route tree and local national data, no network.
 * The report measures actual initial HTML, not browser rendering or search rankings.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {gunzipSync,gzipSync} from 'node:zlib';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
import {assertRenderedContent,assertCrawlerDocument} from './html-crawl-contract.mjs';
import {assertStructuredData} from './structured-data-audit.mjs';
import {discoveryLinks} from '../src/content/discoveryLinks.mjs';
import {LOCAL_GUIDE_PATHS} from '../src/content/localShoppingSeo.mjs';
import {COMMERCIAL_PATHS} from '../src/content/commercialLandingPages.mjs';
import {pageSeoSignals,cohortSeoSignals,verifyRenderedDestinations} from './seo-quality-audit.mjs';
import {assertPublicationBuild} from './check-phase7-publication.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const {build}=await import('esbuild');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fin-html-audit-'));
const publicDir=path.join(root,'public');
process.env.NODE_ENV='production';
// Release audit renders exactly the approved cohort in public mode, locally.
// No approval is created or modified here.
const args=process.argv.slice(2);
const releaseMode=args.includes('--release');
if(releaseMode&&process.env.REACT_APP_SEO_INDEX_MODE!=='public')throw Error('Release HTML audit requires explicit public mode and approval');
const release=releaseMode?assertPublicationBuild():null;
process.env.REACT_APP_SEO_INDEX_MODE=release?'public':'staging';
process.env.REACT_APP_SITE_URL=release?.origin||'https://findinternetnow.com';
process.env.REACT_APP_MARKET_DATA_BASE_URL='/data';
const read=p=>JSON.parse(fs.readFileSync(path.join(publicDir,p),'utf8'));
const plan=read('data/seo/locked-city-first-manifest.json');
const paths=new Set(['/', '/find','/explore','/moving','/lower-bill','/disconnected','/providers','/compare','/research','/technology','/about','/internet/oh','/internet/ny','/zip/45240','/zip/10001']);
for(const p of COMMERCIAL_PATHS)paths.add(p);
for(const p of LOCAL_GUIDE_PATHS)paths.add(p);
for(const p of [...PROVIDER_EXPANSION_PATHS,...TOOL_PATHS,...STUDY_PATHS])paths.add(p);
for(const [family,rows] of Object.entries(plan.familyPaths)){
 const indices=family==='provider'||family==='comparison'||family==='static'?rows.map((_,i)=>i):[0,Math.floor(rows.length/2),rows.length-1];
 for(const i of indices)if(rows[i])paths.add(rows[i]);
}
if(args.includes('--all'))for(const p of plan.candidatePaths)paths.add(p);
for(const arg of args)if(arg.startsWith('--family=')){const family=arg.slice(9);if(!plan.familyPaths[family])throw Error('Unknown family '+family);for(const p of plan.familyPaths[family])paths.add(p);}
for(const arg of args)if(arg.startsWith('/'))paths.add(arg);
if(release){
 paths.clear();
 if(args.includes('--release-sample')){
  const approved=new Set(release.paths);
  const sampledFamilies={};
  for(const [family,all] of Object.entries(release.familyPaths||{})){
   const rows=all.filter(p=>approved.has(p)),take=Math.min(80,rows.length);
   for(let n=0;n<take;n++)paths.add(rows[Math.floor(n*(rows.length-1)/Math.max(1,take-1))]);
   sampledFamilies[family]={approved:rows.length,renderedSample:take};
  }
  if(!paths.size)throw Error('Public release sample is empty');
  console.log('PUBLIC_RENDER_SAMPLE',JSON.stringify({totalApproved:release.paths.length,sampled:paths.size,families:sampledFamilies}));
 }else for(const p of release.paths)paths.add(p);
}
try{
 const outfile=path.join(temp,'ssr.cjs');
 await build({absWorkingDir:root,entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[{name:'local-ssr-audit',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve(`./${a.path.slice(2)}`,{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}}],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
 const ssr=createRequire(import.meta.url)(outfile);
 ssr.setJsonFetcher(async url=>{
  if(/^https?:\/\//i.test(url))throw new Error(`External request during local audit: ${url}`);
  const file=path.resolve(publicDir,'.'+(url.startsWith('/')?url:'/'+url).split('?')[0]);
  if(!file.startsWith(publicDir+path.sep))throw new Error('Unsafe local asset path');
  if(!fs.existsSync(file))throw new ssr.DataNotFoundError(url);
  const bytes=fs.readFileSync(file);
  return JSON.parse(file.endsWith('.gz')?gunzipSync(bytes).toString('utf8'):bytes.toString('utf8'));
 });
 const template=fs.readFileSync(release?path.join(root,'build','index.html'):path.join(publicDir,'index.html'),'utf8');
 const results=[];
 for(const route of paths){
  try{
   const start=performance.now();const page=await ssr.render(route);
   if(page.notFound)throw new Error('Known route returned not found');
   const html=renderHtmlDocument(template,page);
   const count=(re)=>[...page.html.matchAll(re)].length;
   const structured=[...page.html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
   for(const [,json] of structured)assertStructuredData(JSON.parse(json),process.env.REACT_APP_SITE_URL,page.head.canonical);
   const h1=count(/<h1(?:\s|>)/gi),anchors=count(/<a\b[^>]*\bhref="\/(?!\/)[^"]*"/gi);
   if(h1!==1||!anchors||page.head.noindex!==!release)throw new Error(`Initial HTML incomplete or robots gate changed: h1=${h1} links=${anchors}`);
   assertCrawlerDocument(html,{canonical:process.env.REACT_APP_SITE_URL+route,noindex:!release});
   const contract=ssr.expectedContent(route,page),related=discoveryLinks(route);
   if(related.length){contract.ids.push('related-discovery');contract.links.push(...related.map(l=>l.to));}
   const expected=assertRenderedContent(page.html,contract);
   if(page.head.canonical!==`${process.env.REACT_APP_SITE_URL}${route}`)throw Error(`Wrong canonical: ${page.head.canonical}`);
   results.push({route,ok:true,h1,anchors,...expected,structuredData:structured.length,htmlBytes:Buffer.byteLength(html),gzipBytes:gzipSync(html).length,preloadBytes:Buffer.byteLength(JSON.stringify(page.preload)),renderMs:Math.round(performance.now()-start),title:page.head.title,canonical:page.head.canonical,seo:pageSeoSignals(page.html,page.head)});
  }catch(error){results.push({route,ok:false,error:error.message});}
 }
 const invalid=await ssr.render('/this-route-does-not-exist');
 const good=results.filter(r=>r.ok);
 const quality=cohortSeoSignals(good);
 const linkDestinations=await verifyRenderedDestinations(good,ssr.auditRouteDestination);
 // Avoid duplicating thousands of links per page in the saved report.
 for(const r of good){r.seo.internalPageLinkCount=r.seo.internalPageLinks.length;delete r.seo.internalPageLinks;}
 const report={quality,linkDestinations,scope:release?'local React SSR, exact public-approved cohort, no deployment':'local React SSR, staging mode, no browser or deployment',routeCount:results.length,passed:results.filter(x=>x.ok).length,invalidRouteNotFound:invalid.notFound,results};
 console.log(JSON.stringify(report,null,2));
 if(linkDestinations.failures.length||!invalid.notFound||results.some(r=>!r.ok)||Object.values(quality).some(rows=>rows.length))process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true});}

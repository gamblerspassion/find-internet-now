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
import {evaluateCurrentSourceReview} from './current-source-review.mjs';
import {expansionPublicationPlan} from '../src/seo/expansionPublication.mjs';
import {isVerifiedGeographicAlternate} from '../src/seo/verifiedGeographicAlternates.mjs';
import {shortlistHash} from './publication-release.mjs';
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
const dataCache=new Map(),readData=p=>{if(!dataCache.has(p)){const f=path.join(publicDir,'data',p);dataCache.set(p,fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null);}return dataCache.get(p);};
const expanded=expansionPublicationPlan(evaluateCurrentSourceReview(structuredClone(plan),readData).manifest,readData);
const eligible=[...expanded.sourceReviewEligiblePaths].sort();
const shard=Number(process.env.FIN_AUDIT_SHARD),shards=Number(process.env.FIN_AUDIT_SHARDS);
if(eligible.length!==54238||!Number.isInteger(shard)||shard<0||shard>=shards||!Number.isInteger(shards))throw Error('Exact launch inventory or shard configuration changed');
const expectedHash=shortlistHash(eligible);
if(expectedHash!=='b7e0af1c99cd5b4a83514328dfe6a51ca30d38f8dbfb25a9d87ada19be57b1eb')throw Error('Regenerated cohort hash differs: '+expectedHash);
const paths=new Set(eligible.slice(Math.floor(eligible.length*shard/shards),Math.floor(eligible.length*(shard+1)/shards)));
dataCache.clear();
console.log(JSON.stringify({shard,shards,expectedHash,total:eligible.length,assigned:paths.size,first:[...paths][0],last:[...paths].at(-1)}));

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
  if(results.length%250===0)console.log('SHARD_PROGRESS',shard,results.length,'/',paths.size);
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
 const quality=cohortSeoSignals(good.filter(r=>!isVerifiedGeographicAlternate(r.route)));
 const linkDestinations=await verifyRenderedDestinations(good,ssr.auditRouteDestination);
 // Avoid duplicating thousands of links per page in the saved report.
 for(const r of good){r.seo.internalPageLinkCount=r.seo.internalPageLinks.length;delete r.seo.internalPageLinks;}
 const report={shard,shards,expectedHash,totalExpected:eligible.length,quality,linkDestinations,scope:'Exact source-qualified national cohort, local React SSR in staging, no deployment',routeCount:results.length,passed:results.filter(x=>x.ok).length,invalidRouteNotFound:invalid.notFound,results:results.map(r=>r.ok?{route:r.route,ok:true,seo:r.seo,h1:r.h1,anchors:r.anchors,renderMs:r.renderMs,htmlBytes:r.htmlBytes,gzipBytes:r.gzipBytes}:r)};
 fs.mkdirSync(process.env.FIN_AUDIT_OUT,{recursive:true});
 fs.writeFileSync(path.join(process.env.FIN_AUDIT_OUT,'shard-'+shard+'.json'),JSON.stringify(report));
 console.log('SHARD_SUMMARY',JSON.stringify({shard,routeCount:report.routeCount,passed:report.passed,failed:report.routeCount-report.passed,qualityCounts:Object.fromEntries(Object.entries(quality).map(([k,v])=>[k,v.length])),linkDestinations:{unique:linkDestinations.uniqueDestinations,passed:linkDestinations.passed,failed:linkDestinations.failures.length},firstFailures:results.filter(r=>!r.ok).slice(0,15),firstQuality:Object.fromEntries(Object.entries(quality).map(([k,v])=>[k,v.slice(0,5)]))}));
 if(linkDestinations.failures.length||!invalid.notFound||results.some(r=>!r.ok)||Object.values(quality).some(rows=>rows.length))process.exitCode=1;
}finally{fs.rmSync(temp,{recursive:true,force:true});}

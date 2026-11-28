#!/usr/bin/env node
/** Isolated, no-deployment static HTML proof. Requires installed app dependencies,
 * the real browser build and the complete current local national data. Never writes build/. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'node:http';
import {PILOT_ROUTES,documentFile,staticCandidate,pageBytes,checkPilotRender} from './static-delivery-pilot-lib.mjs';
import {assertRenderedContent,assertCrawlerDocument} from './html-crawl-contract.mjs';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const publicDir=path.join(root,'public'),buildDir=path.join(root,'build');
const out=path.join(root,'static-delivery-pilot');
const args=new Set(process.argv.slice(2));
if(process.env.REACT_APP_SEO_INDEX_MODE==='public')throw Error('Pilot cannot run in public mode');
process.env.NODE_ENV='production';process.env.REACT_APP_SEO_INDEX_MODE='staging';
process.env.REACT_APP_SITE_URL='https://findinternetnow.com';process.env.REACT_APP_MARKET_DATA_BASE_URL='/data';
const template=fs.readFileSync(path.join(buildDir,'index.html'),'utf8');
if(!/<script\b[^>]*src=["'][^"']+\.js/i.test(template)||!/<link\b[^>]*href=["'][^"']+\.css/i.test(template))throw Error('Real compiled browser JS and CSS required; run staging build:spa first');
if(!fs.existsSync(path.join(publicDir,'data/seo/locked-city-first-manifest.json')))throw Error('Full national data required');
const {build}=await import('esbuild');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fin-static-pilot-'));
try{
 const outfile=path.join(tmp,'ssr.cjs');
 await build({absWorkingDir:root,entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[{name:'pilot-ssr',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve(`./${a.path.slice(2)}`,{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}}],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
 const ssr=createRequire(import.meta.url)(outfile);
 let reads=0;ssr.setJsonFetcher(async url=>{
  if(/^https?:\/\//i.test(url))throw Error('Unexpected external build-time data: '+url);
  const file=path.resolve(publicDir,'.'+(url.startsWith('/')?url:'/'+url).split('?')[0]);
  if(!file.startsWith(publicDir+path.sep))throw Error('Unsafe data path');
  reads++;if(!fs.existsSync(file))throw new ssr.DataNotFoundError(url);
  const bytes=fs.readFileSync(file);return JSON.parse(file.endsWith('.gz')?gunzipSync(bytes).toString('utf8'):bytes.toString('utf8'));
 });
 // Write to a temp directory; replace only a complete pilot, never the real build.
 const staging=fs.mkdtempSync(path.join(root,'.fin-static-pilot-'));const results=[];
 try{
  for(const route of PILOT_ROUTES){
   try{
    const before=reads,t=performance.now(),baseline=await ssr.render(route),renderMs=performance.now()-t;
    const sourceReads=reads-before;
    const result=await ssr.render(route);checkPilotRender(route,result,baseline);
    const originalDocument=renderHtmlDocument(template,result);
    const marker='<script>window.__FIN_STATIC_PILOT_ROUTES__='+JSON.stringify(PILOT_ROUTES)+'</script>';
    const html=originalDocument.replace(/<\/head>/i,marker+'</head>');
    if(html.replace(marker,'')!==originalDocument||!html.includes(marker))throw Error('Pilot delivery marker altered document');
    const expected=assertRenderedContent(result.html,ssr.expectedContent(route,result));
    const crawler=assertCrawlerDocument(html,{canonical:process.env.REACT_APP_SITE_URL+route,noindex:true});
    const file=documentFile(staging,route);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,html);
    results.push({route,ok:true,renderMs:Math.round(renderMs),sourceReads,...expected,...crawler,...pageBytes(html,result.preload)});
   }catch(error){results.push({route,ok:false,error:error.message});}
  }
  const report={scope:'actual React SSR; same markup, metadata and hydration data as repeated on-demand render; staging only',routes:results,passed:results.filter(r=>r.ok).length,total:PILOT_ROUTES.length};
  console.log(JSON.stringify(report,null,2));
  if(results.some(r=>!r.ok)){fs.writeFileSync(path.join(root,'static-delivery-pilot-failed.json'),JSON.stringify(report,null,2));throw Error('Pilot rejected; previous output untouched');}
  fs.writeFileSync(path.join(staging,'report.json'),JSON.stringify(report,null,2));fs.writeFileSync(path.join(staging,'robots.txt'),'User-agent: *\nDisallow: /\n');
  if(fs.existsSync(out))fs.rmSync(out,{recursive:true});fs.renameSync(staging,out);
 }finally{fs.rmSync(staging,{recursive:true,force:true});}
 if(args.has('--serve')){
  const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.gz':'application/octet-stream'};
  const sendFile=(res,file,head=false)=>{const stat=fs.statSync(file);res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.setHeader('Content-Length',stat.size);res.end(head?undefined:fs.readFileSync(file));};
  // Local comparison only. Baseline is opt-in via a header, not a different customer URL.
  // Requests outside pilot routes are rendered with the original SSR engine, serialized because its cache is shared.
  let queue=Promise.resolve();const server=createServer((req,res)=>{
   res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Cache-Control','no-store');
   if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
   const head=req.method==='HEAD';let u;try{u=new URL(req.url,'http://localhost');}catch{res.writeHead(400).end();return;}
   const route=staticCandidate(req.url);
   try{
    if(route&&req.headers['x-fin-pilot-mode']!=='baseline'){res.setHeader('X-FIN-Delivery','static');sendFile(res,documentFile(out,route),head);return;}
    const localRoot=u.pathname.startsWith('/data/')?publicDir:buildDir;
    const asset=path.resolve(localRoot,'.'+decodeURIComponent(u.pathname));
    if(asset.startsWith(localRoot+path.sep)&&asset!==path.join(buildDir,'index.html')&&fs.existsSync(asset)&&fs.statSync(asset).isFile()){sendFile(res,asset,head);return;}
    if(u.pathname.startsWith('/data/')||u.pathname.startsWith('/api/')){res.writeHead(404).end();return;}
    queue=queue.catch(()=>{}).then(async()=>{try{const rendered=await ssr.render(u.pathname+u.search);if(rendered.notFound){res.writeHead(404).end();return;}res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('X-FIN-Delivery','on-demand');res.end(head?undefined:renderHtmlDocument(template,rendered));}catch{res.writeHead(503).end();}});
   }catch{res.writeHead(400).end();}
  });
  server.listen(4173,'127.0.0.1',()=>console.log('Static delivery pilot: http://127.0.0.1:4173'));
  await new Promise(resolve=>{process.once('SIGINT',()=>server.close(resolve));process.once('SIGTERM',()=>server.close(resolve));});
 }
}finally{fs.rmSync(tmp,{recursive:true,force:true});}

/** Serve exact generated SSR function and build assets locally; do not call real checkout APIs. */
import fs from 'node:fs';import path from 'node:path';import {createServer} from 'node:http';import {createRequire} from 'node:module';import {gzipSync} from 'node:zlib';
const require=createRequire(import.meta.url),root=process.cwd(),build=path.join(root,'frontend/build');
const {handler}=require(path.join(root,'netlify/functions/fin-render.js'));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
const variant=process.env.FIN_ASSET_VARIANT||'baseline';
const assetDir=path.join(process.env.EVIDENCE||'/tmp','variants');
const imageCodec=variant==='combined'?'avif':variant;
const usesFonts=['fonts','combined'].includes(variant);
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(!['GET','HEAD'].includes(req.method)||url.pathname.startsWith('/api/')||url.pathname.startsWith('/.netlify/')){res.writeHead(405,{'Cache-Control':'private, no-store'}).end();return;}
  // In this isolated benchmark only, serve tested bytes at the existing hero URL.
  // Real release must use newly fingerprinted URLs and matching MIME/source types.
  if(['webp','avif'].includes(imageCodec)&&/^\/images\/national-network-hero-mobile(?:-\d+)?\.webp$/.test(url.pathname)){
   const candidate=path.join(assetDir,imageCodec,path.basename(url.pathname));
   if(fs.existsSync(candidate)){send(200,{'Content-Type':'image/'+imageCodec,'Cache-Control':'private, no-store'},fs.readFileSync(candidate));return;}
  }
  if(usesFonts&&/^\/static\/fonts\/home-(?:fin-font\.[a-f0-9]+\.woff2|fonts\.css)$/.test(url.pathname)){
   const candidate=path.join(assetDir,path.basename(url.pathname));
   if(fs.existsSync(candidate)){send(200,{'Content-Type':mime[path.extname(candidate)],'Cache-Control':'private, no-store'},fs.readFileSync(candidate));return;}
  }
  const f=path.resolve(build,'.'+decodeURIComponent(url.pathname));
  if(f.startsWith(build+path.sep)&&f!==path.join(build,'index.html')&&fs.existsSync(f)&&fs.statSync(f).isFile()){
   send(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'private, no-store'},fs.readFileSync(f));return;
  }
  const response=await handler({httpMethod:req.method,path:url.pathname,queryStringParameters:{...Object.fromEntries(url.searchParams),path:url.pathname},headers:req.headers,multiValueQueryStringParameters:Object.fromEntries([...url.searchParams.keys()].map(k=>[k,url.searchParams.getAll(k)]))});
  const body=usesFonts&&url.pathname==='/'&&!url.search&&response.statusCode===200?response.body.replace('/static/fonts/fin-fonts.60906c0c7bba6091.css','/static/fonts/home-fonts.css'):response.body;
  send(response.statusCode,response.headers,Buffer.from(body||''));
 }catch(e){console.error(e?.message);res.writeHead(500,{'Cache-Control':'private, no-store'}).end('Local audit error');}
 function send(status,headers,body){
  const h={...headers,'X-Robots-Tag':'noindex, nofollow'};
  if(req.method!=='HEAD'&&/gzip/.test(req.headers['accept-encoding']||'')&&/text\/|javascript|json|svg/.test(h['Content-Type']||'')){body=gzipSync(body);h['Content-Encoding']='gzip';h.Vary='Accept-Encoding';}
  h['Content-Length']=body.length;
  res.writeHead(status,h);res.end(req.method==='HEAD'?undefined:body);
 }
});
server.listen(Number(process.env.FIN_AUDIT_PORT||4175),'127.0.0.1',()=>console.log('SSR audit listening'));

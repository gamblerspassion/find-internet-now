/** Local-only compiled React + SSR browser audit. Never deploys or sends service requests. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(import.meta.url);
export function localAssetPath(dir,urlPath){
 let decoded;try{decoded=decodeURIComponent(urlPath);}catch{return null;}
 if(!decoded.startsWith('/')||decoded.includes('\\')||decoded.includes('\0')||decoded.split('/').some(s=>s==='..'||s==='.')||decoded.startsWith('//'))return null;
 const f=path.resolve(dir,'.'+decoded);if(!f.startsWith(path.resolve(dir)+path.sep))return null;
 try{return fs.statSync(f).isFile()&&fs.realpathSync(f).startsWith(fs.realpathSync(dir)+path.sep)?f:null;}catch{return null;}
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.csv':'text/csv','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.pmtiles':'application/octet-stream','.gz':'application/gzip'};
function exec(cmd,args,env=process.env){return new Promise((resolve,reject)=>{const p=spawn(cmd,args,{cwd:root,env,stdio:'inherit'});p.on('error',reject);p.on('exit',(code,signal)=>code===0?resolve():reject(Error(`${cmd} failed: ${code??signal}`)));});}
async function main(){
 const out=path.resolve(process.argv[2]||path.join(root,'reports','local-staging-audit'));fs.mkdirSync(out,{recursive:true});
 const env={...process.env,REACT_APP_SEO_INDEX_MODE:'staging',REACT_APP_SITE_URL:'https://findinternetnow.com',REACT_APP_MARKET_DATA_BASE_URL:'/data',REACT_APP_SPEED_DATA_BASE_URL:'',REACT_APP_GEO_DATA_BASE_URL:'',REACT_APP_COMMERCIAL_BASE_URL:'',REACT_APP_ORDER_REQUEST_ENDPOINT:'/api/order-request',REACT_APP_LEAD_ENDPOINT:'/api/internet-inquiry',REACT_APP_AVAILABILITY_ENDPOINT:'',REACT_APP_GEOCODER_ENDPOINT:'/api/location-resolve',NODE_ENV:'production'};
 Object.assign(process.env,env);
 // This is deliberately a local-only build. Full data may be copied into build/;
 // the separate national production build retains its CDN and size safeguards.
 await exec('npm',['run','build:spa'],env);
 await exec('npm',['run','build:server'],env);
 const {build}=await import('esbuild');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fin-local-staging-'));
 let server;
 try{
 const outfile=path.join(tmp,'ssr.cjs');
 await build({absWorkingDir:root,entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[{name:'local-ssr-audit',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve(`./${a.path.slice(2)}`,{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}}],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
 const ssr=require(outfile),publicDir=path.join(root,'public'),buildDir=path.join(root,'build');
 ssr.setJsonFetcher(async url=>{if(!url.startsWith('/')||url.startsWith('//'))throw Error('External JSON request blocked in local audit');const file=localAssetPath(publicDir,url.split('?')[0]);if(!file)throw new ssr.DataNotFoundError(url);const bytes=fs.readFileSync(file);return JSON.parse(file.endsWith('.gz')?gunzipSync(bytes):bytes);});
 const template=fs.readFileSync(path.join(buildDir,'index.html'),'utf8');
 server=createServer(async(req,res)=>{res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const send=(code,body,type='text/plain; charset=utf-8')=>{res.statusCode=code;res.setHeader('Content-Type',type);res.end(req.method==='HEAD'?'':body);};
 try{if(!['GET','HEAD'].includes(req.method)||/^\/(?:api|\.netlify\/functions)(?:\/|$)/.test(req.url))return send(405,'No service calls in local audit');const u=new URL(req.url,'http://127.0.0.1');if(req.url.startsWith('//')||u.origin!=='http://127.0.0.1')return send(400,'Invalid path');
 const asset=localAssetPath(buildDir,u.pathname)||localAssetPath(publicDir,u.pathname);if(asset&&u.pathname!=='/index.html'){const type=mime[path.extname(asset)]||'application/octet-stream';res.setHeader('Content-Type',type);res.setHeader('Content-Length',fs.statSync(asset).size);if(req.method==='HEAD')return res.end();return fs.createReadStream(asset).pipe(res);}
 if(!validPublicPagePath(u.pathname))return send(404,'Page not found');const page=await ssr.render(u.pathname+u.search);if(page.notFound)return send(404,'Page not found');if(page.head.noindex!==true)throw Error('Staging robots policy changed');send(200,renderHtmlDocument(template,page),'text/html; charset=utf-8');}catch(error){send(503,'Local rendering failed');console.error('Local rendering error:',error.message);}});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 const base=`http://127.0.0.1:${server.address().port}`;await exec('python3',['scripts/audit-commercial-browser.py',base,path.join(out,'browser')],env);
 }finally{if(server)await new Promise(resolve=>server.close(resolve));fs.rmSync(tmp,{recursive:true,force:true});}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();

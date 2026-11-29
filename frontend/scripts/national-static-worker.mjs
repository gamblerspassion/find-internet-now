import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {gunzipSync} from 'node:zlib';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
import {assertRenderedContent,assertCrawlerDocument} from './html-crawl-contract.mjs';
import {documentPath,atomicWrite,stats,validateDocument} from './national-static-lib.mjs';
const [bundle,publicDir,templatePath,documents,origin]=process.argv.slice(2);
const ssr=createRequire(import.meta.url)(bundle),template=fs.readFileSync(templatePath,'utf8');
ssr.setJsonFetcher(async url=>{
 const bases=[process.env.REACT_APP_MARKET_DATA_BASE_URL||'/data',process.env.REACT_APP_COMMERCIAL_BASE_URL,process.env.REACT_APP_SPEED_DATA_BASE_URL,process.env.REACT_APP_GEO_DATA_BASE_URL].filter(Boolean).map(b=>b.replace(/\/+$/,''));
 const base=[...new Set(bases)].sort((a,b)=>b.length-a.length).find(b=>url.startsWith(b+'/'));
 if(!base)throw Error('Unexpected build data URL: '+url);
 const relative=url.slice(base.length+1).split('?')[0];
 const f=path.resolve(publicDir,'data',relative);if(!f.startsWith(path.join(publicDir,'data')+path.sep))throw Error('Unsafe build data path');
 if(!fs.existsSync(f))throw new ssr.DataNotFoundError(url);
 const b=fs.readFileSync(f);return JSON.parse(f.endsWith('.gz')?gunzipSync(b).toString('utf8'):b.toString('utf8'));
});
// SSR cache is process-local; never render two routes concurrently in this worker.
process.on('message',async records=>{for(const r of records){let entry={...r,status:'ok'};try{const start=performance.now();const result=await ssr.render(r.route);validateDocument(result,r,origin);const html=renderHtmlDocument(template,result);assertRenderedContent(result.html,ssr.expectedContent(r.route,result));assertCrawlerDocument(html,{canonical:origin+r.route,noindex:!r.approved});const metrics=stats(html,result.preload);atomicWrite(documentPath(documents,r.route),html);Object.assign(entry,metrics,{renderMs:Math.round(performance.now()-start)});}catch(e){entry={...r,status:'failed',error:String(e.message||e)};}await new Promise((resolve,reject)=>process.send(entry,e=>e?reject(e):resolve()));}process.disconnect();});

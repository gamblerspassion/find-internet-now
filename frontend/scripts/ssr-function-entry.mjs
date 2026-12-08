/** Source for the on-demand, cached national HTML endpoint. Compiled with React
 * and the existing SSR entry into a Netlify Node function by build-render-function.mjs.
 */
import { render, setJsonFetcher } from '../src/ssr/entry-server.jsx';
import { loaderForPath } from '../src/data/routeLoaders.js';
import { DataNotFoundError } from '../src/data/client/http.ts';
import {createHash} from 'node:crypto';
import approval from '../src/seo/publication-approval.json';
import migration from '../src/seo/locked-zip-migration-candidates.json';
import {makeZipMigrationPolicy} from '../src/seo/zipMigrationPolicy.mjs';
import { TEMPLATE } from './generated-ssr-template.mjs';

import { renderHtmlDocument } from '../src/ssr/htmlDocument.mjs';
import { validPublicPagePath } from '../src/ssr/publicPaths.mjs';
import { documentResponseHeaders } from '../src/ssr/responsePolicy.mjs';
import {canMemoHome,createHomeDocumentMemo} from '../src/ssr/homeDocumentMemo.mjs';
const homeMemo=createHomeDocumentMemo();
const migrationDigest=createHash("sha256").update(JSON.stringify(migration)).digest("hex");
const zipMigration=makeZipMigrationPolicy(approval,migration,process.env.REACT_APP_SITE_URL,process.env.REACT_APP_SEO_INDEX_MODE,migrationDigest);
let configured=false;
function configure() {
  if(configured)return;
  // A public build reads small immutable JSON assets from the user's public
  // data Worker/CDN. Do not load 704 MB of raw data into a serverless bundle.
  const origin=(process.env.FIN_PUBLIC_DATA_ORIGIN||'').replace(/\/$/,'');
  if(!/^https:\/\/[^/]+/.test(origin))throw new Error('FIN_PUBLIC_DATA_ORIGIN (HTTPS data Worker/CDN) is required.');
  setJsonFetcher(async (url)=>{
    const target=/^https:\/\//.test(url)?url:`${origin}${url.startsWith('/')?'':'/'}${url}`;
    // Retry a stalled or transient public data GET once within the existing
    // 12-second fetch budget. Never turn missing data into a successful page.
    const deadline=performance.now()+12000;
    for(let attempt=0;attempt<2;attempt++){
      const remaining=Math.floor(deadline-performance.now());
      if(remaining<=0)throw new Error('Data request timed out.');
      let res;
      try {
        res=await fetch(target,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(attempt===0?Math.min(6000,remaining):remaining)});
      } catch(error) {
        if(attempt===0 && deadline-performance.now()>200){await new Promise(resolve=>setTimeout(resolve,100));continue;}
        throw error;
      }
      if(res.status===404)throw new DataNotFoundError(url);
      if(!res.ok){
        if(attempt===0 && [408,429,500,502,503,504].includes(res.status) && deadline-performance.now()>200){
          await res.body?.cancel().catch(()=>{});
          await new Promise(resolve=>setTimeout(resolve,100));continue;
        }
        throw new Error(`Data request failed (${res.status}).`);
      }
      const ct=res.headers.get('content-type')||'';
      if(!ct.includes('json'))throw new Error('Unexpected data response type.');
      try {return await res.json();}
      catch(error){
        if(attempt===0 && (error?.name==='AbortError'||error?.name==='TimeoutError'||error instanceof TypeError) && deadline-performance.now()>200){await new Promise(resolve=>setTimeout(resolve,100));continue;}
        throw error;
      }
    }
    throw new Error('Data request temporarily unavailable.');
  });
  configured=true;
}
function result(statusCode, body, contentType='text/plain; charset=utf-8', options={}) {
  return {statusCode,headers:documentResponseHeaders(statusCode,{...options,contentType}),body:options.head?'':body};
}
export async function handler(event) {
  if(!['GET','HEAD'].includes(event.httpMethod))return result(405,'Method not allowed');
  const requested=event.queryStringParameters?.path || event.path || '';
  const opts={query:event.queryStringParameters,head:event.httpMethod==='HEAD'};
  if(!validPublicPagePath(requested))return result(404,'Page not found',undefined,opts);
  const path=requested.replace(/\/+$/,'')||'/';
  if(!loaderForPath(path))return result(404,'Page not found',undefined,opts);
  const redirect=zipMigration(path,event.queryStringParameters);
  if(redirect)return {statusCode:301,headers:{Location:redirect,'Cache-Control':'public, max-age=300'},body:''};
  try{
    configure();
    const safeQuery=new URLSearchParams();
    for(const [key,value] of Object.entries(event.queryStringParameters||{})){
      if(typeof value!=="string")continue;
      if(key==="zip"&&/^\d{5}$/.test(value)||key==="provider"&&/^[a-z0-9-]{1,60}$/.test(value)||key==="intent"&&/^[a-z-]{1,30}$/.test(value)||key==="lookup"&&value==="1")safeQuery.set(key,value);
    }
    const started=performance.now();
    const renderDocument=async()=>{
      const rendered=await render(path+(safeQuery.size?"?"+safeQuery.toString():""));
      if(rendered.notFound)return result(404,'Page not found',undefined,{...opts,head:false});
      if(!rendered.head?.title || !rendered.head?.description)return result(503,'Page metadata temporarily unavailable',undefined,{...opts,head:false});
      const body=renderHtmlDocument(TEMPLATE,rendered);
      return result(200,body,'text/html; charset=utf-8',{...opts,head:false,noindex:rendered.head.noindex!==false});
    };
    const response=canMemoHome(path,event)?await homeMemo.get(renderDocument):{...await renderDocument(),memo:'bypass'};
    const {memo,...output}=response;
    return {...output,body:opts.head?'':output.body,headers:{...output.headers,'Server-Timing':`fin-render;dur=${(performance.now()-started).toFixed(1)}, fin-home-memo;desc="${memo}"`}};
  }catch(error){console.error('Website page failed:',path,error?.message||error);return result(503,'Page temporarily unavailable',undefined,opts);}
}

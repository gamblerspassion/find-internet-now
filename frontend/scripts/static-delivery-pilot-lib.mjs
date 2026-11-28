import path from 'node:path';
import {gzipSync,brotliCompressSync,constants} from 'node:zlib';
import {createHash} from 'node:crypto';
export const PILOT_ROUTES=Object.freeze(['/', '/internet/oh/cincinnati','/internet/oh/forest-park','/zip/45240','/zip/43230','/zip/40517','/internet/oh/cincinnati/areas/avondale','/internet/oh','/providers/frontier','/compare/att-vs-xfinity']);
export function documentFile(root,route){
 if(typeof route!=='string'||!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route)||route.split('/').some(x=>x==='..'||x==='.' ))throw Error('Invalid pilot route: '+route);
 return path.join(root,...route.split('/').filter(Boolean),'index.html');
}
export function staticCandidate(url,allowlist=PILOT_ROUTES){
 // Query-specific views stay with the original route renderer. No URL mutation.
 const u=new URL(url,'http://localhost');if(u.origin!=='http://localhost'||u.search||u.hash)return null;
 const route=u.pathname.replace(/\/+$/,'')||'/';return allowlist.includes(route)?route:null;
}
export function pageBytes(html,preload={}){
 const body=Buffer.from(html);return {htmlBytes:body.length,gzipBytes:gzipSync(body).length,brotliBytes:brotliCompressSync(body,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}).length,preloadBytes:Buffer.byteLength(JSON.stringify(preload)),sha256:createHash('sha256').update(body).digest('hex')};
}
export function checkPilotRender(route,result,baseline){
 if(result.notFound||!result.html?.trim()||!result.head?.title||!result.head?.description||result.head.noindex!==true)throw Error('Incomplete staging render: '+route);
 if(result.html!==baseline.html||JSON.stringify(result.head)!==JSON.stringify(baseline.head)||JSON.stringify(result.preload)!==JSON.stringify(baseline.preload))throw Error('Repeat render parity failed: '+route);
 if(/data-testid="page-loading"/.test(result.html))throw Error('Initial page-loading state: '+route);
 return true;
}

/** Real SSR content parity for all available state routes, including expansion controls. */
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {gunzipSync,gzipSync} from 'node:zlib';import assert from 'node:assert/strict';
import {build} from 'esbuild';
const root=process.cwd(),label=process.argv[2],output=process.argv[3];if(!['baseline','candidate'].includes(label)||!output)throw Error('Missing audit arguments');
const file=path.resolve(output,label+'-state-ssr.cjs');
const alias={name:'state-parity',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve('./'+a.path.slice(2),{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}};
await build({entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node22',outfile:file,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[alias],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
const ssr=createRequire(import.meta.url)(file);const pub=path.join(root,'public');
ssr.setJsonFetcher(async url=>{const f=path.resolve(pub,'.'+(url.startsWith('/')?url:'/'+url).split('?')[0]);if(!f.startsWith(pub+path.sep))throw Error('Unsafe path');if(!fs.existsSync(f))throw new ssr.DataNotFoundError(url);const b=fs.readFileSync(f);return JSON.parse(f.endsWith('.gz')?gunzipSync(b).toString('utf8'):b.toString('utf8'));});
const hash=value=>createHash('sha256').update(value).digest('hex');
const rows=[];
const states=[...fs.readFileSync('src/config/states.ts','utf8').matchAll(/\b([A-Z]{2}):\s*"/g)].map(m=>m[1]);assert.equal(states.length,56);
for(const state of states){
 const route='/internet/'+state.toLowerCase();
 try{
  const r=await ssr.render(route);const d=r.preload?.['state:'+state];
  if(r.notFound||!d?.overview){rows.push({state,route,status:'notFound'});continue;}
  assert.ok(r.head?.title&&r.head?.description&&r.head.noindex===true);
  const {registry,...other}=d;const ids=new Set(d.overview.networkRollup.map(x=>x.providerId));
  const used=Object.fromEntries(Object.entries(registry).filter(([id])=>ids.has(id)));
  if(label==='candidate')assert.deepEqual(registry,used);
  const payload=JSON.stringify(r.preload);
  rows.push({state,route,status:'ok',htmlSha:hash(r.html),headSha:hash(JSON.stringify(r.head)),otherDataSha:hash(JSON.stringify(other)),usedRegistrySha:hash(JSON.stringify(used)),networkCount:d.overview.networkRollup.length,registryCount:Object.keys(registry).length,hydrationBytes:Buffer.byteLength(payload),hydrationGzipBytes:gzipSync(payload).length});
 }catch(e){rows.push({state,route,status:'error',error:e.message});}
}
fs.writeFileSync(path.join(output,label+'-state-results.json'),JSON.stringify(rows,null,2));fs.rmSync(file,{force:true});
console.log(JSON.stringify({label,ok:rows.filter(r=>r.status==='ok').length,notFound:rows.filter(r=>r.status!=='ok')}));

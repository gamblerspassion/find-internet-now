/** Render actual React HTML offline and preserve directed canonical link edges.
 * No live crawl, deploy, customer traffic or checkout activity. */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {once} from 'node:events';
import {build} from 'esbuild';
import {productionPublicationPlan} from './production-publication-plan.mjs';
import {KEYWORD_MARKETS} from '../src/content/keywordMarketPriorities.mjs';
import {LOCAL_TOPICS} from '../src/content/localShoppingSeo.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
const root=path.resolve(import.meta.dirname,'..'),publicDir=path.join(root,'public');
const out=process.env.FIN_RENDER_GRAPH_DIR||path.join(root,'phase1-rendered-graph');
fs.mkdirSync(out,{recursive:true});
const origin='https://findinternetnow.com',plan=productionPublicationPlan(root),paths=plan.candidatePaths,ids=new Map(paths.map((p,i)=>[p,i]));
const family=new Map(Object.entries(plan.familyPaths).flatMap(([k,v])=>v.map(p=>[p,k])));
const supplement=JSON.parse(fs.readFileSync(path.join(root,'src/content/stateCityDirectorySupplement.json'),'utf8'));
const approval=JSON.parse(fs.readFileSync(path.join(root,'src/seo/publication-approval.json'),'utf8'));
if(approval.approvedPaths?.length!==paths.length||approval.approvedPaths.some((p,i)=>p!==paths[i]))throw Error('Run production authorization locally before auditing');
process.env.NODE_ENV='production';process.env.REACT_APP_SEO_INDEX_MODE='public';process.env.REACT_APP_SITE_URL=origin;process.env.REACT_APP_MARKET_DATA_BASE_URL='/data';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fin-link-graph-')),bundle=path.join(temp,'ssr.cjs');
const statesOnly=process.argv.includes('--states-only');
const guidesOnly=process.argv.includes('--guides-only');
const targeted=statesOnly||guidesOnly;
const guidePaths=plan.familyPaths.local_guide||[];
const guideParents=[...new Set(guidePaths.map(p=>p.replace('/local-guides/','/internet/').split('/').slice(0,4).join('/')))];
const requested=statesOnly?paths.filter(p=>/^\/internet\/[a-z]{2}$/.test(p)):guidesOnly?[...guideParents,...guidePaths]:paths;
const attr=(tag,name)=>{const re=/\s+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;for(const m of tag.matchAll(re))if(m[1].toLowerCase()===name)return (m[2]??m[3]??m[4]??'').replaceAll('&amp;','&');return null;};
function links(html,route){
 const clean=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const byTarget=new Map(),other=new Set(),queries=new Set(),brokenSyntax=new Set();let region='body';
 for(const [tag] of clean.matchAll(/<\/?(?:header|footer|main)\b[^>]*>|<a\b(?:[^<>"']|"[^"]*"|'[^']*')*>/gi)){
  if(/^<header\b/i.test(tag)){region='header';continue;}if(/^<footer\b/i.test(tag)){region='footer';continue;}if(/^<\/(?:header|footer)>/i.test(tag)||/^<main\b/i.test(tag)){region='body';continue;}
  if(!/^<a\b/i.test(tag))continue;
  const href=attr(tag,'href');if(!href||href.startsWith('#')||/\bnofollow\b/i.test(attr(tag,'rel')||''))continue;
  let u;try{u=new URL(href,origin+route);}catch{brokenSyntax.add(href);continue;}if(u.origin!==origin||!/^https?:$/.test(u.protocol))continue;
  const p=u.pathname.replace(/\/+$/,'')||'/';if(!validPublicPagePath(p))continue;
  if(u.search)queries.add(p);
  // Parameterized shopping links are preserved separately; do not count them as direct canonical links.
  if(u.search)continue;
  if(p===route)continue;const target=ids.get(p);if(target===undefined){other.add(p);continue;}
  const flag=region==='header'?1:region==='footer'?2:4;byTarget.set(target,(byTarget.get(target)||0)|flag);
 }
 return {byTarget,other,queries,brokenSyntax};
}
try{
 await build({absWorkingDir:root,entryPoints:[path.join(root,'scripts/seo-render-audit-entry.jsx')],bundle:true,platform:'node',format:'cjs',target:'node20',outfile:bundle,jsx:'automatic',loader:{'.js':'jsx','.css':'empty','.svg':'empty','.png':'empty','.webp':'empty'},plugins:[{name:'offline-ssr',setup(b){b.onResolve({filter:/^@\//},a=>b.resolve('./'+a.path.slice(2),{resolveDir:path.join(root,'src'),kind:a.kind}));b.onResolve({filter:/^(?:maplibre-gl|pmtiles)$/},a=>({path:a.path,namespace:'map-stub'}));b.onLoad({filter:/.*/,namespace:'map-stub'},()=>({contents:'module.exports={};',loader:'js'}));}}],define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
 const ssr=createRequire(import.meta.url)(bundle);
 ssr.setJsonFetcher(async url=>{if(/^https?:\/\//i.test(url))throw Error('Unexpected external fetch');const file=path.resolve(publicDir,'.'+(url.startsWith('/')?url:'/'+url).split('?')[0]);if(!file.startsWith(publicDir+path.sep))throw Error('Unsafe data path');if(!fs.existsSync(file))throw new ssr.DataNotFoundError(url);const bytes=fs.readFileSync(file);return JSON.parse(file.endsWith('.gz')?gunzipSync(bytes).toString('utf8'):bytes.toString('utf8'));});
 if(process.argv.includes('--expansion-candidates')){
  const routes=Object.values(KEYWORD_MARKETS).filter(x=>x.route.includes('/')).sort((a,b)=>a.rank-b.rank);
  const results=[];
  for(const market of routes){const parent='/internet/'+market.route;
   if(!ids.has(parent)){results.push({parent,rank:market.rank,status:'MISSING_CANONICAL_CITY'});continue;}
   try{const page=await ssr.render(parent);if(page.notFound)throw Error('parent not found');
    for(const topic of Object.keys(LOCAL_TOPICS)){const route='/local-guides/'+market.route+'/'+topic;
      const evidence=ssr.auditLocalGuideEvidence(route,page);
      results.push({...evidence,rank:market.rank,alreadyCanonical:ids.has(route)});
    }
   }catch(e){results.push({parent,rank:market.rank,status:'RENDER_ERROR',error:String(e.message||e)});}
  }
  const eligible=results.filter(r=>r.ready&&!r.alreadyCanonical);
  const summary={markets:routes.length,candidates:results.filter(r=>r.route).length,existing:results.filter(r=>r.alreadyCanonical).length,newEvidenceReady:eligible.length,byTopic:Object.fromEntries(Object.keys(LOCAL_TOPICS).map(t=>[t,eligible.filter(r=>r.route.endsWith('/'+t)).length])),missingParents:results.filter(r=>r.status==='MISSING_CANONICAL_CITY'),errors:results.filter(r=>r.status==='RENDER_ERROR')};
  fs.writeFileSync(path.join(out,'expansion-candidates.json'),JSON.stringify({summary,results},null,2));console.log('LOCAL_EXPANSION_CANDIDATES '+JSON.stringify(summary));console.log('LOCAL_EXPANSION_READY '+JSON.stringify(eligible.map(r=>({route:r.route,rank:r.rank,brands:r.brands,pricedZips:r.pricedZips,pricedTiers:r.pricedTiers}))));
  if(summary.errors.length)process.exitCode=1;
 }else{
 const stream=fs.createWriteStream(path.join(out,'edges.ndjson')),adj=Array.from({length:paths.length},()=>null),incoming=new Uint32Array(paths.length),bodyIncoming=new Uint32Array(paths.length);
 const errors=[],outside=new Map(),queryTargets=new Map(),stateChecks=[],guideEvidence=[],opaqueAreas=new Map(),titles=new Map(),descriptions=new Map(),metadataIssues=[];let success=0,edgeCount=0,querySources=0;
 for(const route of requested){try{
  const page=await ssr.render(route);if(page.notFound||page.head.noindex!==false||page.head.canonical!==origin+route)throw Error('Not found, wrong canonical or noindex');
  const {byTarget,other,queries}=links(page.html,route),i=ids.get(route);
  if(!targeted||(guidesOnly&&route.startsWith('/local-guides/'))){for(const [field,store] of [['title',titles],['description',descriptions]]){const value=String(page.head[field]||'').trim();if(!value)metadataIssues.push({route,field,issue:'missing'});else{const k=value.toLowerCase().replace(/\s+/g,' '),rows=store.get(k)||[];rows.push(route);store.set(k,rows);}}}
  if(!statesOnly&&!guidesOnly&&family.get(route)==='neighborhood'){const opaque=ssr.auditOpaqueAreaIdentity(route,page);if(opaque)opaqueAreas.set(route,opaque);}
  if(guidesOnly&&route.startsWith('/local-guides/')){const e=ssr.auditLocalGuideEvidence(route,page);guideEvidence.push({...e,linkedFromParent:Boolean(adj[ids.get(e.parent)]?.includes(i)),hasShoppingDashboard:page.html.includes('data-testid="local-shopping-dashboard"')});}
  adj[i]=Uint32Array.from(byTarget.keys());success++;if(queries.size)querySources++;for(const p of queries){const r=queryTargets.get(p)||{count:0,canonical:ids.has(p),examples:[]};r.count++;if(r.examples.length<3)r.examples.push(route);queryTargets.set(p,r);}
  for(const [j,flag] of byTarget){incoming[j]++;if(flag&4)bodyIncoming[j]++;edgeCount++;}
  for(const p of other){const r=outside.get(p)||{count:0,examples:[]};r.count++;if(r.examples.length<3)r.examples.push(route);outside.set(p,r);}
  if(!stream.write(JSON.stringify({source:i,targets:[...byTarget]})+'\n'))await once(stream,'drain');
  if(/^\/internet\/[a-z]{2}$/.test(route)){const st=route.split('/')[2].toUpperCase(),expected=plan.familyPaths.city.filter(p=>p.startsWith(route+'/')),missing=expected.filter(p=>!byTarget.has(ids.get(p)));const restored=(supplement[st]||[]).map(x=>x.url);stateChecks.push({state:st,expected:expected.length,missing,restored:restored.filter(p=>byTarget.has(ids.get(p))).length,restoredExpected:restored.length});}
 }catch(e){errors.push({route,error:String(e.message||e).slice(0,250)});}
 if((success+errors.length)%5000===0)console.log('RENDER_PROGRESS',success,errors.length);
 }
 stream.end();await once(stream,'finish');
 const depth=new Int32Array(paths.length).fill(-1),queue=[ids.get('/')];depth[queue[0]]=0;
 for(let i=0;i<queue.length;i++){const n=queue[i];for(const j of adj[n]||[]){if(depth[j]===-1){depth[j]=depth[n]+1;queue.push(j);}}}
 const grouped={},hist={};for(let i=0;i<paths.length;i++){const f=family.get(paths[i]),g=grouped[f]??={total:0,rendered:0,withoutIncoming:0,withoutBodyIncoming:0,unreachable:0};g.total++;g.singleIncoming=(g.singleIncoming||0)+Number(incoming[i]===1);g.twoIncoming=(g.twoIncoming||0)+Number(incoming[i]===2);g.bodyIncomingTotal=(g.bodyIncomingTotal||0)+bodyIncoming[i];if(adj[i])g.rendered++;if(!incoming[i]&&paths[i]!=='/')g.withoutIncoming++;if(!bodyIncoming[i]&&paths[i]!=='/')g.withoutBodyIncoming++;if(depth[i]===-1)g.unreachable++;hist[depth[i]]=(hist[depth[i]]||0)+1;}
 const summary={scope:statesOnly?'state hubs only':guidesOnly?'local shopping guides and parent cities':'all canonical routes',expected:requested.length,success,errors:errors.length,distinctCanonicalEdges:edgeCount,bodyEdges:bodyIncoming.reduce((a,b)=>a+b,0),singleIncoming:incoming.reduce((a,b)=>a+Number(b===1),0),twoIncoming:incoming.reduce((a,b)=>a+Number(b===2),0),querySources,distinctParameterizedTargets:queryTargets.size,canonicalParameterizedTargets:[...queryTargets.values()].filter(r=>r.canonical).length,stateChecks:stateChecks.map(x=>({...x,missingCount:x.missing.length,missing:x.missing.slice(0,10)})),...(targeted?{}:{depthHistogram:hist,byFamily:grouped,unreachable:paths.filter((p,i)=>depth[i]===-1).length,withoutIncoming:paths.filter((p,i)=>!incoming[i]&&p!=='/').length,unresolvedOutside:outside.size})};
 fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify(paths));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));fs.writeFileSync(path.join(out,'errors.json'),JSON.stringify(errors,null,2));fs.writeFileSync(path.join(out,'outside-canonical.json'),JSON.stringify([...outside],null,2));fs.writeFileSync(path.join(out,'parameterized-destinations.json'),JSON.stringify([...queryTargets],null,2));
 if(!targeted)fs.writeFileSync(path.join(out,'route-metrics.ndjson'),paths.map((route,i)=>JSON.stringify({route,family:family.get(route),rendered:Boolean(adj[i]),incoming:incoming[i],bodyIncoming:bodyIncoming[i],depth:depth[i]})).join('\n')+'\n');
 console.log('PHASE1_RENDERED_GRAPH '+JSON.stringify(summary));
 if(!targeted){
  const unreachable=paths.filter((p,i)=>depth[i]===-1),orphans=paths.filter((p,i)=>!incoming[i]&&p!=='/'),unexpected=unreachable.filter(p=>!opaqueAreas.has(p));
  const exceptions=unreachable.filter(p=>opaqueAreas.has(p)).map(p=>opaqueAreas.get(p));
  const byParent={};for(const e of exceptions)byParent[e.parent]=(byParent[e.parent]||0)+1;
  const duplicateGroups=store=>[...store].filter(([,rows])=>rows.length>1).map(([value,routes])=>({value,routes}));
  const duplicateTitles=duplicateGroups(titles),duplicateDescriptions=duplicateGroups(descriptions);
  fs.writeFileSync(path.join(out,'metadata-review.json'),JSON.stringify({missing:metadataIssues,duplicateTitles,duplicateDescriptions},null,2));
  console.log('FINAL_METADATA_REVIEW '+JSON.stringify({missing:metadataIssues.length,duplicateTitleGroups:duplicateTitles.length,duplicateDescriptionGroups:duplicateDescriptions.length,duplicateTitleSample:duplicateTitles.slice(0,5)}));
  const maxDepth=Math.max(...depth),failed=metadataIssues.length>0||errors.length!==0||success!==paths.length||paths.length!==55994||stateChecks.some(s=>s.missing.length||s.restored!==s.restoredExpected)||unexpected.length>0||orphans.some(p=>!opaqueAreas.has(p))||exceptions.length>255||maxDepth>3;
  const gate={passed:!failed,total:paths.length,reachable:paths.length-unreachable.length,maxDepth,opaqueExceptions:exceptions.length,byParent,unexpectedUnreachable:unexpected,unexpectedOrphans:orphans.filter(p=>!opaqueAreas.has(p)),renderErrors:errors.length};
  fs.writeFileSync(path.join(out,'known-opaque-exceptions.json'),JSON.stringify(exceptions,null,2));
  fs.writeFileSync(path.join(out,'release-link-gate.json'),JSON.stringify(gate,null,2));
  console.log('PHASE1_RELEASE_LINK_GATE '+JSON.stringify(gate));
  if(failed)process.exitCode=1;
 }
 if(guidesOnly){const duplicateGuideDescriptions=[...descriptions].filter(([,routes])=>routes.length>1).map(([description,routes])=>({description,routes}));console.log('LOCAL_GUIDE_METADATA_GATE '+JSON.stringify({missing:metadataIssues.length,duplicateDescriptionGroups:duplicateGuideDescriptions.length,duplicates:duplicateGuideDescriptions}));if(metadataIssues.length||duplicateGuideDescriptions.length)process.exitCode=1;const result={total:guideEvidence.length,ready:guideEvidence.filter(r=>r.ready).length,usable:guideEvidence.filter(r=>r.usable).length,linked:guideEvidence.filter(r=>r.linkedFromParent).length,held:guideEvidence.filter(r=>!r.ready).length,heldDetails:guideEvidence.filter(r=>!r.ready||!r.linkedFromParent),errors};fs.writeFileSync(path.join(out,'guide-evidence.json'),JSON.stringify(guideEvidence,null,2));console.log('RENDERED_LOCAL_GUIDE_EVIDENCE '+JSON.stringify(result));if(errors.length||guideEvidence.length!==guidePaths.length||guideEvidence.some(r=>!r.hasShoppingDashboard||(r.usable&&!r.linkedFromParent)))process.exitCode=1;}
 if(statesOnly&&(errors.length||stateChecks.some(s=>s.missing.length||s.restored!==s.restoredExpected)))process.exitCode=1;
} }finally{fs.rmSync(temp,{recursive:true,force:true});}

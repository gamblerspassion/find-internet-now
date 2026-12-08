import fs from 'node:fs';import path from 'node:path';
import {isNamedLocalityLabel} from '../src/content/namedLocalityLabel.mjs';
import {productionPublicationPlan} from './production-publication-plan.mjs';
const root=path.resolve(import.meta.dirname,'..'),D=path.join(root,'public/data'),out=path.join(root,'src/seo/generated-market-peers');
const read=p=>{const f=path.join(D,p);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;};
const plan=productionPublicationPlan(root),allowed=new Set(plan.candidatePaths),states=[...new Set(plan.familyPaths.city.map(p=>p.split('/')[2].toUpperCase()))].sort();
const cameras=new Map();const camDir=path.join(root,'public/signal/assets/camera/by-prefix');
for(const file of fs.readdirSync(camDir).filter(x=>x.endsWith('.json'))){const doc=JSON.parse(fs.readFileSync(path.join(camDir,file),'utf8'));for(const [zip,v] of Object.entries(doc.centers||{}))if(Array.isArray(v.center)&&v.center.length===2&&v.center.every(Number.isFinite))cameras.set(zip,v.center);}
const lookup=new Map((read('lookup/locations.json').zips||[]).map(z=>[z.zip,z]));
const valid=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90;
const km=(a,b)=>{const r=Math.PI/180,dy=(a[1]-b[1])*r,dx=(a[0]-b[0])*r;const x=Math.sin(dy/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dx/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(x)));};
const incoming=new Map(),count=(p)=>incoming.set(p,(incoming.get(p)||0)+1),summaries=[];fs.mkdirSync(out,{recursive:true});
const emit=(map,from,to,label)=>{if(!allowed.has(from)||!allowed.has(to)||from===to||!label)throw Error('Invalid peer '+from+' '+to);const arr=map[from]??=[];if(arr.some(x=>x.to===to))return false;arr.push({to,label});count(to);return true;};
for(const st of states){
 const lower=st.toLowerCase(),prefix='/internet/'+lower+'/',stateRows=read('national-city-first/state-city-directories/'+st+'.json')||{},directory=new Map([...stateRows.cities||[],...stateRows.phase2DraftCities||[],...stateRows.phase2AdditionalDraftCities||[]].map(x=>[x.url,x]));
 const overview=read('overviews/cities_by_state/'+st+'.json')?.cities||{},census={...read('phase2-census-guides/'+st+'.json')?.cities,...read('phase2-additional-guides/'+st+'.json')?.cities},cityRoutes=plan.familyPaths.city.filter(p=>p.startsWith(prefix)),cityRows=[],map={};
 for(const route of cityRoutes){const slug=route.split('/')[3],o=overview[slug],g=census[slug],name=directory.get(route)?.name||g?.name||o?.city;const zs=[...new Set((g?.newOverview?(g.overview?.zips||g.profiles||[]):(o?.zips||[])).map(z=>typeof z==='string'?z:z.zip).filter(z=>lookup.get(z)?.state===st))];
 const coords=zs.map(z=>cameras.get(z)).filter(valid),point=valid(g?.center)?g.center:valid(o?.center)?o.center:coords.length?coords.reduce((a,c)=>[a[0]+c[0]/coords.length,a[1]+c[1]/coords.length],[0,0]):null;
 if(name&&isNamedLocalityLabel(name)&&valid(point))cityRows.push({route,name,point,zips:new Set(zs)});}
 const ordered=cityRows.sort((a,b)=>a.point[1]-b.point[1]||a.route.localeCompare(b.route)),candidates=new Map();
 for(let i=0;i<ordered.length;i++){const a=ordered[i],near=[];for(let j=i-1;j>=0&&a.point[1]-ordered[j].point[1]<=0.75;j--){const b=ordered[j],d=km(a.point,b.point);if(d<=80)near.push({b,d});}for(let j=i+1;j<ordered.length&&ordered[j].point[1]-a.point[1]<=0.75;j++){const b=ordered[j],d=km(a.point,b.point);if(d<=80)near.push({b,d});}near.sort((x,y)=>x.d-y.d||x.b.route.localeCompare(y.b.route));candidates.set(a.route,near.slice(0,18));for(const {b} of near.slice(0,3))emit(map,a.route,b.route,b.name+', '+st);}
 // Fill low-incoming markets with real nearby peers; cap each source at six.
 for(const a of ordered)for(const {b} of candidates.get(a.route)||[]){if((incoming.get(a.route)||0)>=2)break;if((map[b.route]?.length||0)<6)emit(map,b.route,a.route,a.name+', '+st);}
 // Every named city has a state-directory link. Strengthen underlinked cities
 // with actual source coordinates, prioritizing shared ZIPs and then distance.
 // Regional fallback links are explicitly labeled as other markets in the state,
 // not a claim of adjacent geography or shared provider availability.
 const zipPeers=new Map();for(const a of ordered)for(const z of a.zips){const arr=zipPeers.get(z)||[];arr.push(a);zipPeers.set(z,arr);}
 for(const a of ordered){
  if((incoming.get(a.route)||0)>=2)continue;
  const shared=new Set([...a.zips].flatMap(z=>zipPeers.get(z)||[]));
  const ranked=ordered.filter(b=>b.route!==a.route).map(b=>({b,d:km(a.point,b.point),shared:shared.has(b)})).sort((x,y)=>Number(y.shared)-Number(x.shared)||x.d-y.d||x.b.route.localeCompare(y.b.route));
  for(const {b,d,shared:hasShared} of ranked){
   if((incoming.get(a.route)||0)>=2)break;
   if((map[b.route]?.length||0)>=12)continue;
   emit(map,b.route,a.route,a.name+', '+st+(d>80&&!hasShared?' (regional market)':''));
  }
 }
 // Use independent source ZIP membership to connect existing canonical ZIP
 // pages without opening any lookup-only URLs or creating new geographic pages.
 const canonicalZips=new Set(plan.familyPaths.zip);
 for(const a of ordered)for(const z of a.zips){const p='/zip/'+z;if(canonicalZips.has(p)&&(incoming.get(p)||0)<2&&(map[a.route]?.length||0)<14)emit(map,a.route,p,'Internet options in ZIP '+z);}
 const areas=new Map();for(const folder of ['named-local-areas','phase3-neighborhoods']){const doc=read(folder+'/state-city-index/'+st+'.json');for(const rows of Object.values(doc?.cities||{}))for(const a of rows||[]){if(allowed.has(a.url)&&isNamedLocalityLabel(a.name))areas.set(a.url,a);}}
 const groups=new Map();for(const a of areas.values()){const parent=a.url.split('/').slice(0,4).join('/');if(!allowed.has(parent))continue;const list=groups.get(parent)||[];list.push(a);groups.set(parent,list);}
 for(const [parent,group] of groups){group.sort((a,b)=>a.url.localeCompare(b.url));const parentName=directory.get(parent)?.name||overview[parent.split('/')[3]]?.city||census[parent.split('/')[3]]?.name;for(let i=0;i<group.length;i++){const a=group[i];if(group.length>1){for(let k=1;k<=Math.min(2,group.length-1);k++){const b=group[(i+k)%group.length];emit(map,a.url,b.url,b.name);}}else if(parentName){const peers=map[parent]||[];for(const b of peers.slice(0,2))emit(map,a.url,b.to,b.label);}if(parentName&&group.length===1){for(const {b} of (candidates.get(parent)||[]).slice(0,4)){if((map[b.route]?.length||0)<8&&emit(map,b.route,a.url,a.name+', '+parentName+', '+st))break;}}}}
 // State-level ZIP directories link only actual canonical postal reports in
 // that state. This supports standalone ZIPs with few city relationships.
 const stateRoute='/internet/'+lower;
 for(const p of canonicalZips){const z=p.slice(5),record=lookup.get(z);if(record?.state===st&&(incoming.get(p)||0)<2)emit(map,stateRoute,p,'Internet options in ZIP '+z);}
 // An isolated named area still has a valid regional discovery path.
 for(const [parent,group] of groups)if(group.length===1){const a=group[0];if((incoming.get(a.url)||0)===0){const name=directory.get(parent)?.name||overview[parent.split('/')[3]]?.city||census[parent.split('/')[3]]?.name;if(name)emit(map,stateRoute,a.url,a.name+', '+name);}}
 const routes=Object.keys(map).sort();const payload=Object.fromEntries(routes.map(p=>[p,map[p]]));
 fs.writeFileSync(path.join(out,lower+'.json'),JSON.stringify(payload)+'\n');summaries.push({state:st,cityTotal:cityRoutes.length,cityWithCoordinates:cityRows.length,citySources:cityRoutes.filter(p=>map[p]?.length).length,neighborhoodSources:[...areas.keys()].filter(p=>map[p]?.length).length,edges:Object.values(map).reduce((n,a)=>n+a.length,0)});
}
fs.writeFileSync(path.join(out,'index.mjs'),"const loaders={"+states.map(st=>JSON.stringify(st)+":()=>import('./"+st.toLowerCase()+".json')").join(',')+"};\nconst cache=new Map();export async function getMarketPeerLinks(state,route){const st=String(state||'').toUpperCase();if(!loaders[st])return [];if(!cache.has(st))cache.set(st,loaders[st]().then(m=>m.default||m));return (await cache.get(st))[route]||[];}\n");
const report={cityTotal:plan.familyPaths.city.length,neighborhoodTotal:plan.familyPaths.neighborhood.length,cityWithPeers:plan.familyPaths.city.filter(p=>incoming.has(p)).length,cityWithTwoPeers:plan.familyPaths.city.filter(p=>(incoming.get(p)||0)>=2).length,canonicalZipWithPeers:plan.familyPaths.zip.filter(p=>incoming.has(p)).length,neighborhoodWithPeers:plan.familyPaths.neighborhood.filter(p=>incoming.has(p)).length,edges:summaries.reduce((n,s)=>n+s.edges,0),states:summaries};console.log('MARKET_PEER_LINKS '+JSON.stringify(report));if(!report.edges||report.cityWithPeers<20000||report.neighborhoodWithPeers<10000)throw Error('Geographic peer coverage below release floor');

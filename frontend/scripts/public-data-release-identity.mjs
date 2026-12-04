/** Shared release identity for public-only data. No uploads or writes. */
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
export const FAMILIES=new Set(['local-shopping','markets','page-blueprints','overviews','lookup','providers','commercial-candidates','commercial','shopping-guidance','editorial','seo','provider-cities','provider-states','research','geo','offers','city-research','city-zip-deepdives','named-local-areas','neighborhood-research','national-city-first','phase2-census-guides','phase2-additional-guides','phase2-city-supplements','phase3-neighborhoods']);
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export function publicDataInventory(root){
 const records=[];
 function walk(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   const f=path.join(dir,e.name);
   if(e.isDirectory())walk(f);
   else if(e.isFile()&&/\.(json|csv)$/.test(e.name)){
    const relative=path.relative(root,f).split(path.sep).join('/');
    const b=fs.readFileSync(f);
    records.push({path:relative,bytes:b.length,sha256:sha256(b)});
   }else if(e.isSymbolicLink())throw Error('Unexpected data symlink: '+f);
  }
 }
 for(const family of [...FAMILIES].sort()){
  const dir=path.join(root,family);if(fs.existsSync(dir))walk(dir);
 }
 records.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
 const marketPaths=records.filter(r=>/^markets\/\d{3}\.json$/.test(r.path));
 const lookup=read('lookup/locations.json').zips;
 const zips=new Set(lookup.map(r=>r.zip));
 const lookupStates=new Map(lookup.map(r=>[r.zip,r.state]));
 for(const [zip,state] of lookupStates)if(!/^\d{5}$/.test(zip)||! /^[A-Z]{2}$/.test(state))throw Error('Invalid lookup ZIP or state '+zip);
 if(marketPaths.length!==918||lookup.length!==41730||zips.size!==41730)throw Error('National market inventory mismatch');
 const seen=new Set(),states=new Map();
 for(const r of marketPaths){
  const prefix=r.path.slice(8,11),doc=read(r.path);
  if(doc.schema!=='signal.market-shard.v1.2'||doc.prefix!==prefix)throw Error('Invalid market shard '+r.path);
  for(const [zip,m] of Object.entries(doc.markets||{})){
   if(!zips.has(zip)||seen.has(zip)||m.zip!==zip||!zip.startsWith(prefix))throw Error('Invalid or duplicate market '+zip);
   if(m.state!==lookupStates.get(zip))throw Error('Market/lookup state mismatch '+zip);
   seen.add(zip);states.set(zip,m.state);
  }
 }
 if(seen.size!==zips.size)throw Error('Incomplete national market inventory');
 // Compact shopping rows are required for every national ZIP, even when explicitly empty.
 const compactSeen=new Set();
 const compactFiles=records.filter(r=>/^local-shopping\/[A-Z]{2}\.json$/.test(r.path));
 for(const {path:relative} of compactFiles){
  const state=relative.slice(15,17),doc=read(relative);
  if(doc.schema!=='fin.local-shopping.v1'||doc.state!==state||!doc.zips||Array.isArray(doc.zips))throw Error('Invalid compact state '+state);
  for(const [zip,r] of Object.entries(doc.zips)){
   if(states.get(zip)!==state||compactSeen.has(zip)||!r||!Array.isArray(r.n)||!Array.isArray(r.p))throw Error('Unexpected or invalid compact shopping ZIP '+zip);
   compactSeen.add(zip);
  }
 }
 if(compactSeen.size!==zips.size)throw Error('Incomplete compact shopping ZIP inventory');
 if(records.length<=11000)throw Error('Incomplete public data families');
 const digest=sha256(records.map(r=>r.path+'\0'+r.sha256+'\n').join(''));
 return {records,identity:{schema:'fin.public-data-identity.v1',source_sha256:digest,source_object_count:records.length,market_shards:918,zip_records:41730}};
}
export function configuredDataOrigin(env=process.env){
 const parse=v=>{try{const u=new URL(v);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.port)throw Error();return u;}catch{throw Error('A valid public HTTPS data endpoint is required');}};
 const browser=parse(env.REACT_APP_MARKET_DATA_BASE_URL),server=parse(env.FIN_PUBLIC_DATA_ORIGIN);
 if(browser.origin!==server.origin||browser.pathname.replace(/\/$/,'')!=='/data'||server.pathname!=='/')throw Error('Browser and SSR must use the same public data origin with /data only on the browser URL');
 return server.origin;
}
export function releaseSamples(records){
 const sample=new Map();
 for(const r of records){const family=r.path.split('/')[0];if(!sample.has(family))sample.set(family,r);}
 const critical=['markets/452.json','markets/005.json','lookup/locations.json','local-shopping/OH.json','providers/registry.json','seo/locked-city-first-manifest.json','commercial-candidates/452.json','commercial/all-speed/zip/452.json'];
 return [...new Map([...sample.values(),...records.filter(r=>critical.includes(r.path))].map(r=>[r.path,r])).values()];
}
export async function verifyRemoteRelease({origin,inventory,full=false,fetcher=fetch}){
 const get=async p=>{
  const r=await fetcher(origin+'/data/'+p,{headers:{Accept:p.endsWith('.csv')?'text/csv':'application/json'},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Remote data failed '+r.status+' '+p);
  const type=r.headers.get('content-type')||'';
  if(!type.includes(p.endsWith('.csv')?'text/csv':'application/json'))throw Error('Wrong remote data content type '+p);
  return Buffer.from(await r.arrayBuffer());
 };
 const identity=JSON.parse((await get('release-identity.json')).toString('utf8'));
 for(const [k,v] of Object.entries(inventory.identity))if(identity[k]!==v)throw Error('Remote release identity mismatch: '+k);
 const checks=full?inventory.records:releaseSamples(inventory.records);
 for(let i=0;i<checks.length;i+=6)await Promise.all(checks.slice(i,i+6).map(async r=>{
  const b=await get(r.path);if(b.length!==r.bytes||sha256(b)!==r.sha256)throw Error('Remote data bytes mismatch '+r.path);
 }));
 const missing=await fetcher(origin+'/data/markets/99999.json',{redirect:'error',signal:AbortSignal.timeout(15000)});
 if(missing.status!==404)throw Error('Unknown data URL does not return 404');
 return {...inventory.identity,origin,remote_objects_verified:checks.length,full_remote_verification:full};
}

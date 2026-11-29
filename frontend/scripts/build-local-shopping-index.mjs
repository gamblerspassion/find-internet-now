import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeTechnology } from '../src/config/technologies.ts';
import { num, str } from '../src/data/schemas/guards.ts';
import { mergeZipCommercialCandidates, expandXfinityFootprint } from '../src/data/commercial/allSpeedMarketPolicy.mjs';
import { correctSpectrumTechnology, localNetworkRows } from '../src/content/localProviderVisibility.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public/data');
const read=p=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{};
const dir=path.join(root,'local-shopping');
if(!fs.existsSync(path.join(root,'markets'))) { if(process.argv.includes('--allow-stash'))process.exit(0);throw Error('Missing local market source'); }
const brands=read(path.join(root,'providers/consumer-brands.json')).brands;
const states=new Map();const prefixes=new Set(['markets','commercial-candidates','commercial/all-speed/zip'].flatMap(d=>fs.readdirSync(path.join(root,d))).filter(f=>/^\d{3}\.json$/.test(f)));
const key=(name,tech)=>String(name||'').trim().toLowerCase().replace(/\s+/g,' ')+'|'+tech;
let count=0,networkCount=0;
for(const file of [...prefixes].sort()){
 const shard=read(path.join(root,'markets',file));const baseDoc=read(path.join(root,'commercial-candidates',file));const deltaDoc=read(path.join(root,'commercial/all-speed/zip',file));
 const markets=shard.markets||{},base=baseDoc.schema==='fin-commercial-candidates-v1'?baseDoc.markets||{}:{},delta=deltaDoc.schema==='fin-all-speed-zip-overlay-v1'?deltaDoc.markets||{}:{};
 for(const zip of new Set([...Object.keys(markets),...Object.keys(base),...Object.keys(delta)])){
  const m=markets[zip], b=base[zip],d=delta[zip];const state=String(m?.state||b?.state||d?.state||'').toUpperCase();if(!/^[A-Z]{2}$/.test(state)||!/^\d{5}$/.test(zip))continue;
  const direct=m?.network_data_status==='DIRECT'&&!shard._fixture&&!m._fixture;
  const speeds=new Map();
  if(direct)for(const r of m.speed_summary||[]){const k=key(r.reporter,normalizeTechnology(r.technology)),v=num(r.reported_max_download_mbps??r.max_down_mbps);if(v!==null)speeds.set(k,Math.max(speeds.get(k)??0,v));}
  const networks=direct?(m.networks||[]).map(n=>{const providerId=str(n.provider_id)||str(n.operator_key)||str(n.frn);const providerName=str(n.provider_name)||str(n.reporter)||providerId;const technology=normalizeTechnology(n.technology??n.technology_code);return {providerId,providerName,technology,reportedCoveragePct:num(n.coverage_pct??n.reported_footprint_pct),maxDownMbps:num(n.max_down_mbps)??speeds.get(key(providerName,technology))??null};}).filter(n=>n.providerId):[];
  const feedState=String(b?.state||d?.state||'').toUpperCase();
  const existing=feedState===state?correctSpectrumTechnology(mergeZipCommercialCandidates((b?.candidates||[]).filter(c=>typeof c?.provider==='string'&&c.address_qualified===false&&['area_candidate','territory_review_required','tracked_link_address_check'].includes(c.status)),d,state),networks):[];
  const candidates=expandXfinityFootprint(existing,networks);
  const rows=localNetworkRows([{zip,networks}],brands).map(r=>[r.id,r.brandId,r.name,r.technology,r.maxDownMbps,r.reach]);
  const programs=candidates.map(c=>[c.provider,c.technology,c.rank??null,c.status,c.order_href??null]);
  if(!states.has(state))states.set(state,{});states.get(state)[zip]={n:rows,p:programs};count++;networkCount+=rows.length;
 }
}
fs.mkdirSync(dir,{recursive:true});let bytes=0,max=0;for(const [state,zips] of states){const json=JSON.stringify({schema:'fin.local-shopping.v1',state,zips});fs.writeFileSync(path.join(dir,`${state}.json`),json);bytes+=Buffer.byteLength(json);max=Math.max(max,Buffer.byteLength(json));}
console.log(JSON.stringify({states:states.size,zips:count,networkRows:networkCount,bytes,largestStateBytes:max}));

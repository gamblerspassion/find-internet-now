#!/usr/bin/env node
/** Add a clearly separated fallback shopping program list where an existing city
 * has NO direct-network partner-city rows, but the published ZIP-candidate
 * source names one or more of the owner's partner programs.
 *
 * The original `cities` (direct-network evidence) is never modified.
 * The `candidateOnlyCities` key must not be used as FCC proof or editorial
 * approval. It only permits city visitors to see already-existing ZIP options.
 * Re-running after build-partner-city-market-index.mjs is safe and idempotent.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PARTNER_PROGRAMS, getProgramByName } from '../src/data/commercial/partnerCatalog.mjs';
import { spectrumCityIsInSalesMarket } from '../src/content/territoryVisibility.mjs';
const root = path.resolve(import.meta.dirname,'..');
const data=path.join(root,'public/data');
const roster=path.join(root,'research_inputs/city-first-v1/canonical-city-zips.csv');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
// CSV cells here contain no comma-containing field; canonical route, name and
// residential ZIP strings are quoted where needed; use a safe small parser.
const csvRows=fs.readFileSync(roster,'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/);
function parseCsvLine(line){
 const cells=[];let field='',quoted=false;
 for(let i=0;i<line.length;i++){
   const c=line[i];
   if(c==='"'){if(quoted&&line[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
   else if(c===','&&!quoted){cells.push(field);field='';}
   else field+=c;
 }
 if(quoted)throw new Error('Unterminated CSV field');
 cells.push(field);return cells;
}
const headers=parseCsvLine(csvRows.shift());
const rows=csvRows.filter(Boolean).map(line=>Object.fromEntries(parseCsvLine(line).map((value,i)=>[headers[i],value])));
const permittedIds=new Set([
 't-mobile-fiber','frontier','kinetic','att-fiber','brightspeed','verizon-fios','spectrum','optimum','xfinity',
 't-mobile-home-internet','att-internet-air','starlink']);
const programMap=new Map(PARTNER_PROGRAMS.filter(p=>permittedIds.has(p.id)).map(p=>[p.id,p]));
const relevantZips=new Set(rows.flatMap(r=>(r.residential_zips||'').split('|').filter(z=>/^\d{5}$/.test(z))));
const candidates=new Map();
for(const file of fs.readdirSync(path.join(data,'commercial-candidates')).filter(f=>/^\d{3}\.json$/.test(f)).sort()){
 for(const [zip,m] of Object.entries(read(path.join(data,'commercial-candidates',file)).markets||{})){
  if(relevantZips.has(zip))candidates.set(zip,m);
 }
}
const byState=new Map();
for(const r of rows){
 const found=/^\/internet\/([a-z]{2})\/([a-z0-9-]+)$/.exec(r.canonical_url||'');
 if(!found)throw new Error(`Invalid canonical path ${r.canonical_url}`);
 const st=found[1].toUpperCase(),slug=found[2];
 if(!byState.has(st))byState.set(st,[]);
 byState.get(st).push({slug,zips:(r.residential_zips||'').split('|').filter(z=>/^\d{5}$/.test(z))});
}
const stats={rosterCities:rows.length,rosterStates:byState.size,originalDirectCitiesBefore:0,originalDirectCitiesAfter:0,
 candidateOnlyCities:0,candidateOnlyZipPrograms:0,candidateOnlyMultiProgramCities:0,
 candidateOnlyWiredCities:0,candidateOnlySatelliteOnly:0,unsupportedCandidateRows:0,
 xfinityOutOfScopeSkipped:0,spectrumOutOfScopeSkipped:0,rewrittenStates:0};
const sample=[];
for(const [st,markets] of [...byState].sort(([a],[b])=>a.localeCompare(b))){
 const file=path.join(data,'commercial/partner-city-by-state',`${st}.json`);
 const doc=read(file);
 if(doc.schema!=='fin-partner-city-candidates-v1'||doc.state!==st)throw new Error(`Incorrect commercial source ${st}`);
 const directBefore=JSON.stringify(doc.cities||{});
 stats.originalDirectCitiesBefore+=Object.keys(doc.cities||{}).length;
 const candidateOnlyCities={};
 for(const {slug,zips} of markets){
  if(doc.cities?.[slug] && Object.values(doc.cities[slug]).some(list=>Array.isArray(list)&&list.length))continue;
  const group=new Map();
  for(const zip of zips){
   const market=candidates.get(zip);
   if(market?.state!==st)continue;
   for(const c of market?.candidates||[]){
    if(!['area_candidate','tracked_link_address_check'].includes(c.status))continue;
    const p=getProgramByName(c.provider);
    if(!p||!programMap.has(p.id)){stats.unsupportedCandidateRows++;continue;}
    if(p.id==='xfinity'&&!['OH','IN'].includes(st)){stats.xfinityOutOfScopeSkipped++;continue;}
    if(p.id==='spectrum'&&!spectrumCityIsInSalesMarket(st,slug)){stats.spectrumOutOfScopeSkipped++;continue;}
    // Starlink's one external checkout is checked against its known exact URL.
    if(p.id==='starlink' && c.order_href!==p.checkout?.href)continue;
    const entry=group.get(p.id)||{programId:p.id,brandId:p.brandId,rank:p.rank,
      zips:[],candidateBasis:'ZIP_PROVIDER_CANDIDATE_ONLY'};
    if(!entry.zips.includes(zip))entry.zips.push(zip);
    group.set(p.id,entry);
   }
  }
  if(group.size===0)continue;
  const brandGroup={};
  for(const item of [...group.values()].sort((a,b)=>(a.rank??9999)-(b.rank??9999)||a.programId.localeCompare(b.programId))){
   item.zips.sort();(brandGroup[item.brandId]??=[]).push(item);
   stats.candidateOnlyZipPrograms+=item.zips.length;
  }
  candidateOnlyCities[slug]=brandGroup;
  stats.candidateOnlyCities++;
  if(group.size>1)stats.candidateOnlyMultiProgramCities++;
  if([...group.keys()].some(id=>!['starlink','att-internet-air','t-mobile-home-internet'].includes(id)))stats.candidateOnlyWiredCities++;
  if(group.size===1&&group.has('starlink'))stats.candidateOnlySatelliteOnly++;
  if(sample.length<25)sample.push({path:`/internet/${st.toLowerCase()}/${slug}`,programs:[...group.keys()]});
 }
 if(JSON.stringify(doc.cities||{})!==directBefore)throw new Error(`Unexpected direct source mutation ${st}`);
 doc.candidateOnlyCities=candidateOnlyCities;
 doc.candidateOnlyBasis='EXISTING_2026_11_14_ZIP_PROVIDER_CANDIDATES_NOT_DIRECT_NETWORK_PROOF';
 const output=JSON.stringify(doc)+'\n';
 if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==output){fs.writeFileSync(file,output);stats.rewrittenStates++;}
 stats.originalDirectCitiesAfter+=Object.keys(doc.cities||{}).length;
}
if(stats.rosterCities!==26702||stats.originalDirectCitiesBefore!==stats.originalDirectCitiesAfter)throw new Error('Roster/direct-evidence integrity failure');
const audit={schema:'fin-city-candidate-only-options-v1',date:'2026-11-23',stats,sample,
 provenance:'Existing public/data/commercial-candidates ZIP entries, matched to locked V1 city ZIPs and owner partner catalog',
 safeguards:'Separate from direct-network cities. Never counted as original local editorial findings or city SEO approval; Xfinity scope OH/IN, Spectrum established sales market. No redirects/indexing changes.'};
const out=path.join(root,'release-evidence/city-first-editorial');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'candidate-only-programs-manifest.json'),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify(stats,null,2));

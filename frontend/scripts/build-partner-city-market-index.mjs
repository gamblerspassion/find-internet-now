#!/usr/bin/env node
/** Crosswalk exact owner-supplied ZIP candidates to source-direct city/brand records.
 * No FCC reporter or historical price can create a retail program on its own.
 */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { getProgramForCandidate, PARTNER_PROGRAMS } from '../src/data/commercial/partnerCatalog.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public/data');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const brands=read('providers/consumer-brands.json').brands;
const brandForId=Object.fromEntries(Object.entries(brands).flatMap(([id,b])=>(b.operator_ids||[]).map(operator=>[operator,id])));
const programByZip=new Map();
const counts={eligibleCandidateZipPrograms:0, unsupportedCandidateZipPrograms:0, contextOnlySkipped:0, zipMarketsChecked:0};
const prefixFiles=fs.readdirSync(path.join(root,'markets')).filter(f=>/^\d{3}\.json$/.test(f)).sort();
for (const f of prefixFiles){
 const markets=read(`markets/${f}`).markets;
 const candidatePath=path.join(root,'commercial-candidates',f);
 const candidate=fs.existsSync(candidatePath)?read(`commercial-candidates/${f}`).markets:{};
 for (const [zip,m] of Object.entries(markets)){
  counts.zipMarketsChecked++;
  if (m.network_data_status!=='DIRECT') {counts.contextOnlySkipped++;continue;}
  const networks=m.networks||[];
  const byOperator=new Map();
  for(const n of networks){const id=n.operator_key;byOperator.set(id,[...(byOperator.get(id)||[]),{providerId:id,technology:n.technology}]);}
  const matches=new Set();
  for (const c of candidate?.[zip]?.candidates||[]){
   const id=c.provider_id;
   for(const [operator,nets] of byOperator){
    const brand=brandForId[operator]||(operator==='0003469442'?'verizon':null);
    const p=getProgramForCandidate(c,nets,brand);
    if(p){matches.add(p.id);break;}
   }
   if(!matches.has(PARTNER_PROGRAMS.find(p=>p.name===c.provider)?.id))counts.unsupportedCandidateZipPrograms++;
  }
  if(matches.size){programByZip.set(zip,[...matches]);counts.eligibleCandidateZipPrograms+=matches.size;}
 }
}
const dir=path.join(root,'commercial/partner-city-by-state');fs.mkdirSync(dir,{recursive:true});
let citiesWithPartnerCandidates=0,cityBrandProgramPairs=0;
const programsById=Object.fromEntries(PARTNER_PROGRAMS.map(p=>[p.id,p]));
for(const file of fs.readdirSync(path.join(root,'overviews/cities_by_state')).filter(f=>/^[A-Z]{2}\.json$/.test(f))){
 const state=file.slice(0,2);const doc=read(`overviews/cities_by_state/${file}`);
 const cities={};
 for(const [slug,city] of Object.entries(doc.cities||{})){
  const grouping={};
  for(const row of city.zips||[]){
   const zip=typeof row==='string'?row:row.zip;
   for(const id of programByZip.get(zip)||[]){
    const program=programsById[id];if(!program)continue;
    const brand=program.brandId;
    if(!grouping[brand])grouping[brand]=[];
    let item=grouping[brand].find(p=>p.programId===id);
    if(!item){item={programId:id,brandId:brand,rank:program.rank,zips:[]};grouping[brand].push(item);}
    if(!item.zips.includes(zip))item.zips.push(zip);
   }
  }
  for(const arr of Object.values(grouping))arr.sort((a,b)=>(a.rank??1000)-(b.rank??1000));
  if(Object.keys(grouping).length){cities[slug]=grouping;citiesWithPartnerCandidates++;cityBrandProgramPairs+=Object.values(grouping).reduce((n,a)=>n+a.length,0);}
 }
 fs.writeFileSync(path.join(dir,file),JSON.stringify({schema:'fin-partner-city-candidates-v1',state,sourceDate:'2026-11-14',cities})+'\n');
}
const report={...counts,citiesWithPartnerCandidates,cityBrandProgramPairs,statesGenerated:fs.readdirSync(dir).length,source:'owner ranked public ZIP programs × direct FCC market record × actual city ZIP membership'};
console.log(JSON.stringify(report,null,2));
if(process.env.FIN_PARTNER_MARKETS_AUDIT_OUT)fs.writeFileSync(process.env.FIN_PARTNER_MARKETS_AUDIT_OUT,JSON.stringify(report,null,2)+'\n');
if(counts.zipMarketsChecked!==41730 || report.statesGenerated!==55)process.exitCode=1;

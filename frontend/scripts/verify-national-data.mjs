#!/usr/bin/env node
/** Runtime-independent, zero-dependency QA of the complete supplied national release. */
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../public/data");
const json = rel => JSON.parse(readFileSync(path.join(root,rel),"utf8"));
const errors=[];
const zips=new Set();
const statuses={};
const speedStates=new Set();
let speedBearingZips=0, speedObservationRows=0;
const marketFiles=readdirSync(path.join(root,"markets")).filter(n=>/^\d{3}\.json$/.test(n)).sort();
for (const f of marketFiles){
  const prefix=f.slice(0,3), doc=json(`markets/${f}`);
  if(doc.schema!=="signal.market-shard.v1.2") errors.push(`${f}: unsupported schema ${doc.schema}`);
  if(doc.prefix!==prefix) errors.push(`${f}: mismatched prefix ${doc.prefix}`);
  for(const [zip,m] of Object.entries(doc.markets||{})){
    if(!/^\d{5}$/.test(zip)||!zip.startsWith(prefix)||zips.has(zip)||m.zip!==zip) errors.push(`${f}: invalid/duplicate ${zip}`);
    zips.add(zip);
    statuses[m.network_data_status]=(statuses[m.network_data_status]||0)+1;
    if((m.speed_summary||[]).length) { speedStates.add(m.state); speedBearingZips++; speedObservationRows+=(m.speed_summary||[]).length; }
  }
}
const lookup=json("lookup/locations.json").zips||[];
const look=new Set(lookup.map(x=>x.zip));
if(lookup.length!==look.size) errors.push(`lookup duplicates: ${lookup.length-look.size}`);
for(const z of look)if(!zips.has(z)) errors.push(`lookup has no market: ${z}`);
for(const z of zips)if(!look.has(z)) errors.push(`market missing from lookup: ${z}`);
const providerRegistry=json("providers/registry.json").providers||{};
const cityFiles=readdirSync(path.join(root,"overviews/cities_by_state")).filter(n=>n.endsWith(".json"));
let cityCount=0, cityIndexCandidates=0;
for (const f of cityFiles){ const doc=json(`overviews/cities_by_state/${f}`);cityCount+=Object.keys(doc.cities||{}).length; cityIndexCandidates+=Object.values(doc.cities||{}).filter(x=>x.seoIndexCandidate===true).length; }
let commercialCandidates=0, tMobileHomeInternetCandidates=0;
const candidateFiles=readdirSync(path.join(root,"commercial-candidates")).filter(n=>/^\d{3}\.json$/.test(n));
for(const f of candidateFiles){
  const data=json(`commercial-candidates/${f}`);
  for(const area of Object.values(data.markets||{})) for(const row of area.candidates||[]){
    commercialCandidates++;
    if (row.provider_id === "tmobile_home_internet" || row.provider === "T-Mobile Home Internet") tMobileHomeInternetCandidates++;
  }
}
const summary={
  release:"FIND_INTERNET_NOW_ACTUAL_NATIONAL_SOURCE_2026-11-15",
  shards:marketFiles.length,
  zipMarkets:zips.size,
  lookupZips:lookup.length,
  cityPages:cityCount,
  cityIndexCandidates,
  speedBearingZips,
  speedObservationRows,
  commercialCandidates,
  tMobileHomeInternetCandidates,
  providerReportingIdentities:Object.keys(providerRegistry).length,
  speedSourceStates:[...speedStates].sort(),
  statuses,
  offersDirectoryHasNoLiveCatalog:!readdirSync(path.join(root,"offers")).some(x=>x.endsWith(".json")),
  errors:errors.slice(0,100),
  errorCount:errors.length,
  note:"This validates source records, NOT produced HTML pages, live ordering, map CDN, or national SSR.",
};
console.log(JSON.stringify(summary,null,2));
if (process.env.FIN_DATA_AUDIT_OUT) writeFileSync(process.env.FIN_DATA_AUDIT_OUT,JSON.stringify(summary,null,2)+"\n");
if (summary.zipMarkets!==41730 || summary.shards!==918 || summary.errorCount) process.exitCode=1;

#!/usr/bin/env node
/** Deterministic public-search selection from the supplied city and provider-city
 * source, with reasons for every included/excluded provider-city pair. Does not
 * change original FCC facts, shopping prices, or the raw route inventory.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { providerCityEligibility, isCityIndexEligible } from "../src/seo/indexEligibility.js";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const data=path.join(root,"public","data");
const json=p=>JSON.parse(fs.readFileSync(path.join(data,p),"utf8"));
const write=(p,obj)=>fs.writeFileSync(path.join(data,p),JSON.stringify(obj)+"\n");
const stateManifest=json("provider-cities/manifest.json");
const cityPaths=[];const providerCityPaths=[];const exclusions=[];
const eligibilityByBrand=new Map();
const reasons={};let total=0;
for(const st of Object.keys(stateManifest.by_state).sort()){
 const cities=json(`overviews/cities_by_state/${st}.json`).cities;
 const shard=json(`provider-cities/${st}.json`);
 const approvedCitySlugs=[];
 if(shard.schema!=="fin.provider-city-shard.v1")throw new Error(`Unexpected shard ${st}`);
 for(const [slug,city] of Object.entries(cities).sort(([a],[b])=>a.localeCompare(b))){
  if(isCityIndexEligible(city)){cityPaths.push(`/internet/${st.toLowerCase()}/${slug}`);approvedCitySlugs.push(slug);}
 }
 fs.mkdirSync(path.join(data,"provider-cities","seo-cities"),{recursive:true});
 write(`provider-cities/seo-cities/${st}.json`,{schema:"fin.state-seo-cities.v1",state:st,slugs:approvedCitySlugs});
 for(const [slug,rec] of Object.entries(shard.cities).sort(([a],[b])=>a.localeCompare(b))){
  if(!cities[slug])throw new Error(`Missing city rollup ${st}/${slug}`);
  for(const [brand,record] of Object.entries(rec.brands).sort(([a],[b])=>a.localeCompare(b))){
   total++;
   const pathName=`/internet/${st.toLowerCase()}/${slug}/${brand}`;
   if(record.brand_id!==brand || record.state!==st || record.city_slug!==slug)
     throw new Error(`Invalid branded route ${pathName}`);
   const result=providerCityEligibility(record);
   reasons[result.reason]=(reasons[result.reason]||0)+1;
   if(result.eligible){
    providerCityPaths.push(pathName);
    if(!eligibilityByBrand.has(brand))eligibilityByBrand.set(brand,new Set());
    eligibilityByBrand.get(brand).add(`${st}/${slug}`);
   }else exclusions.push({path:pathName,reason:result.reason});
  }
 }
}
if(total!==stateManifest.valid_pairs)throw new Error(`Provider-city inventory dropped ${total} vs ${stateManifest.valid_pairs}`);
if(providerCityPaths.length+exclusions.length!==total)throw new Error("Count mismatch");
for(const [brand,keys] of eligibilityByBrand){
 const file=`provider-cities/by-brand/${brand}.json`;
 const original=json(file);
 original.cities=original.cities.map(c=>({...c,seo_eligible:keys.has(`${c.state}/${c.city_slug}`)}));
 write(file,original);
}
const publication={schema:"fin.search-discovery.v1",source:"fin.provider-city-manifest.v1",cityPaths:cityPaths.sort(),providerCityPaths:providerCityPaths.sort()};
write("provider-cities/seo-eligibility.json",publication);
const report={schema:"fin.local-search-qa.v1",sourcePairs:total,approvedProviderCity:providerCityPaths.length,excludedProviderCity:exclusions.length,approvedCity:cityPaths.length,sourceCandidateCount:stateManifest.index_candidates,reasons,exclusions};
fs.mkdirSync(path.join(root,"reports"),{recursive:true});
fs.writeFileSync(path.join(root,"reports","LOCAL_SEARCH_ELIGIBILITY_QA.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({sourcePairs:total,approvedProviderCity:providerCityPaths.length,excludedProviderCity:exclusions.length,approvedCity:cityPaths.length,reasons},null,2));

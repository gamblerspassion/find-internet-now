#!/usr/bin/env node
/* Exact nationwide QA for rendered source-derived introductions, no source mutations. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipLocalIntro, zipLocalMeta, areaLocalIntro } from '../src/content/localEditorialIntro.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data');
const marketPath=path.join(data,'markets');
const titles=new Map(), duplicateMap=new Map(), originals=new Map(), sources=new Map();
let inspected=0, quality=0, unqualified=0, empty=0, oversized=0, weak=0;
const examples={};
for(const file of fs.readdirSync(marketPath).filter(n=>/^\d{3}\.json$/.test(n)).sort()){
  const shard=JSON.parse(fs.readFileSync(path.join(marketPath,file),'utf8'));
  const editorial=JSON.parse(fs.readFileSync(path.join(data,'editorial',file),'utf8')).pages;
  for(const [zip,m] of Object.entries(shard.markets)){
    inspected++;
    const choice=editorial[zip];
    if(choice?.decision!=='QUALITY_CANDIDATE')continue;
    quality++;
    const fakeNormalized={zip,city:m.hero?.city||m.area_label,state:m.state,areaLabel:m.area_label,dataStatus:m.network_data_status,source:m,research:{summary:m.research?.summary||m.local_answer||''}};
    const intro=zipLocalIntro(fakeNormalized,choice),meta=zipLocalMeta(fakeNormalized,choice);
    if(!intro)empty++;
    if(intro.length>420)oversized++;
    if(!intro.includes('%')&&!intro.includes('Mbps'))weak++;
    const orig=m.research?.summary||m.local_answer||'';
    originals.set(orig,(originals.get(orig)||0)+1);
    duplicateMap.set(intro,(duplicateMap.get(intro)||0)+1);
    if(['45240','45202','43215','10001','90210','33101','60601'].includes(zip))examples[zip]={intro,meta,old:orig};
  }
}
let eligibleCities=0, cityIntroUnchanged=0;const cityCopy=new Map();
for(const state of fs.readdirSync(path.join(data,'overviews','cities_by_state')).filter(n=>/^[A-Z]{2}\.json$/.test(n))){
  const cities=JSON.parse(fs.readFileSync(path.join(data,'overviews','cities_by_state',state),'utf8')).cities;
  for(const city of Object.values(cities)){
    if(!city.seoIndexCandidate)continue;
    eligibleCities++;
    const copy=areaLocalIntro(city,'city');
    cityCopy.set(copy,(cityCopy.get(copy)||0)+1);
    if(!copy||copy==='Explore local providers and compare connections. Select a provider or search your ZIP.')cityIntroUnchanged++;
  }
}
const pairs=x=>[...x.values()].filter(n=>n>1).reduce((sum,n)=>sum+n,0);
const unique=x=>x.size;
const report={schema:'fin.local-intro-national-qa.v1',release:'fin-content-uniqueness-2026-11-16',zip_records_inspected:inspected,quality_zips_audited:quality,old_distinct_research_intros:unique(originals),old_duplicate_research_intro_pages:pairs(originals),new_distinct_research_intros:unique(duplicateMap),new_duplicate_research_intro_pages:pairs(duplicateMap),missing_intro:empty,intros_over_420_chars:oversized,quality_intros_without_numeric_fact:weak,eligible_city_count:eligibleCities,city_distinct_intros:unique(cityCopy),city_duplicate_intro_pages:pairs(cityCopy),city_missing_intro:cityIntroUnchanged,examples};
const dest=path.join(root,'reports','CONTENT_UNIQUENESS_AUDIT_2026-11-16.json');
fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(!quality||!eligibleCities||empty>0||oversized>0)process.exitCode=1;

#!/usr/bin/env node
/** National read-only editorial audit of approved FIN V9 provider-city pages.
 * Does not regenerate source measurements or modify publication decisions.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {providerCityEvidenceInsight,providerCityDisplayName,localProviderAnswer} from '../src/content/providerCityContent.js';
import {localProviderMetaDescription} from '../src/content/localEditorialIntro.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data');
const read=(p)=>JSON.parse(fs.readFileSync(p,'utf8'));
const manifest=read(path.join(data,'seo/release-manifest.json'));
const cache=new Map();
const selected=new Set(manifest.familyPaths.provider_city);
const categories={};
const rows=[];
let missing=0,invalidInsights=0,unjustifiedSmallClaims=0,uncasedLabels=0,metaProblems=0;
for(const route of manifest.familyPaths.provider_city){
 const [,area,st,slug,b]=route.split('/');
 if(!cache.has(st))cache.set(st,read(path.join(data,'provider-cities',st.toUpperCase()+'.json')).cities);
 const rec=cache.get(st)[slug]?.brands?.[b];
 if(!rec){missing++;continue;}
 const displayCity=providerCityDisplayName(rec.city),record=displayCity===rec.city?rec:{...rec,city:displayCity};
 const insight=providerCityEvidenceInsight(record);
 const originalIntro=localProviderAnswer(record);
 const meta=localProviderMetaDescription(record);
 if(meta.length>160 || !/[.!?]$/.test(meta))metaProblems++;
 if(!originalIntro||!originalIntro.includes(record.brand_name))invalidInsights++;
 if(displayCity!==rec.city)uncasedLabels++;
 const e=rec.local_coverage_examples||[];
 if(rec.local_zip_difference) {
   if(insight)unjustifiedSmallClaims++;
   continue;
 }
 if(!insight?.insight){invalidInsights++;continue;}
 categories[insight.category]=(categories[insight.category]||0)+1;
 rows.push({route,brand:rec.brand_name,city:displayCity,state:rec.state,
   category:insight.category,reported_zip_count:rec.reported_zip_count,
   examples:e.length,small_count_examples:insight.sparseCount,small_universe_examples:insight.smallUniverseCount,
   qualifying_examples:insight.substantialCount,has_competitor_contrast:Boolean(rec.local_competitor_contrast),
   technology_count:rec.technologies?.length||0,
   intro:originalIntro,insight:insight.insight,warning:insight.sparseNote||''});
}
const stats={schema:'fin.provider-city-pass4-audit.v1',baseline:'November 19 V9 + Passes 1-3',selected_provider_city_routes:selected.size,selected_city_routes:manifest.familyPaths.city.length,
 reviewed_without_large_zip_delta:rows.length,categories,
 pages_with_under10_location_examples:rows.filter(x=>x.small_count_examples).length,
 pages_all_selected_examples_under10:rows.filter(x=>x.small_count_examples===x.examples).length,
 pages_with_small_under100_location_universe:rows.filter(x=>x.small_universe_examples).length,
 pages_with_mixed_example_technologies:rows.filter(x=>new Set(cache.get(x.route.split('/')[2])[x.route.split('/')[3]].brands[x.route.split('/')[4]].local_coverage_examples.map(v=>v.technology)).size>1).length,
 previously_all_capital_city_labels_fixed_in_provider_city_render:uncasedLabels,
 missing_source_records:missing,invalid_or_missing_local_answer:invalidInsights,invalid_metadata:metaProblems,unexpected_insight_on_existing_zip_delta_pages:unjustifiedSmallClaims,
 unaffected_original_zip_data:true,release_manifest_unchanged:true,production_build_verified:false};
const output=path.join(root,'reports/nonzip-source-v9');fs.mkdirSync(output,{recursive:true});
const csv=(s)=>'"'+String(s??'').replaceAll('"','""')+'"';
const cols=['route','brand','city','state','category','reported_zip_count','examples','small_count_examples','small_universe_examples','qualifying_examples','has_competitor_contrast','technology_count','intro','insight','warning'];
fs.writeFileSync(path.join(output,'provider-city-pass4-review.csv'),cols.join(',')+'\n'+rows.map(row=>cols.map(k=>csv(row[k])).join(',')).join('\n')+'\n');
fs.writeFileSync(path.join(output,'provider-city-pass4-summary.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify(stats,null,2));
if(missing||invalidInsights||metaProblems||unjustifiedSmallClaims||rows.length!==1645)process.exitCode=1;

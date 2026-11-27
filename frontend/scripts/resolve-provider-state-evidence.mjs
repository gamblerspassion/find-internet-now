#!/usr/bin/env node
/** Final-source resolution of all 330 provider/state entries.
 * Used after provider-city source work and before the SEO publication ledger.
 * Finds real multi-city comparisons, retains territory scope, and does not
 * infer address availability or carrier authorization.
 */
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const base=path.join(root,'public/data');
const read=p=>JSON.parse(fs.readFileSync(path.join(base,p),'utf8'));
const write=(p,v)=>fs.writeFileSync(path.join(base,p),JSON.stringify(v)+'\n');
const manifest=read('provider-states/manifest.json');
const totals={total:0, original_source_eligible:0, final_source_eligible:0, newly_supported:[],
  territory_held:[], one_city:[], insufficient_local_detail:[], other_held:[],
  source_evidence_cases:{cross_city_zip_difference:0,multiple_city_technologies:0,multiple_city_network_overlaps:0}};
const byBrand={};const byState={};const paths=[];
for(const file of fs.readdirSync(path.join(base,'provider-states')).filter(f=>/^[A-Z]{2}\.json$/.test(f)).sort()){
 const st=file.slice(0,2),shard=read(`provider-states/${file}`),cityShard=read(`provider-cities/${file}`).cities;
 for(const [brand,record] of Object.entries(shard.providers)){
  totals.total++;
  const url=`/providers/${brand}/${st.toLowerCase()}`;
  const prev=record.source_original_index_candidate===undefined ?
    (record.index_reason?.startsWith('source_vetted_') ? false : Boolean(record.index_candidate)) :
    Boolean(record.source_original_index_candidate);
  record.source_original_index_candidate=prev;
  if(prev) totals.original_source_eligible++;
  const wasIndexCandidate=Boolean(record.index_candidate),support=[];
  const byCity=[];const competitorCities=new Set();const overlapEvidence=[];
  for(const city of record.cities){
   const providerCity=cityShard[city.city_slug]?.brands?.[brand];
   if(!providerCity)throw new Error(`Missing corresponding source for ${url} ${city.city_slug}`);
   const overlap=providerCity.local_competitor_contrast;
   if(overlap?.source_period===record.source_period && overlap?.alternative_brand_id &&
      (overlap.overlapping_reported_zip_count||0)>=2 &&
      Array.isArray(overlap.overlapping_reported_zips) &&
      overlap.overlapping_reported_zips.every(z=>/^\d{5}$/.test(z) && providerCity.reported_zips.includes(z))){
     competitorCities.add(city.city_slug);
     overlapEvidence.push({city:city.city,city_slug:city.city_slug,alternative_brand_id:overlap.alternative_brand_id,
       alternative_name:overlap.alternative_name,shared_zip_count:overlap.overlapping_reported_zip_count,
       example_zip:overlap.overlapping_reported_zips[0],source_period:overlap.source_period});
   }
   for(const e of providerCity.local_coverage_examples||[]){
    if(!/^\d{5}$/.test(String(e.zip||'')) || !providerCity.reported_zips.includes(e.zip))continue;
    const universe=Number(e.reported_location_universe),locations=Number(e.reported_locations),pct=Number(e.reported_footprint_pct);
    if(universe<100||locations<10||locations>universe||!Number.isFinite(pct)||pct<0||pct>100||!e.source_period||!e.technology)continue;
    byCity.push({city:city.city,city_slug:city.city_slug,zip:e.zip,technology:e.technology,
      reported_footprint_pct:pct,reported_locations:locations,reported_location_universe:universe,
      source_period:e.source_period});
   }
  }
  // Preserve source variations but classify confidence before showing a
  // percentage as the lead evidence. Very small ZIP samples can overstate a
  // difference even when the source percentage was transcribed correctly.
  for(const v of record.within_city_variations||[]){
    const src=cityShard[v.city_slug]?.brands?.[brand]?.local_zip_difference;
    const n=cityShard[v.city_slug]?.brands?.[brand]?.local_zip_difference_source_counts||{};
    const hi=n.higher||{},lo=n.lower||{};
    const matched=src?.higher_zip===v.higher_zip&&src?.lower_zip===v.lower_zip&&
      src?.technology===v.technology;
    const supported=matched&&Number(hi.reported_locations)>=10&&Number(lo.reported_locations)>=10&&
      Number(hi.source_location_universe)>=100&&Number(lo.source_location_universe)>=100;
    v.sample_status=supported?'supported':'limited_or_missing_source_counts';
    if(matched && hi.reported_locations!=null && lo.reported_locations!=null){
      v.higher_reported_locations=Number(hi.reported_locations);
      v.lower_reported_locations=Number(lo.reported_locations);
      v.higher_source_location_universe=Number(hi.source_location_universe);
      v.lower_source_location_universe=Number(lo.source_location_universe);
    }
  }
  let best=null, bestScore=-1;
  // Two independent city markets, same technology, material measured difference.
  for(const a of byCity)for(const b of byCity){
   if(a.city_slug>=b.city_slug||a.zip===b.zip||a.technology!==b.technology)continue;
   const difference=Math.abs(a.reported_footprint_pct-b.reported_footprint_pct);
   if(difference<12)continue;
   // Prefer geographically distinct source signals with larger measured counts.
   const score=difference+Math.log1p(Math.min(a.reported_location_universe,b.reported_location_universe))/100;
   if(score>bestScore){bestScore=score;best=[a,b].sort((x,y)=>y.reported_footprint_pct-x.reported_footprint_pct);}
  }
  const representedCities=new Set(byCity.map(e=>e.city_slug));
  const crossCitySpread=best ? Math.abs(best[0].reported_footprint_pct-best[1].reported_footprint_pct) : 0;
  const matchedMultiCity=record.city_count>=2&&representedCities.size>=2;
  const reliableCrossCity=matchedMultiCity&&best &&
    (record.reported_zip_count>=8 || (record.reported_zip_count>=4 && crossCitySpread>=20));
  const reliableTechnologyMarkets=matchedMultiCity&&record.technologies.length>=2 &&
    ((record.city_count>=4 && record.reported_zip_count>=8) ||
    (record.city_count>=2 && record.reported_zip_count>=15 &&
      new Set(byCity.map(e=>e.technology)).size>=2));
  let reason=null;
  if(reliableCrossCity)reason='cross_city_zip_difference';
  else if(reliableTechnologyMarkets)
   reason='multiple_city_technologies';
  else if(record.city_count>=4&&record.reported_zip_count>=10&&representedCities.size>=2&&competitorCities.size>=2)
   reason='multiple_city_network_overlaps';
  // Evidence remains explicit even for held records, so customers can inspect
  // the source at the correct level. It does not grant indexability on its own.
  record.multi_city_source_evidence = (best || [...new Map(byCity.map(e=>[e.city_slug,e])).values()].slice(0,2));
  record.multi_city_evidence_case=reason;
  record.competitor_comparison_city_count=competitorCities.size;
  record.multi_city_overlap_evidence=[...new Map(overlapEvidence.map(e=>[e.city_slug,e])).values()].slice(0,2);
  const eligible=prev||Boolean(reason);
  record.index_candidate=eligible;
  if(!prev&&eligible){record.index_reason=`source_vetted_${reason}`;totals.newly_supported.push(url);}
  if(eligible) totals.final_source_eligible++;
  if(reason)totals.source_evidence_cases[reason]++;
  const territory=brand!=='spectrum'||st==='OH';
  // Do not publish Spectrum outside the documented Southern Ohio sales scope.
  if(eligible&&territory)paths.push(url);
  else if(!territory)totals.territory_held.push(url);
  else if(record.city_count<2)totals.one_city.push(url);
  else if(representedCities.size<2)totals.insufficient_local_detail.push(url);
  else totals.other_held.push(url);
  (byBrand[brand]??=[]).push({state:st,index_candidate:eligible,city_count:record.city_count,reported_zip_count:record.reported_zip_count});
 }
 byState[st]={brands:Object.keys(shard.providers).length,index_candidates:Object.values(shard.providers).filter(r=>r.index_candidate).length};
 write(`provider-states/${file}`,shard);
}
if(totals.total!==330)throw new Error(`Provider-state source count changed ${totals.total}`);
paths.sort();
manifest.paths=paths;
manifest.index_candidates=paths.length;
manifest.source_index_candidates=totals.final_source_eligible;
manifest.territory_held_index_candidates=totals.final_source_eligible-paths.length;
manifest.lookup_only=totals.total-totals.final_source_eligible;
manifest.by_brand=Object.fromEntries(Object.entries(byBrand).sort().map(([b,rows])=>[b,rows.sort((a,z)=>a.state.localeCompare(z.state))]));
manifest.by_state=byState;
manifest.conditions='Source-backed multi-city ZIP differences or city/technology/brand evidence, with explicit territory and editorial quality controls';
write('provider-states/manifest.json',manifest);
const report={...totals,selected_paths:paths.length,not_in_source_index:330-paths.length,
   notes:['Source candidates are not publication approvals. Regenerate seo/release-manifest.json and attach its decisions before release.','Spectrum is scoped to Ohio in the existing sales program.','Single-city cases remain served by the existing provider-city and city pages instead of duplicating thin state pages.']};
fs.writeFileSync(path.join(root,'reports/PROVIDER_STATE_330_RESOLUTION.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

#!/usr/bin/env node
/** Compare every source provider/state record against the canonical SEO ledger.
 * A held record is a deliberate noindex shopper route, not an open-ended backlog.
 */
import fs from 'node:fs';
import path from 'node:path';
import {providerStateEvidenceMeta,providerStateEvidenceIntro} from '../src/content/nationalPageFamilyContent.mjs';
const root=path.resolve(import.meta.dirname,'..');
const data=path.join(root,'public/data');
const read=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const seo=read('seo/release-manifest.json'),index=read('provider-states/manifest.json');
const csv=['route,brand,state,city_count,zip_count,technologies,source_candidate,seo_index_approved,resolution,evidence_case,source_record_verified,featured_zip_1,featured_zip_2'];
const stats={total:0,approved:0,held:0,territory_hold:0,single_city:0,limited_multicity_evidence:0,source_candidates:0,
 recovered_from_previous_release:0,cross_city_source_pairs_verified:0,small_sample_error:0,wrong_link_approval:0,
 metadata_too_long:0,duplicate_meta:0};
const originalRelease=234,descs=new Set(),holdReasons={};
const protect=s=>'"'+String(s??'').replaceAll('"','""')+'"';
for(const f of fs.readdirSync(path.join(data,'provider-states')).filter(x=>/^[A-Z]{2}\.json$/.test(x)).sort()){
 const st=f.slice(0,2),shard=read(`provider-states/${f}`),source=read(`provider-cities/${f}`).cities;
 const area=read(`overviews/states/${f}`).stateName;
 for(const [b,r] of Object.entries(shard.providers)){
  stats.total++;
  const route=`/providers/${b}/${st.toLowerCase()}`;
  const approved=seo.decisions[route]?.decision==='INDEX_APPROVED_SOURCE';
  if(Boolean(r.seo_publication_approved)!==approved)throw Error(`Robots and SEO release conflict: ${route}`);
  if(approved&&b==='spectrum'&&st!=='OH')throw Error(`Out-of-contract Spectrum SEO: ${route}`);
  if(approved&&!index.paths.includes(route))throw Error(`Approved route absent in source index: ${route}`);
  if(r.index_candidate)stats.source_candidates++;
  if(approved){
    stats.approved++;
    const meta=providerStateEvidenceMeta(r,area);
    const intro=providerStateEvidenceIntro(r,area);
    if(meta.length>160){stats.metadata_too_long++;throw Error(`Overlength search description ${route} ${meta.length}`);}
    if(descs.has(meta)){stats.duplicate_meta++;throw Error(`Duplicate search description ${route}`);}
    if(intro.length<95 || !intro.includes(r.brand_name))throw Error(`Weak source intro ${route}`);
    descs.add(meta);
  }else stats.held++;
  let resolution='INDEXED_SOURCE_CANDIDATE';
  if(!approved){
   if(b==='spectrum'&&st!=='OH') {resolution='HOLD_OUTSIDE_SPECTRUM_OH_PROGRAM';stats.territory_hold++;}
   else if(r.city_count===1) {resolution='HOLD_DUPLICATES_SINGLE_CITY_PAGE';stats.single_city++;}
   else {resolution='HOLD_LACKS_DISTINCT_MULTI_CITY_EVIDENCE';stats.limited_multicity_evidence++;}
   holdReasons[resolution]=(holdReasons[resolution]||0)+1;
  }
  for(const city of r.cities){
   const actual=source[city.city_slug]?.brands?.[b];
   if(!actual)throw Error(`Missing local source ${route} ${city.city_slug}`);
   const expected=seo.decisions[`/internet/${st.toLowerCase()}/${city.city_slug}/${b}`]?.decision==='INDEX_APPROVED_SOURCE'?'local_provider':
     seo.decisions[`/internet/${st.toLowerCase()}/${city.city_slug}`]?.decision==='INDEX_APPROVED_SOURCE'?'city_overview':'provider_overview';
   if(city.shopper_link_kind!==expected){stats.wrong_link_approval++;throw Error(`Link approval mismatch ${route} ${city.city_slug}`);}
  }
  for(const v of r.within_city_variations||[])if(v.sample_status==='limited_or_missing_source_counts')stats.flagged_limited_zip_variations=(stats.flagged_limited_zip_variations||0)+1;
  for(const ex of r.multi_city_source_evidence||[]){
   const found=source[ex.city_slug]?.brands?.[b]?.local_coverage_examples?.find(x=>x.zip===ex.zip && x.technology===ex.technology &&
     x.reported_locations===ex.reported_locations && x.reported_location_universe===ex.reported_location_universe &&
     x.reported_footprint_pct===ex.reported_footprint_pct);
   if(!found)throw Error(`Invented ZIP network example ${route} ${ex.zip}`);
   if(Number(ex.reported_location_universe)<100||Number(ex.reported_locations)<10)stats.small_sample_error++;
  }
  if(r.multi_city_source_evidence?.length===2)stats.cross_city_source_pairs_verified++;
  const cols=[route,b,st,r.city_count,r.reported_zip_count,r.technologies.join(';'),r.index_candidate,approved,resolution,
    r.multi_city_evidence_case||'',true,r.multi_city_source_evidence?.[0]?.zip||'',r.multi_city_source_evidence?.[1]?.zip||''];
  csv.push(cols.map(protect).join(','));
 }
}
if(stats.total!==330 || stats.approved!==seo.counts.provider_state || stats.approved+stats.held!==330 || stats.small_sample_error || stats.wrong_link_approval)
 throw Error(`Count/source mismatch ${JSON.stringify(stats)}`);
if(stats.approved!==256)throw Error(`Unexpected approved count ${stats.approved}`);
stats.recovered_from_previous_release=stats.approved-originalRelease;
stats.unique_approved_descriptions=descs.size;
stats.approved_release_total=seo.approvedTotal;
stats.hold_reasons=holdReasons;
stats.provenance='November 19 V9 source with content Passes 1–7, FCC 2025-12-31 source period';
stats.production_render_qa=false;
const out=path.join(root,'reports/provider-state-final-resolution');fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'ALL_330_PROVIDER_STATE_DECISIONS.csv'),csv.join('\n')+'\n');
fs.writeFileSync(path.join(out,'FINAL_RESOLUTION_SUMMARY.json'),JSON.stringify(stats,null,2)+'\n');
console.log(JSON.stringify(stats,null,2));

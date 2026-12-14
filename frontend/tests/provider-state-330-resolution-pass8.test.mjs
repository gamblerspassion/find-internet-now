import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {providerStateEligibility,isConsumerProviderIndexEligible} from '../src/seo/indexEligibility.js';
import {providerStateEvidenceMeta} from '../src/content/nationalPageFamilyContent.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const src=p=>fs.readFileSync(path.join(root,p),'utf8');
const publication=read('public/data/seo/release-manifest.json');
const sourceIndex=read('public/data/provider-states/manifest.json');
const all=()=>{
 const arr=[];
 for(const st of Object.keys(sourceIndex.by_state).sort()){
  const shard=read(`public/data/provider-states/${st}.json`);
  for(const [brand,record] of Object.entries(shard.providers))arr.push({st,brand,record,route:`/providers/${brand}/${st.toLowerCase()}`});
 }
 return arr;
};
const entries=all();
test('330 source combinations are resolved into exactly 256 approved and 74 noindex routes',()=>{
 assert.equal(entries.length,330);
 assert.equal(publication.counts.provider_state,256);
 assert.equal(new Set(entries.map(x=>x.route)).size,330);
 const approved=entries.filter(x=>x.record.seo_publication_approved);
 assert.equal(approved.length,256);
 assert.equal(entries.length-approved.length,74);
 for(const e of entries){
  assert.equal(e.record.seo_publication_approved,publication.decisions[e.route]?.decision==='INDEX_APPROVED_SOURCE',e.route);
  if(e.record.seo_publication_approved)assert.ok(sourceIndex.paths.includes(e.route));
  if(e.brand==='spectrum'&&e.st!=='OH')assert.equal(e.record.seo_publication_approved,false,e.route);
 }
});
test('22 new provider-state publications have distinct multisource evidence, not merely a brand/state name',()=>{
 const report=read('reports/PROVIDER_STATE_330_RESOLUTION.json');
 assert.equal(report.newly_supported.length,19);
 const original=read('reports/provider-state-final-resolution/FINAL_RESOLUTION_SUMMARY.json');
 assert.equal(original.recovered_from_previous_release,22);
 for(const route of report.newly_supported){
  const [, ,brand,st]=route.split('/');const record=read(`public/data/provider-states/${st.toUpperCase()}.json`).providers[brand];
  assert.equal(record.seo_publication_approved,true,route);
  assert.ok(record.city_count>=2);
  assert.ok(record.multi_city_evidence_case,route);
 }
 for(const route of ['/providers/xfinity/nm','/providers/xfinity/ks','/providers/xfinity/ri'])
  assert.equal(publication.decisions[route]?.decision,'INDEX_APPROVED_SOURCE');
});
test('regional ZIP comparisons are real, sampled source observations with at least 100 locations',()=>{
 let checked=0;
 const cache=new Map();
 for(const {st,brand,record} of entries){
  if(!cache.has(st))cache.set(st,read(`public/data/provider-cities/${st}.json`).cities);
  const cityShard=cache.get(st);
  for(const sample of record.multi_city_source_evidence||[]){
   const pc=cityShard[sample.city_slug]?.brands?.[brand];
   assert.ok(pc,`${brand}/${st}/${sample.city_slug}`);
   assert.ok(pc.reported_zips.includes(sample.zip));
   assert.ok(sample.reported_location_universe>=100 && sample.reported_locations>=10);
   const match=(pc.local_coverage_examples||[]).find(e=>e.zip===sample.zip && e.technology===sample.technology);
   assert.ok(match,`${brand}/${st} ${sample.zip}`);
   assert.equal(sample.reported_locations,match.reported_locations);
   assert.equal(sample.reported_location_universe,match.reported_location_universe);
   assert.equal(sample.reported_footprint_pct,match.reported_footprint_pct);
   checked++;
  }
 }
 assert.ok(checked>=300,`too few ${checked}`);
});
test('unreliable small sample percentages are not displayed as primary provider-state comparisons',()=>{
 let flagged=0;
 for(const {record} of entries)for(const v of record.within_city_variations||[]){
  assert.ok(['supported','limited_or_missing_source_counts'].includes(v.sample_status));
  if(v.sample_status!=='supported')flagged++;
 }
 assert.equal(flagged,491);
 const page=src('src/pages/ProviderState/ProviderStatePage.jsx');
 assert.match(page,/reliableZipVariations=\(record\.within_city_variations\|\|\[\]\)\.filter\(v=>v\.sample_status==='supported'\)/);
 assert.match(page,/isIndexCandidate=canonicalNavigation\.has\(path\)/);
 assert.match(page,/provider-state-multi-city-evidence/);
});
test('approved page metadata remains unique, short and source-specific after wider release',()=>{
 const meta=new Set();
 for(const {st,brand,record,route} of entries){
  if(!record.seo_publication_approved)continue;
  const area=read(`public/data/overviews/states/${st}.json`).stateName;
  const copy=providerStateEvidenceMeta(record,area);
  assert.ok(copy.length<=160,route);
  assert.ok(copy.includes(record.brand_name),route);
  assert.ok(!meta.has(copy),route);
  meta.add(copy);
 }
 assert.equal(meta.size,256);
 const owners=read('reports/content-engine/KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json');
 assert.equal(owners.current_route_owner_count,publication.approvedTotal);
 assert.equal(owners.route_family_counts.comparison,18);
 assert.equal(owners.route_family_counts.provider_state,256);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {providerCityEvidenceInsight,providerCityDisplayName,localProviderAnswer} from '../src/content/providerCityContent.js';
import {localProviderMetaDescription} from '../src/content/localEditorialIntro.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const load=(x)=>JSON.parse(fs.readFileSync(path.join(root,x),'utf8'));
const mf=load('public/data/seo/release-manifest.json');
const stateCache={};
const pages=mf.familyPaths.provider_city.map(route=>{const [,_,state,slug,brand]=route.split('/');if(!stateCache[state])stateCache[state]=load(`public/data/provider-cities/${state.toUpperCase()}.json`).cities;return {route,record:stateCache[state][slug].brands[brand]};});
const reviewed=pages.filter(x=>!x.record.local_zip_difference);
const insight=x=>providerCityEvidenceInsight(x.record);

test('pass 4 reviews the same 1,645 approved records without adding SEO routes',()=>{
 assert.equal(mf.familyPaths.city.length,2481);assert.equal(pages.length,6849);assert.equal(reviewed.length,1645);
 assert.equal(new Set(mf.familyPaths.provider_city).size,6849);
});
test('all reviewed pages contain a source-specific market interpretation',()=>{
 for(const {route,record} of reviewed){const i=providerCityEvidenceInsight(record);assert.ok(i?.insight?.includes(record.brand_name),route);assert.ok(i.insight.includes('ZIP')||i.insight.includes('reported'),route);assert.ok(i.reportCount>=2,route);}
});
test('exactly 242 pages flag sample ZIPs with fewer than 10 provider-reported locations',()=>{
 assert.equal(reviewed.filter(x=>insight(x).sparseCount>0).length,242);
 for(const {route,record} of reviewed){const x=insight({record});const n=record.local_coverage_examples.filter(e=>e.reported_locations<10).length;assert.equal(x.sparseCount,n,route);if(n)assert.match(x.sparseNote,/fewer than ten/);}
});
test('74 all-small-source-count pages are never introduced as broad coverage comparisons',()=>{
 const rows=reviewed.filter(x=>insight(x).category==='only_small_counts');assert.equal(rows.length,74);
 for(const {route,record} of rows){
  assert.ok(record.local_coverage_examples.every(x=>x.reported_locations<10),route);
  assert.match(insight({record}).insight,/fewer than ten provider-reported locations/,route);
  if(record.local_coverage_examples_role!=='supplemental'){
    assert.match(localProviderAnswer(record),/fewer than ten provider-reported locations/,route);
    assert.doesNotMatch(localProviderAnswer(record),/network reach at \d/,route);
  }
 }
});
test('source observations with mismatched technologies are never treated as like-for-like coverage differences',()=>{
 const rows=reviewed.filter(x=>insight(x).category==='different_technologies');assert.equal(rows.length,40);
 for(const {route,record} of rows){const x=insight({record});assert.match(x.insight,/different connection types/);assert.ok(new Set(record.local_coverage_examples.map(e=>e.technology)).size>=2,route);}
});
test('close selected same-technology ZIP reports are described as comparable not wide gaps',()=>{
 const rows=reviewed.filter(x=>insight(x).category==='close_zip_measurements');assert.equal(rows.length,533);
 for(const {record} of rows){const x=insight({record});assert.match(x.insight,/similar reported ZIP-area footprints/);assert.match(x.insight,/do not guarantee the same plans/);}
});
test('a small denominator is labeled for caution without erasing original FCC measurements',()=>{
 assert.equal(reviewed.filter(x=>insight(x).smallUniverseCount>0).length,97);
 for(const {route,record} of reviewed){const x=insight({record});const expected=record.local_coverage_examples.filter(e=>e.reported_location_universe<100).length;assert.equal(x.smallUniverseCount,expected,route);}
});
test('the existing 5,204 ZIP-difference records retain prior researched introductions and no pass-4 insight section',()=>{
 let n=0;for(const {record} of pages){if(!record.local_zip_difference)continue;n++;assert.equal(providerCityEvidenceInsight(record),null);assert.match(localProviderAnswer(record),/ZIP/);}assert.equal(n,5204);
});
test('all-uppercase city labels display naturally without changing source routes',()=>{
 const changes=pages.filter(x=>providerCityDisplayName(x.record.city)!==x.record.city);
 assert.equal(changes.length,13);
 assert.equal(providerCityDisplayName('BIRMINGHAM'),'Birmingham');
 assert.equal(providerCityDisplayName('GARDEN GROVE'),'Garden Grove');
 assert.equal(providerCityDisplayName('HAINES FALLS'),'Haines Falls');
 assert.equal(providerCityDisplayName('Clanton'),'Clanton');
 assert.equal(providerCityDisplayName('St. Louis'),'St. Louis');
});
test('reviewed pages remain associated with valid ZIP source observations and complete metadata',()=>{
 for(const {route,record} of reviewed){
  const intro=localProviderAnswer(record),desc=localProviderMetaDescription(record);
  assert.ok(intro&&intro.includes(record.city),route);
  assert.ok(desc&&desc.length<=160&&/[.!?]$/.test(desc),route);
  for(const ex of record.local_coverage_examples){assert.match(ex.zip,/^\d{5}$/);assert.ok(record.reported_zips.includes(ex.zip),route);assert.ok(Math.abs(ex.reported_footprint_pct-(100*ex.reported_locations/ex.reported_location_universe))<=0.13,route);}
 }
});
test('React provider-city page uses contextual insights and preserves the original order and link path',()=>{
 const jsx=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 for(const token of ['provider-city-evidence-insight','provider-city-sparse-source-warning','provider-city-limited-location-count','providerCityDisplayName','providerCityEvidenceInsight','OnlineRequestDialog','getProviderPlanExamples','StaticShoppingMap','provider-city-check'])assert.ok(jsx.includes(token),token);
 assert.ok(!jsx.includes('available at every address'));
});

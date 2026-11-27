import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data='public/data/named-local-areas';
const evidence='release-evidence/phase1-national/5602-post-colab-municipal-integration';
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const entries=read(evidence+'/FIN_PHASE1_622_CANONICAL_DRAFT_ROUTES_CREATED.json');
const draft=url=>{let p=url.split('/');return read(`${data}/by-city/${p[2].toUpperCase()}/${p[3]}.json`).areas[p[5]];};

test('all 622 new correct-city named-area routes actually load their own corrected draft',()=>{
 assert.equal(entries.length,622);assert.equal(new Set(entries.map(e=>e.canonical_draft_url)).size,622);
 for (const e of entries){
   const a=draft(e.canonical_draft_url),old=draft(e.original_source_url);
   assert.ok(a,`Cannot load ${e.canonical_draft_url}`);
   assert.ok(old,`Historical source vanished ${e.original_source_url}`);
   assert.equal(a.url,e.canonical_draft_url);
   assert.equal(a.parentCityUrl,e.verified_city_route);
   assert.equal(a.phase1Identity.historicalResearchSourceRoute,e.original_source_url);
   assert.equal(a.phase1Identity.parentMunicipalGeography.classification,'NAMED_AREA_POINT_IN_VERIFIED_PARENT_CENSUS_CITY');
   assert.deepEqual(a.phase1Identity.verifiedSourcePointZctas,[e.verified_point_zcta]);
   assert.equal(a.phase1Identity.exactNamedAreaBoundaryVerified,false);
   assert.equal(a.phase1Identity.readyToIndex,false);assert.equal(a.publicationStatus,'DRAFT_NOINDEX');
   assert.equal(old.url,e.original_source_url);assert.equal(old.phase1Identity.readyToRedirect,false);
   assert.deepEqual(old.associatedZips,a.associatedZips);assert.deepEqual(old.zipResearch,a.zipResearch);
 }
});
test('622 true-city directory entries lead to real corrected routes, not historical aliases',()=>{
 let cached=new Map();for (const e of entries){
  const [,_,st,city]=e.canonical_draft_url.split('/');
  const k=st.toUpperCase();if(!cached.has(k))cached.set(k,read(`${data}/state-city-index/${k}.json`));
  const rows=cached.get(k).cities[city]||[];
  const actual=rows.filter(a=>a.url===e.canonical_draft_url);
  assert.equal(actual.length,1,`${city} / ${e.canonical_draft_url}`);
  assert.equal(actual[0].historicalResearchUrl,e.original_source_url);
  assert.deepEqual(actual[0].associatedZips,[e.verified_point_zcta]);
 }
});
test('all corrected location-point ZIP suggestions lead to actual corrected draft routes',()=>{
 let cached=new Map();for (const e of entries){
  const z=e.verified_point_zcta,pr=z.slice(0,3);
  if(!cached.has(pr))cached.set(pr,read(`${data}/zip-candidate-index/${pr}.json`));
  let rows=cached.get(pr).zipCandidates[z]||[];
  const one=rows.filter(x=>x.url===e.canonical_draft_url);
  assert.equal(one.length,1,e.canonical_draft_url);
  assert.equal(one[0].parentCityUrl,e.verified_city_route);
  assert.equal(one[0].noAuto301,true);
  assert.equal(rows.filter(x=>x.url===e.original_source_url).length,0,'Old city shown for ZIP '+z);
 }
});
test('name-search autocomplete resolves every moved name to its real city draft',()=>{
 let cached=new Map();for(const e of entries){
  const key=e.name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').trim()[0];
  assert.match(key,/^[a-z]$/);
  if(!cached.has(key))cached.set(key,read(`${data}/search-initial/${key}.json`));
  const hits=cached.get(key).areas.filter(a=>a.url===e.canonical_draft_url);
  assert.equal(hits.length,1,e.canonical_draft_url);
  assert.equal(hits[0].historicalResearchUrl,e.original_source_url);
  assert.deepEqual(hits[0].zips,[e.verified_point_zcta]);
  assert.equal(hits[0].publicationStatus,'DRAFT_NOINDEX');
 }
});
test('named-area shopper uses verified source-point ZCTA, not original city ZIPs for offers',async()=>{
 const src=fs.readFileSync(path.join(ROOT,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');
 assert.match(src,/areaZips=neighborhoodShoppingZips\(a\)/);
 const {neighborhoodShoppingZips}=await import('../src/content/localProviderVisibility.mjs');
 assert.deepEqual(neighborhoodShoppingZips({associatedZips:['45240'],phase1Identity:{verifiedSourcePointZctas:['45218'],parentMunicipalGeography:{classification:'NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY'}}}),['45218']);
 assert.match(src,/Historical source ZIP research only/);
 assert.match(src,/Local ZIP:/);
});

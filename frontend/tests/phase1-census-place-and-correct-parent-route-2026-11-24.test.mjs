import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveOfficialLocalAreaFromSources} from '../src/components/map/region/resolveLocalAreaOutline.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8'));
const csvText=p=>fs.readFileSync(path.join(ROOT,p),'utf8').trim().split(/\r?\n/);
function rows(p){const [head,...data]=csvText(p);const names=head.split(',');return data.map(x=>{const values=x.split(',');return Object.fromEntries(names.map((name,i)=>[name,values[i]]));});}
const base='release-evidence/phase1-national/5602-post-colab-municipal-integration/';
const place=rows(base+'FIN_257_SEPARATE_CENSUS_PLACE_110_CORRECTED_TO_INDEPENDENT_TOWN.csv');
const city=rows(base+'FIN_622_WRONGLY_PARENTED_AREAS_CONFIRMED_CORRECT_CITIES.csv');
const ids=new Set(read('release-evidence/phase1-national/PMTILES_2025_PLACE_IDS.json').geoids);
function draft(url){const seg=url.split('/');return read(`public/data/named-local-areas/by-city/${seg[2].toUpperCase()}/${seg[3]}.json`).areas[seg.at(-1)];}
test('110 old local-area drafts are verified independent Census places, and exact 2025 polygons exist',()=>{
 assert.equal(place.length,110);assert.equal(new Set(place.map(x=>x.planned_url)).size,110);
 for(const r of place){
  let a=draft(r.planned_url),seg=r.planned_url.split('/'),idx=read(`public/signal/assets/region-ids/official-areas/${r.state}.json`),ref=idx.censusPlaces[seg[3]][seg.at(-1)];
  assert.equal(a.publicationStatus,'DRAFT_NOINDEX');assert.equal(a.geometryStatus,'CENSUS_2025_SEPARATE_PLACE_POLYGON_CONFIRMED');
  assert.equal(ref.geoid,r.official_2025_census_geoid);assert.ok(ids.has(ref.geoid));
  assert.equal(a.phase1Identity.readyToIndex,false);assert.equal(a.phase1Identity.readyToRedirect,false);
  assert.equal(a.phase1Identity.recommendedStandaloneCityRoute,r.candidate_standalone_route);
  assert.ok(a.associatedZips.length>0);assert.ok(a.phase1Identity.verifiedCensusPlaceZctaOverlap.length>0);
  const o=resolveOfficialLocalAreaFromSources(a,idx,null);
  assert.equal(o?.kind,'place');assert.equal(o?.geoid,ref.geoid);
 }
});
test('622 historically misparented local-area points link to verified different cities but retain original URLs',()=>{
 assert.equal(city.length,622);assert.equal(new Set(city.map(x=>x.original_planned_url)).size,622);
 for(const r of city){
  let a=draft(r.original_planned_url),geo=a.phase1Identity.parentMunicipalGeography;
  assert.equal(a.url,r.original_planned_url);assert.equal(a.publicationStatus,'DRAFT_NOINDEX');
  assert.equal(a.phase1Identity.confirmedLocationCityUrl,r.correct_city);
  assert.equal(a.phase1Identity.confirmedLocationCityCensusGeoid2025,r['2025_census_place_geoid']);
  assert.equal(a.phase1Identity.recommendedCorrectParentAreaRoute,r.recommended_city_linked_candidate);
  assert.equal(geo.strongAlternateCityRoute,r.correct_city);
  assert.equal(a.phase1Identity.exactNamedAreaBoundaryVerified,false);
  assert.equal(a.phase1Identity.readyToIndex,false);assert.equal(a.phase1Identity.readyToRedirect,false);
 }
});
test('named-area page uses the correct city for context, but never offers programs from a misparented historic city',()=>{
 let src=fs.readFileSync(path.join(ROOT,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');
 assert.match(src,/confirmedLocationCityUrl/);assert.match(src,/contextualParentCityUrl/);
 assert.match(src,/\(outsideParentCity \|\| separateCensusPlace \|\| historicMergedCommunity\) \? \[\] : selectCityPartnerPrograms/);
 assert.match(src,/censusPlaceBoundaryDescription/);assert.match(src,/verifiedCensusPlaceZctaOverlap/);
});
test('6854 original draft records remain accessible alongside 622 corrected-city draft routes',()=>{
 let count=0;for(let st of fs.readdirSync(path.join(ROOT,'public/data/named-local-areas/by-city'))){let dir=path.join(ROOT,'public/data/named-local-areas/by-city',st);if(!fs.statSync(dir).isDirectory())continue;for(let name of fs.readdirSync(dir).filter(n=>n.endsWith('.json'))){let doc=JSON.parse(fs.readFileSync(path.join(dir,name),'utf8'));count+=Object.keys(doc.areas).length;for(let x of Object.values(doc.areas))assert.equal(x.publicationStatus,'DRAFT_NOINDEX');}}
 assert.equal(count,6854+622); // retain 6854 source records plus 622 correct-city draft aliases
});

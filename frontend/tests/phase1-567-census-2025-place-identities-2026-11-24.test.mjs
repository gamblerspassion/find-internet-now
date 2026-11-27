import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const csvText=fs.readFileSync(path.join(root,'release-evidence/phase1-national/567-2025-census-place-recheck/FIN_567_CENSUS_2025_CITY_IDENTITY_DECISIONS.csv'),'utf8').trim();
// These fields contain no embedded separators/quoted strings in this source audit.
const [header,...body]=csvText.split(/\r?\n/);const cols=header.split(',');
const rows=body.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[cols[i],v])));
const byCity=new Map(),byState=new Map();
const doc=(st,ct)=>{let k=`${st}:${ct}`;if(!byCity.has(k))byCity.set(k,read(`public/data/named-local-areas/by-city/${st}/${ct}.json`));return byCity.get(k);};
const index=(st)=>{if(!byState.has(st))byState.set(st,read(`public/signal/assets/region-ids/official-areas/${st}.json`));return byState.get(st);};
test('all 567 historical Census-place candidates preserve their original draft and research',()=>{
 assert.equal(rows.length,567);assert.equal(new Set(rows.map(x=>x.source_url)).size,567);
 for(let r of rows){
  const p=r.source_url.split('/'),area=doc(r.state,p[3]).areas[p[5]];
  assert.ok(area,r.source_url);assert.equal(area.url,r.source_url);
  assert.equal(area.phase1Identity.preserveOriginalNamedAreaRouteAndZipResearch,true);
  assert.equal(area.phase1Identity.readyToIndex,false);
  assert.equal(area.phase1Identity.readyToRedirect,false);
  assert.ok(Array.isArray(area.associatedZips));assert.ok(Array.isArray(area.zipResearch));
 }
});
test('source-verified Census places display official PLACE shapes, never old-city neighborhood labels',()=>{
 let inside=0,edge=0,crossDecade=0,historical=0;
 for(let r of rows){
  const p=r.source_url.split('/'),area=doc(r.state,p[3]).areas[p[5]];
  const map=index(r.state).censusPlaces?.[p[3]]?.[p[5]];
  if(r.result==='POINT_INSIDE_2025_CENSUS_PLACE'||r.result==='SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY'||r.result==='2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT'){
   assert.equal(map?.status,'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES',r.source_url);
   assert.equal(map.geoid,r.official_2025_place_geoid);
   assert.equal(area.phase1Identity.verifiedCensusPlaceGeoid,map.geoid);
   assert.ok(area.phase1Identity.censusPlaceBoundaryDescription?.includes('U.S. Census place boundary'));
   assert.equal(area.censusPlaceIdentityStatus,'CONFIRMED_2025_SEPARATE_CENSUS_PLACE_WITH_2025_TILE');
   if(r.result==='POINT_INSIDE_2025_CENSUS_PLACE')inside++;
   else if(r.result==='SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY'){edge++;assert.equal(map.source_point_verification,'SOURCE_POINT_NEAR_2025_CENSUS_PLACE_BOUNDARY');}
   else {crossDecade++;assert.equal(area.phase1Identity.legacyLocationPointRequiresReview,true);assert.equal(map.source_point_verification,'2020_AND_2025_CENSUS_PLACE_GEOID_VERIFIED_POINT_CONFLICT');assert.ok(area.census2020PlaceMatches.some(x=>x.placeId===map.geoid));}
  } else {
   historical++;assert.notEqual(map?.status,'CENSUS_PLACE_ID_EXISTS_IN_2025_TILES',r.source_url);
   assert.equal(area.censusPlaceIdentityStatus,'HISTORIC_PLACE_2020_CONSOLIDATED_INTO_CURRENT_CITY');
   assert.equal(area.phase1Identity.currentMunicipalityUrl,'/internet/ar/springdale');
   assert.match(area.phase1Identity.consolidationSourceUrl,/gis\.arkansas\.gov/);
  }
 }
 assert.deepEqual([inside,edge,crossDecade,historical],[531,27,8,1]);
});
test('independent Census-place drafts do not use their former parent city to choose partner offers',()=>{
 const src=fs.readFileSync(path.join(root,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');
 assert.match(src,/\(outsideParentCity \|\| separateCensusPlace \|\| historicMergedCommunity\) \? \[\]/);
 assert.match(src,/noindex=\{!namedFirstSourceEvidence\(originalArea\)\} jsonLd/);
});
test('all 567 Census-place candidates are consistently classified in city, name and ZIP indexes',()=>{
 const byInitial=new Map(),byZip=new Map(),byStateIndex=new Map();
 for(const r of rows){
  const ps=r.source_url.split('/'),st=r.state,city=ps[3],slug=ps[5];
  if(!byStateIndex.has(st))byStateIndex.set(st,read(`public/data/named-local-areas/state-city-index/${st}.json`));
  const idx=byStateIndex.get(st).cities[city].filter(x=>x.url===r.source_url);
  assert.equal(idx.length,1,r.source_url);
  const initial=r.name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'')[0];
  if(!byInitial.has(initial))byInitial.set(initial,read(`public/data/named-local-areas/search-initial/${initial}.json`));
  const named=byInitial.get(initial).areas.filter(x=>x.url===r.source_url);
  assert.equal(named.length,1,r.source_url);
  const approved=r.official_map_verified==='YES';
  assert.equal(idx[0].phase1SeparateCensusPlace,approved);
  assert.equal(named[0].phase1SeparateCensusPlace,approved);
  for(const z of doc(st,city).areas[slug].associatedZips){
   const prefix=z.slice(0,3);if(!byZip.has(prefix))byZip.set(prefix,read(`public/data/named-local-areas/zip-candidate-index/${prefix}.json`));
   const links=byZip.get(prefix).zipCandidates[z]||[];
   const hits=links.filter(x=>x.url===r.source_url);
   if(hits.length){assert.equal(hits.length,1);assert.equal(hits[0].phase1SeparateCensusPlace,approved);}
  }
 }
});
test('city directory distinguishes unproven ZIPs from actual Census-place overlap, and name search never applies unrelated shopping ZIP',()=>{
 const dir=fs.readFileSync(path.join(root,'src/components/research/NationalLocalAreaDirectory.jsx'),'utf8');
 const search=fs.readFileSync(path.join(root,'src/data/adapters/namedAreaSearchAdapter.mjs'),'utf8');
 assert.match(dir,/separatelyRecognized \? \(scopedZips.length \? 'Local ZIP areas' : 'Related ZIP areas'\)/);
 assert.match(dir,/sourcePointCorrected \|\| separatelyRecognized \|\| historicMergedCommunity/);
 assert.ok(search.includes("separate ? 'Separate Census-recognized place"));
 assert.match(search,/independentlyVerifiedZip/);
});

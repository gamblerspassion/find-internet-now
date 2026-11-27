import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(R,p),'utf8'));
const REP='release-evidence/phase1-national/5602-post-colab-municipal-integration/';
const csv=p=>{let [head,...lines]=fs.readFileSync(path.join(R,p),'utf8').trim().split(/\r?\n/);let h=head.split(',');return lines.map(x=>Object.fromEntries(x.split(',').map((v,i)=>[h[i],v])));};
const changes=read(REP+'FIN_ZIP_AREA_DISCOVERY_GEOGRAPHIC_REASSIGNMENTS.json');
const cities=read(REP+'FIN_622_PLANNED_AREAS_RELISTED_UNDER_CORRECT_CITY.json');
const newRouteByOriginal=new Map(cities.map(c=>[c.original_url,c.canonical_future_draft]));
test('1391 planned source-backed areas are in ZIP search by correct geographic evidence',()=>{
 assert.equal(changes.length,1391);
 let types={};for(let row of changes)types[row.kind]=(types[row.kind]||0)+1;
 assert.deepEqual(types,{neighborhood_polygon:574,point_only:622,association_footprint:85,separate_census_place:110});
 const cached=new Map();
 const getIndex=zip=>{let prefix=zip.slice(0,3);if(!cached.has(prefix))cached.set(prefix,read(`public/data/named-local-areas/zip-candidate-index/${prefix}.json`));return cached.get(prefix);};
 for(const c of changes){
  let zips=c.new_geographic_zips.split('|');assert.ok(zips.length>0);
  for(const zip of zips){
   assert.match(zip,/^\d{5}$/);
   let index=getIndex(zip);assert.equal(index.automaticRedirectsAllowed,false);
   const route=c.kind==='point_only' ? newRouteByOriginal.get(c.url) : c.url;
   assert.ok(route);
   const rows=index.zipCandidates[zip]?.filter(x=>x.url===route)||[];assert.equal(rows.length,1,`${route} @ ${zip}`);
   assert.equal(rows[0].geometryEvidencePrecision,c.kind);
   assert.equal(rows[0].parentCityUrl,c.validated_parent_city_url);
  }
  for(const zip of c.old_suggestion_zips.split('|').filter(Boolean)){
   if(zips.includes(zip))continue;
   const i=getIndex(zip);const route=c.kind==='point_only' ? newRouteByOriginal.get(c.url) : c.url;
   assert.ok(!(i.zipCandidates[zip]||[]).some(x=>x.url===route),`${route} remains in wrong ${zip}`);
  }
 }
});
test('622 corrected city cards are listed in Census-matched city instead of postal city',()=>{
 assert.equal(cities.length,622);let cache=new Map();
 for(const c of cities){
  const st=c.original_url.split('/')[2].toUpperCase(),prev=c.previous_directory_city,now=c.verified_directory_city;
  if(!cache.has(st))cache.set(st,read(`public/data/named-local-areas/state-city-index/${st}.json`));
  const d=cache.get(st).cities;
  assert.equal((d[prev]||[]).some(x=>x.url===c.original_url),false);
  const cur=(d[now]||[]).filter(x=>x.url===c.canonical_future_draft);
  assert.equal(cur.length,1,c.original_url);
  assert.equal(cur[0].phase1CorrectedLocationCityUrl,`/internet/${st.toLowerCase()}/${now}`);
  assert.equal(cur[0].phase1RouteIsHistoricalResearchDraftAlias,false);
  assert.equal(cur[0].historicalResearchUrl,c.original_url);
 }
});
test('city directory exposes all 6854 entries at usable draft routes, with no duplicate slugs under a city',()=>{
 const dir=path.join(R,'public/data/named-local-areas/state-city-index');let n=0,urls=new Set();
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json'))){
  const d=read(`public/data/named-local-areas/state-city-index/${f}`);
  for(const items of Object.values(d.cities)){
   let slugs=new Set();
   for(const a of items){assert.ok(!slugs.has(a.slug),`${f} duplicate ${a.slug}`);slugs.add(a.slug);assert.ok(!urls.has(a.url),`${f} duplicate ${a.url}`);urls.add(a.url);n++;}
  }
 }
 assert.equal(n,6854);
});
test('local-area city directory text explicitly distinguishes association vs Census place and suppresses unverified parent-city offers',()=>{
 let src=fs.readFileSync(path.join(R,'src/components/research/NationalLocalAreaDirectory.jsx'),'utf8');
 assert.match(src,/association footprint is mapped/i);
 assert.match(src,/Separate Census-recognized town or community/);
 assert.match(src,/Verified source-point ZIP/);
 assert.match(src,/phase1ReconciledDiscoveryZctas/);
 const area=fs.readFileSync(path.join(R,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');
 assert.match(area,/\(outsideParentCity \|\| separateCensusPlace \|\| historicMergedCommunity\) \? \[\] : selectCityPartnerPrograms/);
 assert.match(area,/confirmedLocationCityUrl/);
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {resolveOfficialLocalAreaFromSources} from '../src/components/map/region/resolveLocalAreaOutline.mjs';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(R,p),'utf8'));
const report=read('release-evidence/phase1-national/5602-post-colab-municipal-integration/FIN_5514_HARVARD_ASSOCIATION_ADDENDUM_QA.json');
const csv=fs.readFileSync(path.join(R,'release-evidence/phase1-national/5602-post-colab-municipal-integration/FIN_5514_HARVARD_ASSOCIATION_85_PRECISE_SCOPE_MAPS_INTEGRATED.csv'),'utf8').trim().split(/\r?\n/);
const header=csv[0].split(',');const idx=Object.fromEntries(header.map((v,i)=>[v,i]));
const entries=csv.slice(1).map(x=>{let c=x.split(',');return {url:c[idx.planned_url],state:c[idx.state],city:c[idx.city],name:c[idx.name],type:c[idx.type]};});
test('all 85 mapped sources are original planned local areas, never invented neighborhood geometry',()=>{
 assert.equal(entries.length,85);assert.equal(new Set(entries.map(x=>x.url)).size,85);
 assert.equal(report.new_harvard_association_footprints_integrated,85);
 assert.equal(report.no_fabricated_customary_neighborhood_outline,true);
 assert.equal(report.all_original_zip_research_preserved,true);
});
test('all 85 have matching source-attributed map feature and noindex draft with separate association ZIP scope',()=>{
 for(let a of entries){
  const slug=a.url.split('/').at(-1),map=read(`public/signal/assets/region-ids/official-city-neighborhoods/${a.state}/${a.city}.geojson`);
  const features=map.features.filter(x=>x.properties?.area_slug===slug);
  assert.equal(features.length,1,`exact polygon expected ${a.url}`);
  let feature=features[0];
  assert.equal(feature.properties.parent_city_slug,a.city);
  assert.equal(feature.properties.state,a.state);
  assert.match(feature.properties.boundary_description,/not .*neighborhood boundary/i);
  assert.ok(/^CDND_(ASSOCIATION|HOA)_BOUNDARY$/.test(feature.properties.source_authority));
  assert.match(feature.properties.source_url,/doi\.org\/10\.7910\/DVN\/02NP1O/);
  let g=feature.geometry;assert.ok(['Polygon','MultiPolygon'].includes(g.type));
  const document=read(`public/data/named-local-areas/by-city/${a.state}/${a.city}.json`);
  let area=document.areas[slug];assert.equal(area.url,a.url);assert.equal(area.publicationStatus,'DRAFT_NOINDEX');
  assert.equal(area.geometryStatus,'VERIFIED_ASSOCIATION_FOOTPRINT_NOT_NEIGHBORHOOD');
  assert.equal(area.phase1Identity.readyToIndex,false);assert.equal(area.phase1Identity.readyToRedirect,false);
  assert.ok(Array.isArray(area.associatedZips));assert.ok(Array.isArray(area.phase1Identity.verifiedAssociationZctaOverlap));
  const index=read(`public/signal/assets/region-ids/official-areas/${a.state}.json`);
  const entry=index.areas[a.city][slug];assert.equal(entry.status,'VERIFIED_SOURCE_POLYGON_WITH_LIMITED_SCOPE');
  assert.equal(entry.authority,feature.properties.source_authority);
  const mapResult=resolveOfficialLocalAreaFromSources(area,index,feature);
  assert.equal(mapResult?.kind,'neighborhood');assert.equal(mapResult?.feature.properties.area_slug,slug);
 }
});
test('association/HOA map shapes cannot be impersonated by unverified features or a wrong city',()=>{
 const a=entries[0],slug=a.url.split('/').at(-1),index=read(`public/signal/assets/region-ids/official-areas/${a.state}.json`),area=read(`public/data/named-local-areas/by-city/${a.state}/${a.city}.json`).areas[slug];
 const geometry=read(`public/signal/assets/region-ids/official-city-neighborhoods/${a.state}/${a.city}.geojson`).features.find(f=>f.properties.area_slug===slug);
 assert.equal(resolveOfficialLocalAreaFromSources(area,index,{...geometry,properties:{...geometry.properties,source_authority:'UNTRUSTED_POI'}}),null);
 assert.equal(resolveOfficialLocalAreaFromSources(area,index,{...geometry,properties:{...geometry.properties,area_slug:'other-neighborhood'}}),null);
 assert.equal(resolveOfficialLocalAreaFromSources({...area,parentCitySlug:'another-city'},index,geometry),null);
});
test('association-specific visible map copy distinguishes ZIP scope and map source attribution',()=>{
 const ui=fs.readFileSync(path.join(R,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');
 assert.match(ui,/associationBoundaryDescription/);assert.match(ui,/ZIP areas overlapping this community/);
 assert.match(ui,/verifiedAssociationZctaOverlap/);assert.match(ui,/View geographic boundary source/);
});

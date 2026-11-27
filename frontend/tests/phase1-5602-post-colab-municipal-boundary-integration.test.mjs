import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveOfficialLocalAreaFromSources } from '../src/components/map/region/resolveLocalAreaOutline.mjs';
import { regionOutlineKey } from '../src/components/map/region/regionOutlineKey.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(path.join(ROOT,p),'utf8');
const j=p=>JSON.parse(read(p));
const q=j('release-evidence/phase1-national/5602-post-colab-municipal-integration/FIN_5602_MUNICIPAL_POST_COLAB_INTEGRATION_QA.json');
const TYPE={
 'IL/chicago':{n:34,kind:'MUNICIPAL_COMMUNITY_AREA',precision:'municipal_designated'},
 'PA/philadelphia':{n:50,kind:'MUNICIPAL_PLANNING_NEIGHBORHOOD',precision:'municipal_planning'},
 'NY/new-york':{n:4,kind:'NYC_2020_NEIGHBORHOOD_TABULATION_AREA',precision:'statistical_approximation'},
};
test('all 88 candidate maps are exact sourced city-boundary matches with no incorrect city, no SEO activation',()=>{
 assert.equal(q.colab_total_planned_unmapped_input,5602);
 assert.equal(q.accepted_by_geographic_geometry_name_validation,88);
 assert.equal(q.remaining_planned_unmapped_at_source_stage,5514);
 assert.equal(q.original_planned_area_rows_deleted,0);
 assert.equal(q.original_planned_named_area_count,6287);
 assert.equal(q.no_source_geography_claims,undefined);
 assert.equal(q.seo_pages_auto_created_or_approved,0);
 assert.equal(q.redirects_created,0);
 assert.equal(q.existing_zip_research_altered,false);
});
test('municipal map assets and area-specific ZIP context match the original planned routes',()=>{
 let total=0;
 for (const [key,spec] of Object.entries(TYPE)){
  const [st,city]=key.split('/');
  const idx=j(`public/signal/assets/region-ids/official-areas/${st}.json`);
  const map=j(`public/signal/assets/region-ids/official-city-neighborhoods/${st}/${city}.geojson`);
  const draft=j(`public/data/named-local-areas/by-city/${st}/${city}.json`);
  const context=j(`public/data/national-city-first/verified-neighborhood-zip-context/${st}.json`);
  assert.equal(map.features.length,spec.n);
  assert.equal(context.relation_is_serviceability,false);
  const slugs=new Set();
  for (const feat of map.features){
   const p=feat.properties;
   slugs.add(p.area_slug);
   assert.equal(p.municipal_geometry_kind,spec.kind);
   assert.equal(p.boundary_precision,spec.precision);
   assert.equal(p.parent_city_slug,city);
   assert.equal(p.state,st);
   assert.equal(p.source_authority,'MUNICIPAL_GIS_OFFICIAL');
   assert.ok(['Polygon','MultiPolygon'].includes(feat.geometry.type));
   const row=idx.areas[city][p.area_slug];
   assert.equal(row.geometry_kind,spec.kind);
   assert.equal(row.source_record_id,p.source_record_id);
   assert.equal(row.status,'VERIFIED_OFFICIAL_POLYGON');
   assert.ok(existsSync(path.join(ROOT,'public/signal/assets/region-ids',row.map_asset)));
   assert.equal(draft.areas[p.area_slug].publicationStatus,'DRAFT_NOINDEX');
   assert.equal(draft.areas[p.area_slug].phase1Identity.readyToIndex,false);
   assert.equal(draft.areas[p.area_slug].phase1Identity.boundaryAsset,row.map_asset);
   assert.equal(draft.areas[p.area_slug].phase1Identity.municipalGeometryKind,spec.kind);
   assert.equal(draft.areas[p.area_slug].phase1Identity.geometrySourceUrl,row.source_url);
   assert.equal(context.areas[city+'/'+p.area_slug].semantic,'ZCTA_POLYGON_INTERSECTION_NOT_ADDRESS_SERVICEABILITY');
   const a={state:st,parentCitySlug:city,slug:p.area_slug,name:draft.areas[p.area_slug].name};
   const resolved=resolveOfficialLocalAreaFromSources(a,idx,feat);
   assert.equal(resolved?.kind,'neighborhood');
   assert.equal(resolved?.feature?.properties?.area_slug,p.area_slug);
   total++;
  }
  assert.equal(slugs.size,spec.n);
 }
 assert.equal(total,88);
});
test('planning-area boundary descriptions are distinguished from legally definitive neighborhood borders',()=>{
 const src=read('src/pages/Area/NamedLocalAreaPage.jsx');
 assert.match(src,/mappedBoundaryDescription/);
 // The customer map now uses concise source-type labels instead of a long disclaimer.
 const map=read('src/components/map/region/routeGeographicFrame.mjs');
 assert.match(map,/Municipal planning area/);
 assert.match(map,/Census neighborhood tabulation area/);
 assert.match(map,/Verified association footprint/);
 assert.match(src,/path=\{path\} noindex/); // test the actual indexing hold, not a customer-facing label
 assert.match(src,/Local internet options/);
});

test('SIGNAL cannot reuse one city overlay for two distinct neighborhoods or ZIP selections',()=>{
  const a={kind:'neighborhood',feature:{properties:{state:'IL',parent_city_slug:'chicago',area_slug:'albany-park',source_authority:'MUNICIPAL_GIS_OFFICIAL'}}};
  const b={kind:'neighborhood',feature:{properties:{state:'IL',parent_city_slug:'chicago',area_slug:'north-lawndale',source_authority:'MUNICIPAL_GIS_OFFICIAL'}}};
  assert.notEqual(regionOutlineKey(a),regionOutlineKey(b));
  assert.notEqual(regionOutlineKey({kind:'zcta-list',zips:['60618']}),regionOutlineKey({kind:'zcta-list',zips:['60659']}));
  assert.notEqual(regionOutlineKey({kind:'place',geoid:'1714000'}),regionOutlineKey({kind:'place',geoid:'1714400'}));
  const signal=read('src/components/map/engine/signalEngine.js');
  assert.match(signal,/regionOutlineKey\(requestedRegion\)/);
});

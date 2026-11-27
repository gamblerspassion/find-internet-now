import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveOfficialLocalAreaFromSources } from '../src/components/map/region/resolveLocalAreaOutline.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>fs.readFileSync(path.join(ROOT,p),'utf8');
const j=(p)=>JSON.parse(read(p));

test('production place pmtiles has 32,629 genuine 2025 Census place polygon IDs and zero tile decode failures',()=>{
 const qa=j('release-evidence/phase1-national/PMTILES_2025_MAP_CENSUS_ID_QA.json');
 assert.equal(qa.distinct_2025_tile_place_geoids,32629);
 assert.equal(qa.tile_payload_errors,0);
 assert.equal(qa.tile_payloads_read,86782);
 assert.equal(qa.historical_towns_with_any_2025_tile_match,1875);
});
test('national page map audit reconciles every draft and all existing city cameras',()=>{
 const qa=j('release-evidence/phase1-national/PHASE1_NATIONAL_MAP_READINESS_QA.json');
 const n=qa.counts;
 assert.equal(n.register_total,46056);
 assert.equal(n.city_camera_current+n.city_camera_fallback,26702);
 assert.equal(n.main_city_official_outline+n.main_city_camera_only_no_polygon+(n.main_city_bad_outline_ID||0),26702);
 assert.equal(n.new_town_official_outline+n.new_town_held,1692);
 assert.equal(n.independent_zip_map,3645);
 assert.equal(n.named_area_no_official_polygon,6802);
 assert.equal(qa.false_neighborhood_outlines_enabled,0);
 assert.equal(qa.official_neighborhood_geojson_imported,0);
});
test('actual additional Census town polygons are selectable and neighborhoods without source geometry are not',()=>{
 const al=j('public/signal/assets/region-ids/official-areas/AL.json');
 assert.equal(al.schema,'fin-official-area-geometry-index-v1');
 const a={state:'AL',parentCitySlug:'birmingham',slug:'center-point',name:'Center Point'};
 const town=resolveOfficialLocalAreaFromSources(a,al);
 assert.equal(town?.kind,'place');
 assert.match(town.geoid,/^\d{7}$/);
 assert.equal(resolveOfficialLocalAreaFromSources({...a,slug:'made-up'},al),null);
 const oh=j('public/signal/assets/region-ids/official-areas/OH.json');
 assert.equal(resolveOfficialLocalAreaFromSources({state:'OH',parentCitySlug:'cincinnati',slug:'hyde-park',name:'Hyde Park'},oh),null);
});
test('municipal neighborhood boundary must be a real polygon with matched authority, state, city and slug',()=>{
 const a={state:'OH',parentCitySlug:'cincinnati',slug:'hyde-park',name:'Hyde Park'};
 const index={schema:'fin-official-area-geometry-index-v1',state:'OH',areas:{cincinnati:{'hyde-park':{status:'VERIFIED_OFFICIAL_POLYGON',authority:'MUNICIPAL_GIS_OFFICIAL',source_url:'https://example.test/official'}}},censusPlaces:{}};
 const feature={type:'Feature',geometry:{type:'Polygon',coordinates:[[[-84.44,39.12],[-84.43,39.12],[-84.43,39.13],[-84.44,39.12]]]},properties:{source_authority:'MUNICIPAL_GIS_OFFICIAL',area_slug:'hyde-park',parent_city_slug:'cincinnati',state:'OH'}};
 assert.equal(resolveOfficialLocalAreaFromSources(a,index,feature).kind,'neighborhood');
 assert.equal(resolveOfficialLocalAreaFromSources(a,index,{...feature,geometry:{type:'Point',coordinates:[-84.44,39.12]}}),null);
 assert.equal(resolveOfficialLocalAreaFromSources(a,index,{...feature,properties:{...feature.properties,area_slug:'westwood'}}),null);
 assert.equal(resolveOfficialLocalAreaFromSources(a,index,{...feature,properties:{...feature.properties,source_authority:'OSM_NAME_POINT'}}),null);
});
test('named-area maps cannot render parent-city or ZIP outlines as if they were real neighborhood borders',()=>{
 const named=read('src/pages/Area/NamedLocalAreaPage.jsx');
 const map=read('src/components/map/RegionalMap.jsx');
 const resolver=read('src/components/map/region/routeGeographicFrame.mjs');
 assert.match(named,/area=\{a\}/);
 assert.doesNotMatch(named,/focus=\{\{city:a\.parentCity,citySlug:a\.parentCitySlug,state:a\.state,zip:/);
 assert.match(map,/getRouteGeographicFrame/);
 assert.match(resolver,/resolveLocalAreaOutline\(area\)/);
 assert.match(resolver,/not a neighborhood boundary/);
 assert.match(resolver,/not a municipal boundary/);
});
test('SIGNAL and MapLibre fallback use the same design tokens and satellite style',()=>{
 const tokens=read('src/components/map/region/outlineTokens.mjs');
 const signal=read('src/components/map/engine/signalEngine.js');
 const basic=read('src/components/map/engine/maplibreEngine.js');
 const sat=read('src/vendor/signal-engine/src/SignalV19SatelliteStyle.mjs');
 const zip=read('public/zip-map/map-widget.html');
 assert.match(tokens,/#61e4c3/);
 assert.match(tokens,/#087c67/);
 assert.match(signal,/AREA_OUTLINE_STYLE/);
 assert.match(basic,/AREA_OUTLINE_STYLE/);
 assert.match(basic,/createV19SatelliteStyle/);
 assert.match(basic,/setRegion:/);
 assert.match(sat,/'raster-brightness-max':\.40/);
 assert.match(sat,/'raster-saturation':-\.81/);
 assert.match(zip,/'line-color':'#61e4c3'/);
});

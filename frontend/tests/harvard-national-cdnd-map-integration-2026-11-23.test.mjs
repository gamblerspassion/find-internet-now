import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {resolveOfficialLocalAreaFromSources} from '../src/components/map/region/resolveLocalAreaOutline.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const json=(relative)=>JSON.parse(fs.readFileSync(path.join(ROOT,relative),'utf8'));

test('Harvard Cincinnati Hyde Park polygon is source-backed and map-resolvable',()=>{
 const index=json('public/signal/assets/region-ids/official-areas/OH.json');
 const geoms=json('public/signal/assets/region-ids/official-city-neighborhoods/OH/cincinnati.geojson');
 const row=index.areas.cincinnati['hyde-park'];
 assert.equal(row.status,'VERIFIED_OFFICIAL_POLYGON');
 assert.equal(row.authority,'CDND_CITY_DEFINED');
 assert.match(row.map_asset,/cincinnati.geojson$/);
 const feature=geoms.features.find(f=>f.properties.area_slug==='hyde-park');
 assert.ok(feature);
 assert.equal(feature.properties.name,'Hyde Park');
 assert.equal(feature.geometry.type,'Polygon');
 const result=resolveOfficialLocalAreaFromSources({state:'OH',parentCitySlug:'cincinnati',slug:'hyde-park',name:'Hyde Park'},index,feature);
 assert.equal(result?.kind,'neighborhood');
 assert.equal(result?.authority,'CDND_CITY_DEFINED');
 assert.equal(resolveOfficialLocalAreaFromSources({state:'OH',parentCitySlug:'cincinnati',slug:'made-up',name:'Made Up'},index,feature),null);
});

test('Harvard city polygons and candidate routes are never auto-approved for Google',()=>{
 const ci=json('public/signal/assets/region-ids/official-city-neighborhoods/OH/cincinnati.geojson');
 assert.equal(ci.type,'FeatureCollection');
 assert.equal(ci.features.length,68); // Seven source labels repeat: hold ambiguous slug collisions
 assert.ok(ci.features.every(f=>f.properties.index_status==='DRAFT_NOT_SEO_APPROVED'));
 const index=json('public/signal/assets/region-ids/official-areas/OH.json');
 assert.equal(index.areas.cincinnati['hyde-park'].indexing,'STILL_REQUIRES_DISTINCT_CONTENT_AND_SHOPPING_QA');
});

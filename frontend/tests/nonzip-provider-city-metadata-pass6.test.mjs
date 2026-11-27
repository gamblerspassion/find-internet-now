import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localProviderAnswer, providerCityDifferenceSampleQuality } from '../src/content/providerCityContent.js';
import { localProviderMetaDescription } from '../src/content/localEditorialIntro.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=path.join(root,'public/data');
const J=p=>JSON.parse(fs.readFileSync(path.join(base,p),'utf8'));
const release=J('seo/release-manifest.json');
const cache=new Map();
const rows=release.familyPaths.provider_city.map(route=>{
 const [, ,st,slug,brand]=route.split('/');const ST=st.toUpperCase();
 if(!cache.has(ST))cache.set(ST,J(`provider-cities/${ST}.json`).cities);
 return {route,record:cache.get(ST)[slug].brands[brand]};
});
const diffRows=rows.filter(x=>x.record.local_zip_difference);
const sparseRows=diffRows.filter(x=>providerCityDifferenceSampleQuality(x.record)?.limited);
const soundRows=diffRows.filter(x=>providerCityDifferenceSampleQuality(x.record)?.limited===false);

test('Pass 6 keeps publication inventory and raw market page families intact',()=>{
 assert.equal(release.familyPaths.city.length,2481);
 assert.equal(rows.length,6849);
 assert.equal(diffRows.length,5204);
});
test('all numerical ZIP differences have both directly verified sample counts',()=>{
 assert.equal(diffRows.filter(x=>providerCityDifferenceSampleQuality(x.record)).length,5204);
 for(const {route,record:r} of diffRows){
  const q=providerCityDifferenceSampleQuality(r);
  for(const side of ['higher','lower']){
   assert.ok(Number.isInteger(q.counts[side].reported_locations) && q.counts[side].reported_locations>0,route);
   assert.ok(q.counts[side].source_location_universe>=q.counts[side].reported_locations,route);
  }
 }
});
test('978 low-count or low-universe comparisons are explicitly labeled as small samples',()=>{
 assert.equal(sparseRows.length,978);
 for(const {route,record:r} of sparseRows){
  const q=providerCityDifferenceSampleQuality(r);
  assert.ok(q.limitedCount>=1,route);
  const opening=localProviderAnswer(r);
  assert.match(opening,/small location sample/i,route);
  assert.doesNotMatch(opening,/\d+(?:\.\d+)?%/,route);
 }
});
test('search snippets never lead with misleading percentages for sparse comparisons',()=>{
 for(const {route,record:r} of sparseRows){
  const meta=localProviderMetaDescription(r);
  assert.doesNotMatch(meta,/\d+(?:\.\d+)?%/,route);
  assert.ok(meta.includes(r.brand_name),route);
 }
});
test('4,226 well-sampled difference pages retain numerical local openings',()=>{
 assert.equal(soundRows.length,4226);
 for(const {route,record:r} of soundRows){
  const opening=localProviderAnswer(r),d=r.local_zip_difference;
  assert.ok(opening.includes(d.higher_zip) && opening.includes(d.lower_zip),route);
  assert.ok(opening.includes(`${d.higher_pct}%`) && opening.includes(`${d.lower_pct}%`),route);
 }
});
test('every approved provider-city metadata snippet is distinct, complete and grounded in its provider-city identity',()=>{
 const metas=new Set();
 for(const {route,record:r} of rows){
  const meta=localProviderMetaDescription(r);
  assert.ok(meta.length>=60 && meta.length<=160,route);
  assert.match(meta,/[.!?]$/,route);
  assert.ok(meta.toLowerCase().includes(r.city.toLowerCase()),route);
  assert.ok(meta.includes(r.brand_name),route);
  assert.ok(!metas.has(meta),route);
  metas.add(meta);
 }
 assert.equal(metas.size,6849);
});
test('all 1,645 non-difference pages preserve non-generic local answers',()=>{
 assert.equal(rows.length-diffRows.length,1645);
 for(const {route,record:r} of rows.filter(x=>!x.record.local_zip_difference)){
  const intro=localProviderAnswer(r);
  assert.ok(intro && intro.includes(r.brand_name) && intro.length>100,route);
 }
});
test('UI uses a separately rendered count-based comparison for sparse-source pages',()=>{
 const page=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 for(const phrase of ['providerCityDifferenceSampleQuality','provider-city-sparse-variation-context','variationQuality?.limited', 'source_location_universe','provider-city-original-comparison']) assert.ok(page.includes(phrase),phrase);
});

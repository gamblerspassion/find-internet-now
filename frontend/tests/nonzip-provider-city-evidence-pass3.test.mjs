import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {localProviderAnswer,providerCityIndependentEvidence,providerCityDifferenceSampleQuality} from '../src/content/providerCityContent.js';
import {localProviderMetaDescription} from '../src/content/localEditorialIntro.mjs';
import {isProviderCityIndexEligible,providerCityEligibility,providerCityPublicationEligibility} from '../src/seo/indexEligibility.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public','data');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const manifest=read(path.join(data,'seo','release-manifest.json'));
const cities=Object.fromEntries([...new Set(manifest.familyPaths.provider_city.map(x=>x.split('/')[2].toUpperCase()))].map(st=>[st,read(path.join(data,'provider-cities',st+'.json')).cities]));
const routes=manifest.familyPaths.provider_city;
const records=routes.map(route=>{const [,_,st,slug,brand]=route.split('/');return {route,record:cities[st.toUpperCase()][slug].brands[brand]};});
const examples=records.flatMap(x=>x.record.local_coverage_examples||[]);
const isZip=z=>/^\d{5}$/.test(String(z||''));
const samples=records.filter((x,i)=>i%103===0 || /\/anchorage\/verizon$|\/adamsville\/att$|\/akron\/verizon$/.test(x.route));

test('approved city and provider-city page counts remain exactly as V9',()=>{
  assert.equal(manifest.familyPaths.city.length,2481);
  assert.equal(routes.length,6849);
  assert.equal(new Set(routes).size,routes.length);
});
test('every approved provider-city has at least two distinct actual ZIP evidence cards',()=>{
 for(const {route,record:r} of records){
  const e=r.local_coverage_examples||[];
  assert.ok(e.length>=2,route);
  assert.equal(new Set(e.map(x=>x.zip)).size,e.length,route);
  assert.ok(e.every(x=>r.reported_zips.includes(x.zip)),route);
 }
});
test('17,142 added cards bring approved provider-city coverage examples to 20,680',()=>assert.equal(examples.length,20680));
test('supplemental evidence preserves previously vetted local opening answers on all 5,510 enriched pages',()=>{
 let count=0;
 for(const {route,record:r} of records){
   if(r.local_coverage_examples_role!=='supplemental')continue;
   count++;
   const oldLead=localProviderAnswer({...r,local_coverage_examples:[],local_coverage_examples_role:null});
   const q=providerCityDifferenceSampleQuality(r), evidence=providerCityIndependentEvidence(r)[0];
   if(r.local_zip_difference?.difference_points>=12&&(!q||q.limited)&&evidence){assert.ok(localProviderAnswer(r).includes(evidence.zip),route);assert.match(localProviderAnswer(r),/small location sample or an unverified sample/);}else assert.equal(localProviderAnswer(r),oldLead,route);
 }
 assert.equal(count,5510);
});
test('source percentages are accurate, finite and accompanied by denominators',()=>{
 for(const e of examples){
   assert.ok(isZip(e.zip),JSON.stringify(e));
   assert.ok(['fiber','dsl','cable','fixed_wireless'].includes(e.technology));
   assert.ok(Number.isFinite(e.reported_footprint_pct)&&e.reported_footprint_pct>=0&&e.reported_footprint_pct<=100);
   assert.ok(Number.isInteger(e.reported_locations)&&e.reported_locations>0);
   assert.ok(Number.isInteger(e.reported_location_universe)&&e.reported_location_universe>0);
   assert.ok(e.reported_locations<=e.reported_location_universe);
   assert.ok(Math.abs(100*e.reported_locations/e.reported_location_universe-e.reported_footprint_pct)<0.13);
   assert.match(e.source_period,/^\d{4}-\d{2}-\d{2}$/);
 }
});
test('selected examples trace back to matching FCC brand operators, technology and source period',()=>{
 const marketCache=new Map();
 for(const {route,record:r} of samples){
  for(const e of r.local_coverage_examples){
   const prefix=e.zip.slice(0,3);
   if(!marketCache.has(prefix))marketCache.set(prefix,read(path.join(data,'markets',prefix+'.json')).markets);
   const source=marketCache.get(prefix)?.[e.zip];
   assert.equal(source?.network_data_status,'DIRECT',route);
   assert.ok(source.networks.some(n=>r.operator_ids.includes(n.operator_key) && n.technology===e.technology &&
     n.source_period===e.source_period && n.reported_location_count===e.reported_locations &&
     n.source_location_universe===e.reported_location_universe &&
     Math.abs(n.reported_footprint_pct-e.reported_footprint_pct)<0.011),route+' '+e.zip);
  }
 }
});
test('every approved route continues to render a specific, locally sourced opening answer',()=>{
 for(const {route,record:r} of records){
  const text=localProviderAnswer(r);
  assert.ok(text&&text.includes(r.brand_name)&&text.includes(r.city),route);
  assert.ok(providerCityEligibility(r).eligible,route);if(!isProviderCityIndexEligible(r))assert.equal(providerCityPublicationEligibility(r).reason,"weak_comparison_without_independent_local_evidence",route);
 }
});
test('all approved routes still produce self-contained SEO descriptions',()=>{
 for(const {route,record:r} of records){
  const s=localProviderMetaDescription(r);
  assert.ok(s.length<=160 && /[.!?]$/.test(s),route);
 }
});
test('React coverage section labels representative evidence and source denominator correctly',()=>{
 const jsx=fs.readFileSync(path.join(root,'src','pages','ProviderCity','ProviderCityPage.jsx'),'utf8');
 assert.match(jsx,/stronger and weaker reach/);
 assert.match(jsx,/Reported ZIP-area footprint/);
 assert.match(jsx,/reported_location_universe/);
 assert.doesNotMatch(jsx,/Explore the ZIP areas with the strongest reported network reach/);
});
test('no prices, address guarantees, or new page families are introduced by these evidence cards',()=>{
 for(const {record:r} of records){
  for(const e of r.local_coverage_examples){
    assert.deepEqual(Object.keys(e).sort(),['zip','technology','reported_footprint_pct','reported_locations','reported_location_universe','source_period'].sort());
  }
 }
});

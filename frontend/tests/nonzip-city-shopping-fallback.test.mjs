import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectCityShoppingBrands } from '../src/content/cityShoppingBrands.mjs';
import { scopeCityBrands } from '../src/content/territoryVisibility.mjs';
import { isProviderCityIndexEligible } from '../src/seo/indexEligibility.js';
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(dir,'public','data');
const J=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const release=J(path.join(data,'seo/release-manifest.json'));
const brands=J(path.join(data,'providers/consumer-brands.json')).brands;
const pcRoutes=new Set(release.familyPaths.provider_city);
const children=new Set(release.familyPaths.provider_city.map(r=>r.split('/').slice(0,4).join('/')));
const childless=release.familyPaths.city.filter(r=>!children.has(r));

function sample(name, changes={}) {
  return {brand_id:name,brand_name:name,operator_ids:[name],index_candidate:true,
    technologies:['fiber'],reported_zips:['12345','12346'],reported_zip_count:2,
    city:'Example',city_slug:'example',state:'OH',...changes};
}
test('no approved provider-city child still yields sourced provider overview choices',()=>{
  let record=sample('frontier');
  assert.equal(isProviderCityIndexEligible(record),false);
  const result=selectCityShoppingBrands({frontier:record});
  assert.equal(result.mode,'reported_only');
  assert.equal(result.brands.length,1);
});
test('approved local provider routes coexist with source-backed provider overview choices',()=>{
  const approved=sample('frontier',{local_zip_difference:{technology:'fiber',lower_zip:'12345',higher_zip:'12346',lower_pct:5,higher_pct:65,difference_points:60},local_zip_difference_source_counts:{higher:{reported_locations:130,source_location_universe:200},lower:{reported_locations:10,source_location_universe:200}}});
  assert.equal(isProviderCityIndexEligible(approved),true);
  let result=selectCityShoppingBrands({frontier:approved,tmobile:sample('tmobile')});
  assert.equal(result.mode,'approved_local');
  assert.deepEqual(result.brands.map(b=>b.brand_id),['frontier','tmobile']);
});
test('no bare FCC identities, nonterrestrial records, or unapproved source candidates',()=>{
  const records={numeric:sample('0003510195'),other:sample('outage',{technologies:['satellite']}),missing:sample('unknown',{reported_zips:[]}),unsourced:sample('frontier',{index_candidate:false})};
  assert.equal(selectCityShoppingBrands(records).mode,'none');
});
test('non-indexed local article can still supply a real city shopping option',()=>{
  const limited=sample('tmobile',{index_candidate:false,index_reason:'limited_or_overlapping_local_evidence'});
  assert.equal(isProviderCityIndexEligible(limited),false);
  const res=selectCityShoppingBrands({tmobile:limited});
  assert.equal(res.mode,'reported_only');
  assert.deepEqual(res.brands.map(r=>r.brand_id),['tmobile']);
});
test('non-indexed record with only one reported ZIP is not promoted into the city fallback',()=>{
  const limited=sample('verizon',{index_candidate:false,index_reason:'limited_or_overlapping_local_evidence',reported_zips:['12345'],reported_zip_count:1});
  assert.equal(selectCityShoppingBrands({verizon:limited}).mode,'none');
});
test('scoped carrier restrictions preserved before fallback selection',()=>{
  const outside=scopeCityBrands({spectrum:sample('spectrum',{state:'FL',city_slug:'wesley-chapel'}),frontier:sample('frontier',{state:'FL',city_slug:'wesley-chapel'})},'FL','wesley-chapel');
  assert.equal(Object.hasOwn(outside,'spectrum'),false);
  assert.deepEqual(selectCityShoppingBrands(outside).brands.map(r=>r.brand_id),['frontier']);
});
test('national approved city/provider-city route and index guards are untouched',()=>{
  assert.equal(release.familyPaths.city.length,2481);
  assert.equal(release.familyPaths.provider_city.length,6849);
  assert.equal(childless.length,88);
});
test('all fallback brands in childless city cohort are curated network brands and lead to existing overview routes',()=>{
  let recovered=0,stillEmpty=0,invalid=[];
  let stateCache={};
  for(const route of childless){
    const [,,st,slug]=route.split('/');const ST=st.toUpperCase();
    if(!stateCache[ST]) stateCache[ST]=J(path.join(data,'provider-cities',ST+'.json')).cities;
    const entries=scopeCityBrands(stateCache[ST]?.[slug]?.brands||{},ST,slug);
    const choices=selectCityShoppingBrands(entries);
    if(choices.brands.length) recovered++;
    else stillEmpty++;
    if(choices.mode==='approved_local')invalid.push(`Unexpected locally indexable child: ${route}`);
    for(const brand of choices.brands){
      if(!brands[brand.brand_id])invalid.push(`Missing curated provider profile: ${brand.brand_id} ${route}`);
      if(pcRoutes.has(`${route}/${brand.brand_id}`))invalid.push(`Fallback unnecessarily targets existing approved URL: ${route}/${brand.brand_id}`);
    }
  }
  assert.deepEqual(invalid,[]);
  assert.equal(recovered,86);
  assert.equal(stillEmpty,2);
});
test('city source links use audited approved vs overview route decision',()=>{
  const jsx=fs.readFileSync(path.join(dir,'src/pages/Area/AreaPages.jsx'),'utf8');
  assert.match(jsx,/href:cityBrandHref\(b\)/);
  assert.match(jsx,/to=\{cityBrandHref\(b\)\}/);
  assert.match(jsx,/mappedCityBrand \? cityBrandHref\(mappedCityBrand\)/);
  assert.match(jsx,/selectCityShoppingBrands\(cityBrands\)/);
});

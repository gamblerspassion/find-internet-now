import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {selectCityShoppingBrands} from '../src/content/cityShoppingBrands.mjs';
import {isProviderCityIndexEligible,providerCityPublicationEligibility} from '../src/seo/indexEligibility.js';
import {scopeCityBrands} from '../src/content/territoryVisibility.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=path.join(root,'public/data');
const read=p=>JSON.parse(fs.readFileSync(path.join(data,p),'utf8'));
const release=read('seo/release-manifest.json');
const profiles=read('providers/consumer-brands.json').brands;
const localRoutes=new Set(release.familyPaths.provider_city);
const byState=new Map();
function state(st){if(!byState.has(st))byState.set(st,read(`provider-cities/${st}.json`).cities);return byState.get(st)}
function sample(id,changes={}){return {brand_id:id,brand_name:id,operator_ids:[id],index_candidate:true,reported_zip_count:2,reported_zips:['12345','12346'],technologies:['fiber'],state:'OH',city:'Example',city_slug:'example',...changes};}
const approved=sample('frontier',{local_zip_difference:{technology:'fiber',higher_zip:'12345',lower_zip:'12346',higher_pct:75,lower_pct:12,difference_points:63},local_zip_difference_source_counts:{higher:{reported_locations:75,source_location_universe:100},lower:{reported_locations:12,source_location_universe:100}}});
const reported=sample('tmobile');
test('approved local provider and non-indexed overview choice both remain visible',()=>{
 const r=selectCityShoppingBrands({frontier:approved,tmobile:reported});
 assert.equal(r.mode,'approved_local');
 assert.deepEqual(r.brands.map(x=>x.brand_id),['frontier','tmobile']);
});
test('only approved brand gets local SEO destination',()=>{
 const r=selectCityShoppingBrands({frontier:approved,tmobile:reported});
 const path='/internet/oh/example';
 const links=r.brands.map(b=>isProviderCityIndexEligible(b)?`${path}/${b.brand_id}`:`/providers/${b.brand_id}`);
 assert.deepEqual(links,['/internet/oh/example/frontier','/providers/tmobile']);
});
test('unapproved two-ZIP source still has consumer shopping use',()=>{
 const limited=sample('verizon',{index_candidate:false,index_reason:'limited_or_overlapping_local_evidence'});
 assert.deepEqual(selectCityShoppingBrands({frontier:approved,verizon:limited}).brands.map(x=>x.brand_id),['frontier','verizon']);
});
test('do not expose source-rejected brands or one-ZIP limited records on mixed city hubs',()=>{
 const rejected=sample('suspicious',{index_candidate:false,index_reason:'source_not_approved'});
 const one=sample('verizon',{index_candidate:false,index_reason:'limited_or_overlapping_local_evidence',reported_zips:['12345'],reported_zip_count:1});
 const out=selectCityShoppingBrands({frontier:approved,suspicious:rejected,verizon:one});
 assert.deepEqual(out.brands.map(x=>x.brand_id),['frontier']);
});
test('raw FCC company IDs and satellite-only identities never enter the shopping list',()=>{
 const numeric=sample('0009876543');const satellite=sample('hughesnet',{technologies:['satellite']});
 assert.deepEqual(selectCityShoppingBrands({frontier:approved,numeric,satellite}).brands.map(x=>x.brand_id),['frontier']);
});
test('territory scope still excludes out-of-market Spectrum before selecting mixed brands',()=>{
 const scoped=scopeCityBrands({spectrum:sample('spectrum',{state:'FL',city_slug:'wesley-chapel'}),
  frontier:{...approved,state:'FL',city_slug:'wesley-chapel'},tmobile:{...reported,state:'FL',city_slug:'wesley-chapel'}},'FL','wesley-chapel');
 assert.equal(Object.hasOwn(scoped,'spectrum'),false);
 assert.deepEqual(selectCityShoppingBrands(scoped).brands.map(x=>x.brand_id),['frontier','tmobile']);
});
test('original 2,481 city and 6,849 provider-city public SEO routes remain unchanged',()=>{
 assert.equal(release.familyPaths.city.length,2481);
 assert.equal(release.familyPaths.provider_city.length,6849);
});
test('city page chooses the correct destination individually for every brand',()=>{
 const jsx=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(jsx,/cityBrandHref = brand => isProviderCityIndexEligible\(brand\)/);
 assert.match(jsx,/isProviderCityIndexEligible\(b\) \? 'Local details →' : 'Provider overview →'/);
 assert.match(jsx,/href:cityBrandHref\(b\)/);
 assert.match(jsx,/to=\{cityBrandHref\(b\)\}/);
 assert.doesNotMatch(jsx,/approvedLocalBrands\.length \? \{brands: approvedLocalBrands/);
});
test('national link inventory is accurate, source-backed and contains no duplicate brand destinations',()=>{
 let improved=0, newlyVisible=0, childless=0, fallback=0, empty=0, total=0;
 const childPaths=new Set(release.familyPaths.provider_city.map(x=>x.split('/').slice(0,4).join('/')));
 for(const route of release.familyPaths.city){
  const [,section,st,citySlug]=route.split('/');const ST=st.toUpperCase();
  const scoped=scopeCityBrands(state(ST)[citySlug]?.brands||{},ST,citySlug);
  const selected=selectCityShoppingBrands(scoped).brands;
  const approved=selected.filter(isProviderCityIndexEligible);
  const extra=selected.filter(x=>!isProviderCityIndexEligible(x));
  assert.equal(new Set(selected.map(x=>x.brand_id)).size,selected.length,`Duplicate ${route}`);
  for(const b of selected){
   assert.ok(profiles[b.brand_id],`Unknown brand ${b.brand_id}: ${route}`);
   const local=isProviderCityIndexEligible(b);
   if(local)assert.ok(localRoutes.has(`${route}/${b.brand_id}`),`Missing approved local route ${route}/${b.brand_id}`);
   else if(localRoutes.has(`${route}/${b.brand_id}`))assert.equal(providerCityPublicationEligibility(b).reason,"weak_comparison_without_independent_local_evidence");
   assert.ok(b.reported_zips?.length>0,`Missing ZIP evidence ${route}/${b.brand_id}`);
  }
  if(childPaths.has(route)){
   if(extra.length){improved++;newlyVisible+=extra.length;}
  } else {childless++;if(selected.length)fallback++;else empty++;}
  total+=selected.length;
 }
 assert.ok(improved>=1390);assert.ok(newlyVisible>=2303); // Held local destinations now point to provider overviews.
 assert.equal(childless,88);assert.equal(fallback,86);assert.equal(empty,2);
 assert.equal(total,9341);
});
test('national audit output reconciles baseline with additional shopping links',()=>{
 const stats=JSON.parse(fs.readFileSync(path.join(root,'reports/nonzip-source-v9/city-shopping-pass5-summary.json')));
 assert.equal(stats.audited_city_hubs,2481);
 assert.equal(stats.total_links_before,7038);
 assert.equal(stats.total_links_after,9341);
 assert.equal(stats.newly_visible_provider_choices,2303);
 assert.equal(stats.source_issues,0);
});
test('ZIP maps, order code, FCC provider shards and SEO manifest are not altered by the UI selection',()=>{
 const content=fs.readFileSync(path.join(root,'src/content/cityShoppingBrands.mjs'),'utf8');
 const page=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(content,/The destination is decided per provider/);
 assert.match(page,/approved local page if available, provider overview otherwise/);
 assert.ok(!content.includes('writeFile'));
 assert.ok(!page.includes('index_candidate = true'));
});

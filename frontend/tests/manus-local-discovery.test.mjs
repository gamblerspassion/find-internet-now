import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {isCityIndexEligible,isProviderCityIndexEligible,providerCityEligibility,isConsumerProviderIndexEligible} from '../src/seo/indexEligibility.js';
const root=path.resolve(import.meta.dirname,'..');
const source=p=>fs.readFileSync(path.join(root,p),'utf8');
const data=p=>JSON.parse(source('public/data/'+p));

test('quality rule does not equate a source index candidate with a useful page',()=>{
 const houston=data('provider-cities/TX.json').cities.houston.brands;
 assert.equal(isProviderCityIndexEligible(houston.spectrum),false);
 const weak = data('provider-cities/TX.json').cities.anahuac.brands.verizon;
 assert.equal(isProviderCityIndexEligible(weak),false);
 assert.equal(providerCityEligibility(weak).reason,'insufficient_distinct_local_content');
 assert.equal(isProviderCityIndexEligible({...houston.spectrum,index_candidate:false}),false);
 assert.equal(isProviderCityIndexEligible({...houston.spectrum,operator_ids:[]}),false);
 assert.equal(isCityIndexEligible({seoIndexCandidate:true,zips:[{zip:'12345'}]}),false);
 assert.equal(isConsumerProviderIndexEligible({verifiedNetworkBrand:false,sourceOperatorIds:['spectrum'],marketZipCount:400}),false);
});

test('each approved local route equals the shared predicate, city source, and exact brand identity',()=>{
 const m=data('provider-cities/seo-eligibility.json');
 const approved=new Set(m.providerCityPaths);const cities=new Set(m.cityPaths);
 assert.equal(m.schema,'fin.search-discovery.v1');
 assert.equal(approved.size,6849);assert.equal(cities.size,2481);
 let total=0,accepted=0;
 for(const state of Object.keys(data('provider-cities/manifest.json').by_state)){
  const records=data(`provider-cities/${state}.json`).cities;
  const cityOriginals=data(`overviews/cities_by_state/${state}.json`).cities;
  const cityDirectory=data(`provider-cities/seo-cities/${state}.json`);
  assert.equal(cityDirectory.schema,'fin.state-seo-cities.v1');
  assert.deepEqual(new Set(cityDirectory.slugs),new Set(Object.entries(cityOriginals).filter(([_,city])=>isCityIndexEligible(city)).map(([slug])=>slug)));
  for(const [slug,info] of Object.entries(records))for(const [brand,record] of Object.entries(info.brands)){
   const url=`/internet/${state.toLowerCase()}/${slug}/${brand}`;
   total++;
   const qualifies=isProviderCityIndexEligible(record);
   assert.equal(approved.has(url),providerCityEligibility(record).eligible,url);
   if(qualifies)assert.ok(approved.has(url),url);
   if(qualifies){accepted++;assert.ok(cityOriginals[slug],`no city source for ${url}`);}
  }
 }
 assert.equal(total,10387);assert.equal(accepted,6294);
});

test('page metadata, publication list and city brand links call the same eligibility predicate',()=>{
 const provider=source('src/pages/ProviderCity/ProviderCityPage.jsx');
 const area=source('src/pages/Area/AreaPages.jsx');
 const sitemap=source('src/seo/sitemap.ts');
 const server=source('src/ssr/entry-server.jsx');
 assert.match(provider,/noindex=\{!isProviderCityIndexEligible\(r\)\}/);
 assert.match(area,/selectCityShoppingBrands\(cityBrands\)/);
 assert.match(area,/cityBrandHref = brand => isProviderCityIndexEligible\(brand\)/);
 assert.match(area,/noindex=\{kind === "city" \? !\(isCityIndexEligible\(overview, cityContent, cityPrograms\) \|\| cityFirstSourceEvidence\(overview,cityContent,censusGuide,citySupplement\)\) : !isStateIndexEligible\(overview\)\}/);
 assert.match(area,/state-more-approved-city-links/);
 assert.match(sitemap,/approvedPaths/);
 assert.match(sitemap,/releaseId/);
 assert.match(server,/seo\/release-manifest\.json/);
});

test('national candidate inventory reconciles without publishing an unreviewed site',()=>{
 const r=JSON.parse(source('reports/SEO_PUBLICATION_AUDIT.json'));
 assert.equal(r.publicationStatus,'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA');
 assert.equal(r.totals.sourceZips,41730);
 assert.equal(r.totals.selectedZips+r.heldReasons['zip:context_only']+r.heldReasons['zip:shopping_quality_hold']+r.heldReasons['zip:editorial_review'],41730);
 assert.equal(r.totals.selectedCities,2481);
 assert.equal(r.totals.selectedProviderCities,6849);
 assert.equal(r.totals.allSelectedPaths,r.totals.selectedZips+r.totals.selectedCities+r.totals.selectedProviderCities+r.totals.selectedProviderProfiles+r.pathsByFamily.static+r.totals.selectedProviderStates+r.totals.selectedComparisons);
 assert.equal(r.heldReasons['zip:context_only'],8799);
});

test('moving, bill reduction, disconnected service have distinct useful guidance and real local search',()=>{
 const page=source('src/pages/Intent/IntentPage.jsx');
 const app=source('src/App.js');
 const search=source('src/components/search/LocationSearch.jsx');
 const ssr=source('scripts/ssr-function-entry.mjs');
 const publicPaths=source('src/ssr/publicPaths.mjs');
 assert.match(ssr,/validPublicPagePath/);
 for(const route of ['moving','lower-bill','disconnected']){
  assert.match(app,new RegExp(`path="${route}"`));
  assert.match(page,new RegExp(`(?:"${route}"|${route}):\\s*\\{`));
  assert.match(publicPaths,new RegExp(route));
 }
 assert.match(page,/<LocationSearch/);
 assert.match(search,/\["moving","lower-bill","disconnected"\]/);
 assert.match(search,/shoppingSearchDestination\(s\.href, \{ providerId: brand, intent \}\)/);
 assert.match(source('src/content/shoppingSearchDestination.mjs'),/params\.set\("intent", intent\)/);
 assert.match(page,/Same-day service is not guaranteed/);
 assert.match(page,/promotional pricing ends/);
 assert.match(page,/equipment-return instructions/);
});

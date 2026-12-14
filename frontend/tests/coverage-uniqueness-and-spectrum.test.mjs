import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spectrumZipIsInSalesMarket, scopeZipMarketingResult, spectrumCityIsInSalesMarket } from '../src/content/territoryVisibility.mjs';
import { isProviderCityIndexEligible, isCityIndexEligible } from '../src/seo/indexEligibility.js';
import { PARTNER_BRAND_ORDER } from '../src/config/providerDisplayOrder.js';
const root=path.resolve(import.meta.dirname,'..');
const read = p => JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const brands = read('public/data/providers/consumer-brands.json').brands;
const publication = read('reports/SEO_PUBLICATION_AUDIT.json');

test('Spectrum regional sales presence is Cincinnati / Dayton only, preserving other brands',()=>{
 for(const z of ['45240','45202','45402','45011','45324'])assert.equal(spectrumZipIsInSalesMarket(z),true,z);
 for(const z of ['43215','10001','78250','41011','60629'])assert.equal(spectrumZipIsInSalesMarket(z),false,z);
 assert.equal(spectrumCityIsInSalesMarket('OH','cincinnati'),true);
 assert.equal(spectrumCityIsInSalesMarket('OH','dayton'),true);
 assert.equal(spectrumCityIsInSalesMarket('TX','houston'),false);
 const mock={market:{data:{networks:[{operator_key:'spectrum'},{operator_key:'xfinity'},{operator_key:'frontier'}],findings:[],research:{faqs:[],buyingGuidance:[]}}},shoppingIntelligence:{cards:[]},registry:{spectrum:{name:'Spectrum'},xfinity:{name:'Xfinity'}}};
 assert.deepEqual(scopeZipMarketingResult(mock,'10001').market.data.networks.map(n=>n.operator_key),['xfinity','frontier']);
 assert.deepEqual(scopeZipMarketingResult(mock,'45240').market.data.networks.map(n=>n.operator_key),['spectrum','xfinity','frontier']);
 assert.deepEqual(PARTNER_BRAND_ORDER.slice(0,10),['metronet','frontier','kinetic','att','brightspeed','verizon','spectrum','viasat','optimum','xfinity']);
});

test('territory limits indexable Spectrum city profiles without altering its raw FCC records',()=>{
 const seo=read('public/data/provider-cities/seo-eligibility.json');
 const spectrum=seo.providerCityPaths.filter(p=>p.endsWith('/spectrum'));
 assert.equal(spectrum.length,13);
 assert.ok(spectrum.every(p=>p.startsWith('/internet/oh/')));
 const houston=read('public/data/provider-cities/TX.json').cities.houston.brands.spectrum;
 const cincinnati=read('public/data/provider-cities/OH.json').cities.cincinnati.brands.spectrum;
 assert.equal(isProviderCityIndexEligible(houston),false);
 assert.equal(isProviderCityIndexEligible(cincinnati),true);
 assert.equal(read('reports/SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json').before.providerCityPaths- read('public/data/provider-cities/seo-eligibility.json').providerCityPaths.length,858);
});

test('source-backed city contrasts are geographically checked; fourteen unsupported city SEO pages held',()=>{
 const review=read('reports/CITY_LOCALLY_UNIQUE_ENRICHMENT_2026-11-17.json');
 const manifest=read('public/data/provider-cities/seo-eligibility.json');
 assert.equal(review.enriched,137);
 assert.equal(review.held_no_distinct_numeric_contrast,12);
 const held=read('reports/SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json').held_cities;
 assert.equal(held.length,14);
 for(const p of held){
  assert.ok(!manifest.cityPaths.includes(p),p);
  const [, , state,slug]=p.split('/');
  const record=read(`public/data/overviews/cities_by_state/${state.toUpperCase()}.json`).cities[slug];
  assert.equal(isCityIndexEligible(record),false,p);
 }
 assert.equal(manifest.cityPaths.length,2481);
 assert.equal(read('public/data/overviews/cities_by_state/PA.json').cities.coaldale.cityLocalChoice,undefined);
});

test('local-value repairs add real ZIP-level detail and eliminate exact normalized source-duplicate groups',()=>{
 const fixed=read('reports/EXACT_DUPLICATE_CONTENT_ENRICHMENT_2026-11-17.json');
 const audit=read('reports/full-page-uniqueness/FULL_PAGE_CONTENT_COVERAGE_UNIQUENESS_AUDIT.json');
 assert.equal(fixed.original_duplicate_pages,82);
 assert.equal(fixed.enriched,82);
 assert.equal(audit.full_text_exact_duplicates.exact_identical_after_place_zip_normalization,0);
 const provider=read('public/data/provider-cities/MA.json').cities.somerville.brands.tmobile;
 assert.ok(provider.local_coverage_examples?.length>=2);
 assert.ok(provider.local_coverage_examples.every(e=>Number.isFinite(e.reported_locations)));
 const page=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 assert.match(page,/provider-city-local-coverage-examples/);
 assert.match(page,/reported_locations/);
});

test('coverage priority and publication inventory are complete for this source release',()=>{
 const pages=read('reports/full-page-uniqueness/FULL_PAGE_CONTENT_COVERAGE_UNIQUENESS_AUDIT.json').pages;
 assert.deepEqual(Object.fromEntries(Object.entries(pages).map(([k,v])=>[k,v.total])),{zip:32488,city:2481,provider_city:6849,provider_state:238,provider:14});
 assert.equal(publication.totals.allSelectedPaths,42184);
 assert.equal(publication.totals.selectedComparisons,18);
 assert.equal(publication.publicationStatus,'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA');
 assert.equal(publication.rawMarketIntegrityComplete,true);
 assert.ok(Object.keys(brands).length>=14);
});

test('out-of-region Spectrum city comparisons now use genuine local providers or an SEO hold',()=>{
 const review=read('reports/SPECTRUM_OUT_OF_TERRITORY_CITY_CONTENT_REPAIR_2026-11-17.json');
 assert.equal(review.totals.affected,488);
 assert.equal(review.totals.replacement_brand_pair,479);
 assert.equal(review.totals.local_numeric_fallback,4);
 assert.equal(review.totals.no_supported_alternative,2);
 const seo=new Set(read('public/data/provider-cities/seo-eligibility.json').cityPaths);
 for(const held of review.hold_routes)assert.ok(!seo.has(held),held);
 for(const [st,slug] of [['TX','dallas'],['AL','adamsville'],['CA','alhambra']]){
   const record=read(`public/data/overviews/cities_by_state/${st}.json`).cities[slug];
   const comparison=record.cityNetworkComparison;
   assert.ok(comparison);
   assert.notEqual(comparison.a_id,'spectrum');
   assert.notEqual(comparison.b_id,'spectrum');
   assert.ok(comparison.shared_reported_zip_count>=2);
 }
 const globalFooter=fs.readFileSync(path.join(root,'src/components/layout/SiteFooter.jsx'),'utf8');
 assert.doesNotMatch(globalFooter,/Spectrum vs AT&T|Spectrum vs Frontier|\["Spectrum",/);
});

test('the remaining weak Tennessee ZIP is enriched with documented independent fiber evidence',()=>{
 const row=read('public/data/markets/380.json').markets['38077'];
 const shopping=read('public/data/shopping-guidance/380.json').markets['38077'];
 const blueprint=read('public/data/page-blueprints/380.json').pages['38077'];
 const note=read('reports/LOW_MARKETED_ZIP_CONTENT_REPAIR_2026-11-17.json');
 assert.equal(note.enriched[0].provider,'Gibson Connect');
 assert.match(row.local_answer,/Gibson Connect/);
 assert.ok(shopping.cards.some(c=>c.family==='independent_local_wired_coverage'));
 assert.ok(blueprint.supporting_research.some(c=>c.category==='LOCAL_REPORTED_NETWORK'));
 const pending=fs.readFileSync(path.join(root,'reports/full-page-uniqueness/PAGES_REQUIRING_UNIQUENESS_ENRICHMENT.csv'),'utf8');
 assert.ok(!pending.includes('/zip/38077'));
 const exact=read('reports/full-page-uniqueness/NORMALIZED_FULL_CONTENT_DUPLICATE_GROUPS.json');
 assert.deepEqual(exact.groups,[]);
});

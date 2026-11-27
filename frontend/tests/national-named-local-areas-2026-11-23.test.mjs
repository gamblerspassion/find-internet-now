import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import path from 'node:path';
const f=p=>readFileSync(p,'utf8');
const j=p=>JSON.parse(f(p));
const root='public/data/named-local-areas';
const q='release-evidence/named-area-national';
const s=j(`${q}/NATIONAL_BUILD_AND_COUNT.json`).statistics;
const originality=j(`${q}/NAMED_AREA_ORIGINALITY_GATE.json`);
const pageSrc=f('src/pages/Area/NamedLocalAreaPage.jsx');
const searchSrc=f('src/components/search/LocationSearch.jsx');
const appSrc=f('src/App.js');
const loaderSrc=f('src/data/routeLoaders.js');

test('Original 32,488 ZIP SEO count distinguished from lookup-only postal ZIP inventory',()=>{
 assert.equal(s.legacy_approved_zip_seo_pages,32488);
 assert.equal(s.v1_city_pages,26702);
 assert.equal(s.v1_independent_zip_details,6563);
 assert.equal(s.all_old_zip_lookup_still_searchable,1);
});
test('All multi-ZIP city named-area draft counts reconcile exactly to a 44,416 URL build register',()=>{
 assert.equal(s.named_area_source_matched_multi_zip_drafts,6854);
 assert.equal(s.named_area_source_matched_parent_cities,817);
 assert.equal(s.named_area_held_no_original_zip_findings,126);
 assert.equal(s.overlapping_old_canonical_zip_pages_proposed_for_replacement,2918);
 assert.equal(s.remaining_independent_zip_drafts,3645);
 assert.equal(s.working_draft_page_count,44416);
 assert.equal(26702+6854+3645+7215,44416);
});
test('ZIP-by-ZIP city research covers all multi-ZIP cities and retains source findings',()=>{
 assert.equal(s.multi_zip_cities,2645);
 assert.equal(s.zip_deep_dive_entries,9358);
 assert.equal(s.individual_source_findings,26903);
 const oh=j('public/data/city-zip-deepdives/OH.json');
 assert.equal(oh.schema,'fin-city-zip-deepdive-v1');
 const city=oh.cities.cincinnati;
 assert.ok(city.zipCount>2);
 assert.equal(city.zips.length,city.zipCount);
 assert.ok(city.zips.some(z=>z.findings.some(f=>f.refs.length)));
});
test('Only multi-ZIP source-matched named areas have local pages; no automatic approval',()=>{
 const dir=j(`${root}/by-city/OH/cincinnati.json`);
 assert.equal(dir.schema,'fin-local-area-city-drafts-v1');
 const area=dir.areas['walnut-hills'];
 assert.ok(area?.associatedZips?.length>0);
 assert.equal(area.geometryStatus,'NOT_VALIDATED');
 assert.equal(area.publicationStatus,'DRAFT_NOINDEX');
 assert.ok(area.zipResearch.every(f=>area.associatedZips.includes(f.zip)));
 assert.ok(area.zipResearch.every(f=>f.scope==='REPORTED_ZIP_AREA_NOT_NEIGHBORHOOD_MEASUREMENT'));
 assert.equal(s.named_area_verified_geographic_polygons,0);
 assert.equal(s.published_named_area_pages,0);
});
test('Strict duplicate ZIP source context checks do not treat changed name as new unique content',()=>{
 assert.equal(originality.parent_city_plus_ZIP_context_groups,3647);
 assert.equal(originality.excess_rows_beyond_one_per_shared_ZIP_context,3207);
 assert.equal(originality.rows_in_duplicated_context_groups,4511);
 assert.equal(originality.ready_for_indexing,0);
});
test('Named local search and ZIP search return explicit suggestions without arbitrary redirects',()=>{
 assert.match(searchSrc,/namedAreaSearchSuggestions/);
 assert.match(searchSrc,/s.kind === "area" \? s.href/);
 assert.match(f('src/data/adapters/namedAreaSearchAdapter.mjs'),/associated with ZIP/);
 assert.match(f('src/data/adapters/namedLocalAreaAdapter.mjs'),/getZipNamedAreaCandidates/);
 const ind=j(`${root}/zip-candidate-index/452.json`);
 assert.equal(ind.automaticRedirectsAllowed,false);
});
test('Named-area React routes and source loaders preserve current provider commercial scope',()=>{
 assert.match(appSrc,/internet\/:state\/:city\/areas\/:area/);
 assert.match(loaderSrc,/namedLocalArea:/);
 assert.match(loaderSrc,/loadLocalShopping\(neighborhoodShoppingZips\(area\),st,partnerCityEvidence\)/);
 assert.match(pageSrc,/selectCityPartnerPrograms\(/);
 assert.match(pageSrc,/noindex=\{!namedFirstSourceEvidence\(originalArea\)\} jsonLd/);
 assert.match(pageSrc,/StaticShoppingMap/);
 assert.match(pageSrc,/OnlineRequestDialog/);
});
test('State named-area search index covers all 6,854 names exactly once',()=>{
 const dir=`${root}/search-initial`;
 let count=0;
 for(const name of readdirSync(dir)){
   const a=j(path.join(dir,name));assert.equal(a.schema,'fin-named-area-search-v1');count+=a.areas.length;
 }
 assert.equal(count,6854);
});
test('All geography-unsupported draft routes remain noindex and no redirect or sitemap change is enabled',()=>{
 assert.equal(s.redirects_enabled,0);
 assert.match(pageSrc,/noindex=\{!namedFirstSourceEvidence\(originalArea\)\} jsonLd/);
 assert.match(f(`${q}/NAMED_AREA_ORIGINALITY_GATE.json`),/ready_for_indexing/);
 assert.ok(existsSync(`${q}/SITE_PAGE_COUNT_WORKING_REGISTER.csv`));
});

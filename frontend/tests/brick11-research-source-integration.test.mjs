import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { isCityIndexEligible, isProviderCityIndexEligible } from '../src/seo/indexEligibility.js';
import { localProviderAnswer } from '../src/content/providerCityContent.js';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const bridge=()=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'research-contract/source-bridge/r36_r35_accepted_zip_context.json.gz'))));

test('Original R36/R35 source bridge is provenance-gated and archival observations are not current offer claims',()=>{
 const qa=read('research-contract/source-bridge/BRIDGE_PROVENANCE_QA.json');
 assert.equal(qa.source_zip_records,33791);
 assert.equal(qa.source_accepted_metric_rows.official_adjacent_zcta_count,33791);
 assert.equal(qa.source_accepted_metric_rows.share_of_observed_h3_cells_reporting_fiber,32931);
 assert.ok(qa.input_sha256.r36.length===64 && qa.input_sha256.r35.length===64);
 const entry=bridge()['45240'];
 assert.ok(entry.r36.share_of_observed_h3_cells_reporting_fiber.id);
 assert.match(entry.r36.share_of_observed_h3_cells_reporting_fiber.scope,/archived/);
 assert.ok(entry.borders.some(b=>b[0]==='45218'));
});
test('New ZIP findings are real source-backed, stay distinct from retail quotes and reconcile with the published editorial decision',()=>{
 const mm=read('public/data/markets/452.json').markets['45240'];
 const editorial=read('public/data/editorial/452.json').pages['45240'];
 const derived=mm.findings.filter(f=>f.finding_id?.startsWith('fi_'));
 assert.ok(derived.length>0);
 for(const f of derived){
  assert.ok(f.evidence_refs.length);
  assert.ok(f.consumer_explanation.length>80);
  assert.ok(!f.consumer_explanation.includes('$'));
 }
 for(const item of editorial.selected)assert.ok(mm.findings.some(f=>f.finding_id===item.finding_id));
 assert.equal(editorial.decision,'QUALITY_CANDIDATE');
});
test('R36 archived map-cell findings have a different observation period and cannot assert present-day available homes',()=>{
 const market=read('public/data/markets/405.json').markets['40502'];
 for(const finding of market.findings.filter(f=>f.category==='ARCHIVED_OBSERVED_CELL_TECH_MIX')){
  assert.match(finding.source_period,/archived/i);
  assert.match(finding.consumer_explanation,/not shares of homes/i);
  assert.match(finding.consumer_explanation,/uncertified/);
  assert.ok(finding.evidence_refs.every(r=>/^(R28:|R29:|S60:)/.test(r)));
 }
 const adapter=fs.readFileSync(path.join(root,'src/data/adapters/marketAdapter.ts'),'utf8');
 assert.match(adapter,/Archived FCC map-cell research/);
});
test('565 missing provider-city answers now have a measured local contrast; 74 are reviewed rather than automatically published',()=>{
 const audit=read('reports/PROVIDER_CITY_CONTENT_ENRICHMENT_QA.json').summary;
 assert.equal(audit.new_measured_local_contrast,565);
 assert.equal(audit.requires_editorial_hold,74);
 const source=read('public/data/provider-cities/AL.json').cities.dothan.brands.tmobile;
 assert.equal(isProviderCityIndexEligible(source),true);
 assert.match(localProviderAnswer(source),/same ZIP areas/i);
 assert.match(localProviderAnswer(source),/exact address/i);
 const eligibility=read('reports/LOCAL_SEARCH_ELIGIBILITY_QA.json');
 assert.equal(eligibility.approvedProviderCity,7707);
 assert.equal(eligibility.reasons.no_specific_local_shopper_answer,74);
});
test('City GEO18 differences and network-choice comparisons come from the same national source',()=>{
 const geo=read('reports/CITY_GEO18_COMPARISONS_QA.json').national_statistics;
 const choice=read('reports/CITY_BUYER_CHOICES_QA.json').national_statistics;
 assert.equal(geo.geo18_measured_city_comparisons,1106);
 assert.equal(choice.source_supported_brand_comparisons,2233);
 assert.equal(choice.city_editorial_review,90);
 const city=read('public/data/overviews/cities_by_state/OH.json').cities.cincinnati;
 assert.ok(city.geo18Comparison);
 assert.equal(city.geo18Comparison.source_period,'2025-12-31');
 assert.equal(isCityIndexEligible(city),true);
 const weak=read('public/data/overviews/cities_by_state/RI.json').cities.greenville;
 assert.equal(isCityIndexEligible(weak),false);
});
test('All provider-city index paths have qualifying city hubs and the publication totals match source facts',()=>{
 const manifest=read('public/data/provider-cities/seo-eligibility.json');
 const citySet=new Set(manifest.cityPaths);
 for(const p of manifest.providerCityPaths){
  const hub=p.substring(0,p.lastIndexOf('/'));
  if(!citySet.has(hub))assert.ok(new Set(read('reports/SPECTRUM_AND_CITY_PUBLICATION_RECONCILIATION_2026-11-17.json').held_cities).has(hub),`unexpected missing city hub for ${p}`);
 }
 const qa=read('reports/SEO_PUBLICATION_AUDIT.json');
 assert.equal(qa.publicationStatus,'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA');
 assert.equal(qa.totals.allSelectedPaths,qa.totals.selectedZips+qa.totals.selectedCities+qa.totals.selectedProviderCities+qa.totals.selectedProviderProfiles+qa.pathsByFamily.static+qa.totals.selectedProviderStates+qa.totals.selectedComparisons);
 assert.equal(qa.totals.sourceZips,41730);
});
test('Historical keyword ownership and publication routes reconcile without inventing demand or new pages',()=>{
 const qa=read('reports/content-engine/KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json');
 const inventory=read('reports/SEO_PUBLICATION_AUDIT.json');
 assert.equal(qa.historical_audited_terms,10856);
 assert.equal(qa.manual_review_before,481);
 assert.equal(qa.current_route_owner_count, inventory.totals.allSelectedPaths);
 assert.equal(Object.values(qa.route_family_counts).reduce((a,b)=>a+b,0),qa.current_route_owner_count);
 assert.equal(qa.keywords_with_direct_specific_route+qa.keywords_held_or_excluded,10856);
 assert.equal(qa.candidate_paths_with_no_explicit_archived_keyword+qa.keyword_owner_paths_in_publication_set,qa.current_route_owner_count);
 assert.equal(qa.current_search_volume_verified,false);
 assert.equal(qa.no_new_routes_created,true);
 assert.equal(qa.publication_approved,false);
 const sample=fs.readFileSync(path.join(root,'reports/content-engine/KEYWORD_OWNER_DECISIONS_ALL_10856.csv'),'utf8');
 assert.ok(sample.includes('HOLD_CURRENT_RETAIL_QUOTE_REQUIRED'));
 assert.ok(sample.includes('HOLD_UNVERIFIED_RETAIL_PRICE_INTENT'));
});
test('Reconciled editorial queue holds only unsupported routes and preserves lookup',()=>{
 const qa=read('reports/content-engine/BRICK12_EDITORIAL_HOLDS_QA.json');
 assert.deepEqual(qa.by_family,{zip:267,city:90,provider_city:74});
 assert.equal(qa.total_hold_routes,431);
 assert.equal(qa.lookup_routes_preserved,true);
 assert.equal(qa.automatic_publication_approved,false);
 const csv=fs.readFileSync(path.join(root,'reports/content-engine/BRICK12_EDITORIAL_REVIEW_ACTIONS.csv'),'utf8');
 assert.ok(csv.includes('no_specialized_local_shopper_answer'));
 assert.ok(csv.includes('same_substantive_evidence_signature_as_other_zip'));
});
test('Unmapped consumer brands and wireless-phone queries never inherit misleading home-internet SEO owners',()=>{
 const qa=read('reports/content-engine/KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json');
 assert.ok(qa.keyword_decisions.HOLD_UNMAPPED_CONSUMER_BRAND>=400);
 assert.ok(qa.keyword_decisions.HOLD_WIRELESS_PHONE_INTENT>=100);
 const rows=fs.readFileSync(path.join(root,'reports/content-engine/KEYWORD_OWNER_DECISIONS_ALL_10856.csv'),'utf8').split(/\r?\n/);
 for(const [term,hold] of [['google fiber','HOLD_UNMAPPED_CONSUMER_BRAND'],['ziply fiber','HOLD_UNMAPPED_CONSUMER_BRAND'],['cox internet deals','HOLD_UNMAPPED_CONSUMER_BRAND'],['t mobile magenta plans','HOLD_WIRELESS_PHONE_INTENT'],['spectrum mobile deals','HOLD_WIRELESS_PHONE_INTENT']]){
  const row=rows.find(line=>line.startsWith(term+','));
  assert.ok(row,`historic term ${term} was dropped`);
  assert.ok(row.includes(hold),`${term} not held under ${hold}`);
  assert.ok(row.includes(',,HOLD_'+hold.slice(5)),`${term} somehow retained a primary route`);
 }
});

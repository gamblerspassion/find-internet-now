import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const p=(name)=>path.join(ROOT,'release-evidence','phase1-national',name);
const json=(name)=>JSON.parse(fs.readFileSync(p(name),'utf8'));
const lines=(name)=>fs.readFileSync(p(name),'utf8').trimEnd().split(/\r?\n/);

test('phase 1 covers the original 32,488 source-approved SEO ZIPs and excludes postal-only pages',()=>{
 const r=json('PHASE1_NATIONAL_QA_MANIFEST.json');
 assert.equal(r.integrity.original_zip_seo_records,32488);
 assert.equal(r.integrity.postal_only_in_original,0);
 assert.equal(Object.values(r.old_zip_actions).reduce((a,b)=>a+b,0),32488);
 assert.equal(lines('ORIGINAL_32488_ZIP_SEO_DECISIONS_VERIFIED.csv').length-1,32488);
});
test('phase 1 Census identity covers all 26,702 existing city routes and 567 extra 2020 Census places',()=>{
 const r=json('PHASE1_NATIONAL_QA_MANIFEST.json');
 assert.equal(r.integrity.existing_city_pages,26702);
 assert.equal(Object.values(r.city_census_identity).reduce((a,b)=>a+b,0),26702);
 assert.equal(r.integrity.potential_independent_census_places,567);
 assert.equal(r.potential_census_place_identity.SINGLE_2020_CENSUS_PLACE_IDENTITY,567);
});
test('19,251 original neighborhood names are all classified, without declaring ZIP labels official boundaries',()=>{
 const r=json('ALL_19251_HISTORICAL_NAMES_QA.json');
 assert.equal(r.historical_total,19251);
 assert.equal(Object.values(r.statuses).reduce((a,b)=>a+b,0),19251);
 assert.equal(r.names_eligible_for_immediate_new_website_indexing,0);
 assert.equal(lines('ALL_19251_LEGACY_LOCAL_NAMES_TRIAGE.csv').length-1,19251);
});
test('expanded phase 1 candidate universe holds every candidate and removes six true city duplicates',()=>{
 const r=json('PHASE1_EXPANDED_CANDIDATE_UNIVERSE_QA.json');
 assert.equal(r.prior_working_url_count,44416);
 assert.equal(r.duplicate_historical_drafts_consolidated_into_existing_city,6);
 assert.equal(r.additional_from_historical_19251.new_separate_census_place_candidates,1127);
 assert.equal(r.additional_from_historical_19251.additional_named_local_area_candidates,519);
 assert.equal(r.new_candidate_register_total,46056);
 assert.equal(r.unique_candidate_urls,46056);
 assert.equal(lines('PHASE1_EXPANDED_46056_CANDIDATE_PAGE_REGISTER.csv').length-1,46056);
 assert.equal(r.guaranteed_final_published_count,null);
});
test('no Phase 1 geography audit grants index approval or issues a ZIP redirect',()=>{
 const rows=lines('PHASE1_EXPANDED_46056_CANDIDATE_PAGE_REGISTER.csv');
 assert.ok(rows[0].includes('planned_google_index_status'));
 // Every row is explicitly in the non-authorizing research phase.
 assert.equal(rows.filter(r=>r.includes('NOT_AUTHORIZED_IN_PHASE1')).length,46056);
 assert.equal(rows.filter(r=>r.includes(',YES,1_GEO_CANDIDATE_INVENTORY')).length,0);
});

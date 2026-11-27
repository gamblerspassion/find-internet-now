import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const qa=path.join(root,'release-evidence/named-area-national');
const r=JSON.parse(fs.readFileSync(path.join(qa,'ORIGINAL_32488_ZIP_SEO_MIGRATION_AUDIT.json'),'utf8'));
const names=JSON.parse(fs.readFileSync(path.join(qa,'44_416_DRAFT_PAGE_COUNT_WITH_GEOGRAPHY_GATES.json'),'utf8'));
test('all 32,488 original source-approved SEO ZIP pages have an explicit disposition, excluding postal-only ZIPs',()=>{
 assert.equal(r.original_zip_seo_page_count,32488);
 assert.equal(r.postal_only_in_original_approved_inventory,0);
 assert.equal(r.original_approved_zip_family_actions.CONSOLIDATE_INTO_CITY_AND_REDIRECT_AFTER_QA,23384);
 assert.equal(r.original_approved_zip_family_actions.CITY_CONTENT_OR_ZIP_LOOKUP_NO_SEPARATE_SEO,2516);
 assert.equal(r.original_approved_zip_family_actions.REPAIR_ZCTA_PARENT_BEFORE_URL_CHANGE,25);
 assert.equal(r.original_approved_zip_family_actions.RESEARCH_NAMED_PLACE_REPLACEMENT_PENDING_GEOGRAPHY,2918);
 assert.equal(r.original_approved_zip_family_actions.RETAIN_DISTINCT_ZIP_RESEARCH_PENDING_EDITORIAL_QA,3645);
 assert.equal(Object.values(r.original_approved_zip_family_actions).reduce((x,y)=>x+y,0),32488);
});
test('working 44,416 URL register differentiates Census places, unverified named neighborhoods, and distinct ZIP reports',()=>{
 assert.equal(names.working_url_total,44416);
 assert.equal(names.proposed_top_line.existing_cities_suburbs,26702);
 assert.equal(names.proposed_top_line.potential_separate_census_places,567);
 assert.equal(names.proposed_top_line.unverified_named_local_areas,6287);
 assert.equal(names.proposed_top_line.residual_distinct_zip_reports,3645);
 assert.equal(names.proposed_top_line.other_existing_pages,7215);
 assert.equal(Object.values(names.proposed_top_line).reduce((x,y)=>x+y,0),44416);
 assert.match(names.source_status,/NOT_FINAL_PUBLISHED_SEO_COUNT/);
});

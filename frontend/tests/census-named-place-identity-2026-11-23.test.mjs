import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname, '..');
const qa=path.join(root,'release-evidence/named-area-national');
const audit=JSON.parse(readFileSync(path.join(qa,'CENSUS_PLACE_IDENTITY_AUDIT.json'),'utf8'));
const count=JSON.parse(readFileSync(path.join(qa,'NATIONAL_BUILD_AND_COUNT.json'),'utf8')).statistics;
const evidence=readFileSync(path.join(qa,'NAMED_AREA_CENSUS_PLACE_IDENTITY_REVIEW.csv'),'utf8');
test('2020 census ZCTA-to-place relationship is matched against all national named drafts',()=>{
  assert.equal(audit.draft_rows_checked,count.named_area_source_matched_multi_zip_drafts);
  assert.equal(audit.matched_census_2020_place_name_with_associated_zip,567);
  assert.equal(audit.without_same_name_census_place_relationship,6287);
  assert.equal(audit.matched_census_2020_place_name_with_associated_zip+audit.without_same_name_census_place_relationship,6854);
});
test('Census PLACE matches are flagged for independent suburb/city identity, never assumed neighborhood',()=>{
 assert.match(evidence,/Center Point,AL\/Birmingham|Center Point,\/internet\/al\/birmingham/);
 assert.match(evidence,/CLASSIFY_AS_POTENTIAL_SEPARATE_PLACE_NOT_NEIGHBORHOOD/);
 assert.match(evidence,/NO_SAME_NAME_CENSUS_PLACE_ON_ASSOCIATED_ZIPS/);
});
test('candidate page packets include identity flags and remain noindex',()=>{
 const b=JSON.parse(readFileSync(path.join(root,'public/data/named-local-areas/by-city/AL/birmingham.json'),'utf8'));
 const center=Object.values(b.areas).find(x=>x.name==='Center Point');
 assert.ok(center);
 assert.equal(center.censusPlaceIdentityStatus,'CONFIRMED_2025_SEPARATE_CENSUS_PLACE_WITH_2025_TILE');
 assert.equal(center.phase1Identity.verifiedCensusPlaceGeoid,'0113264');
 assert.equal(center.phase1Identity.censusPlaceSourcePointAgreement,'POINT_INSIDE_2025_CENSUS_PLACE');
 assert.ok(center.census2020PlaceMatches.some(p=>p.censusName==='Center Point city'));
 assert.equal(center.publicationStatus,'DRAFT_NOINDEX');
 assert.equal(center.geometryStatus,'CENSUS_2025_SEPARATE_PLACE_POLYGON_CONFIRMED');
 assert.equal(center.phase1Identity.readyToIndex,false);
});

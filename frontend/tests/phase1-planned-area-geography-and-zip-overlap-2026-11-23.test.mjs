import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
const root=process.cwd();
const qa=JSON.parse(readFileSync(join(root,'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_NAMED_AREA_SPATIAL_RECONCILIATION_QA.json')));
const patch=JSON.parse(readFileSync(join(root,'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_ACTUAL_WEBSITE_AREA_DATA_PATCH_QA.json')));
const cin=JSON.parse(readFileSync(join(root,'public/data/named-local-areas/by-city/OH/cincinnati.json')));
const idx=JSON.parse(readFileSync(join(root,'public/data/named-local-areas/state-city-index/OH.json')));
const geo=JSON.parse(readFileSync(join(root,'public/data/national-city-first/verified-neighborhood-zip-context/OH.json')));

test('all 6,287 original neighborhood drafts and 19,251 historical place names were preserved',()=>{
  assert.equal(qa.original_planned_neighborhood_rows,6287);
  assert.equal(qa.original_planned_rows_preserved,6287);
  assert.equal(qa.historical_name_rows_preserved,19251);
  assert.equal(qa.original_zip_seo_rows,32488);
  const cameraQa=JSON.parse(readFileSync(join(root,'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_NAMED_AREA_CAMERA_VALIDATION_QA.json')));
  assert.equal(cameraQa.total_planned_area_records,6287);
  assert.equal(cameraQa.camera_status_counts.POINT_IN_ASSOCIATED_ZCTA,4619);
  assert.equal(cameraQa.camera_status_counts.POINT_IN_OTHER_ZCTA_NOT_IN_OLD_RESEARCH,1664);
  assert.equal(patch.counts.updated_area_records,6287);
  assert.equal(patch.counts.updated_city_directory_records,6287);
});
test('all verified Harvard neighborhoods receive ZIP geometry crosswalks, not address service claims',()=>{
  assert.equal(qa.mapped_neighborhoods,10284);
  assert.equal(qa.mapped_with_meaningful_zcta_polygon_intersection,10282);
  assert.equal(qa.mapped_cities_with_data,121);
  assert.equal(qa.metadata_guarantees.no_provider_serviceability_claims_from_zip_overlap,true);
  assert.equal(geo.relation_is_serviceability,false);
  assert.equal(geo.areas['cincinnati/east-price-hill'].primary_zcta,'45205');
});
test('old over-broad Cincinnati ZIP associations corrected without deleting legacy research',()=>{
  const area=cin.areas['east-price-hill'];
  assert.equal(area.associatedZips.length,10);
  assert.deepEqual(new Set(area.phase1Identity.verifiedNeighborhoodZctaOverlap),new Set(['45204','45205','45214']));
  assert.ok(area.phase1Identity.legacyZipAssociationsOutsideMappedArea.includes('45238'));
  assert.ok(area.zipResearch.length>0);
  assert.equal(area.publicationStatus,'DRAFT_NOINDEX');
});
test('Census towns are no longer mislabeled as Cincinnati neighborhoods',()=>{
  for(const name of ['deer-park','lockland','mount-healthy']){
    const a=cin.areas[name];
    assert.equal(a.censusPlaceIdentityStatus,'MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW');
    assert.equal(a.phase1Identity.census2025OutlineConfirmedPlaceIds.length,1);
    assert.equal(a.phase1Identity.verifiedCensusPlaceCenter.length,2);
    const index=JSON.parse(readFileSync(join(root,'public/signal/assets/region-ids/official-areas/OH.json')));
    assert.equal(index.censusPlaces.cincinnati[name].geoid,a.phase1Identity.census2025OutlineConfirmedPlaceIds[0]);
    assert.equal(a.phase1Identity.readyToRedirect,false);
    assert.equal(a.publicationStatus,'DRAFT_NOINDEX');
    assert.equal(idx.cities.cincinnati.find(x=>x.slug===name).phase1SeparateCensusPlace,true);
  }
});
test('all national source area shards retain explicitly unapproved indexing and preserve aliases',()=>{
  const states=readdirSync(join(root,'public/data/national-city-first/verified-neighborhood-zip-context')).filter(x=>x.endsWith('.json'));
  // Source geography shards grow as separately verified Harvard associations are added.
  assert.ok(states.length>=36);
  for(const st of states){
    const j=JSON.parse(readFileSync(join(root,'public/data/national-city-first/verified-neighborhood-zip-context',st)));
    assert.equal(j.relation_is_serviceability,false);
    for(const a of Object.values(j.areas)){
      assert.ok(a.boundary_asset);
      const fp=join(root,'public/signal/assets/region-ids/official-city-neighborhoods',a.boundary_asset);
      assert.equal(existsSync(fp),true);
      assert.ok(['ZCTA_POLYGON_INTERSECTION_NOT_ADDRESS_SERVICEABILITY','HARVARD_ASSOCIATION_FOOTPRINT_ZCTA_NOT_NEIGHBORHOOD_OR_SERVICEABILITY'].includes(a.semantic));
    }
  }
});

test('all planned area names are sorted by parent-city geometry instead of postal city text',()=>{
  const x=JSON.parse(readFileSync(join(root,'release-evidence/phase1-national/final-planned-area-reconciliation/FIN_PHASE1_FINAL_GEOGRAPHIC_SORTING_QA.json')));
  assert.equal(x.planned_rows_preserved,6287);
  assert.equal(x.counts.CITY_DEFINED_NEIGHBORHOOD_WITH_VERIFIED_POLYGON,485);
  assert.equal(x.counts.NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY,4224);
  assert.equal(x.counts.NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY,622);
  assert.equal(x.counts.NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE,257);
  assert.equal(x.counts.NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED,498);
  assert.equal(x.counts.SEPARATE_CENSUS_PLACE_NOT_NEIGHBORHOOD,199);
  assert.equal(x.no_original_area_routes_deleted,true);
  const hyde=JSON.parse(readFileSync(join(root,'public/data/named-local-areas/by-city/OH/cincinnati.json'))).areas['east-price-hill'];
  assert.equal(hyde.phase1Identity.verifiedNeighborhoodMapCenter.length,2);
});

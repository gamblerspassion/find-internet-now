/** Verify the actual transferred raw research and geographical relationship
 * independently from the Python route-decision generator. */
import fs from 'node:fs';import assert from 'node:assert/strict';import {consolidatedZipResearch} from '../src/content/consolidatedZipResearch.mjs';
const D='public/data/',E='release-evidence/phase4-locked-transfers/';const read=p=>JSON.parse(fs.readFileSync(D+p,'utf8'));const cache=new Map();const load=p=>{if(!cache.has(p))cache.set(p,fs.existsSync(D+p)?read(p):null);return cache.get(p)};const list=x=>Array.isArray(x)?x:[];
let zipCount=0,rich=0,findings=0,networks=0,speeds=0,namedPairs=0,cityPairs=0;const missing=[];const namedMissing=[];
for(const f of fs.readdirSync(D+'national-city-first/zip-route-decisions')){
 const d=read('national-city-first/zip-route-decisions/'+f),markets=read('markets/'+f).markets;
 for(const [zip,r] of Object.entries(d.decisions)){
  const choices=r.phase4ContentDisposition.choices;if(!choices.length)continue;zipCount++;
  const raw=markets[zip];const report=consolidatedZipResearch(raw,zip,'Local area');assert.ok(report,zip);const x=report.zips[0];
  assert.equal(x.zip,zip);if(x.findings.length||x.networkExamples.length||x.speeds.length)rich++;else missing.push(zip);
  findings+=x.findings.length;networks+=x.networkExamples.length;speeds+=x.speeds.length;
  for(const n of x.networkExamples)assert.ok(raw.networks.some(o=>o.reporter===n.operator&&o.technology===n.technology&&o.reported_footprint_pct===n.reportedPct&&o.reported_location_count===n.reportedLocations&&o.source_location_universe===n.sourceLocationUniverse),zip);
  for(const n of x.speeds)assert.ok(raw.speed_summary.some(o=>o.reporter===n.operator&&o.technology===n.technology&&o.reported_max_download_mbps===n.down&&o.source_reported_locations===n.locations),zip);
  for(const c of choices){const [,section,st,slug,,area]=c.url.split('/');const state=st.toUpperCase();assert.equal(c.state,state);
   if(c.kind==='city'){cityPairs++;const g=load(`phase2-census-guides/${state}.json`)?.cities?.[slug]||load(`phase2-additional-guides/${state}.json`)?.cities?.[slug];const o=g?.newOverview?g.overview:load(`overviews/cities_by_state/${state}.json`)?.cities?.[slug];assert.ok(o?.zips?.some(z=>z.zip===zip),`${zip}:${c.url}`);}
   else{namedPairs++;const e=load(`phase3-neighborhoods/by-city/${state}/${slug}.json`)?.areas?.[area];const a=load(`named-local-areas/by-city/${state}/${slug}.json`)?.areas?.[area]||e?.draft;assert.ok(a,`${zip}:${c.url}`);const i=a.phase1Identity||{},rr=e?.research||{},p=i.parentMunicipalGeography||{},point=rr.localPointContext||{};assert.ok(!a.phase2StandaloneCityGuide&&!/SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY/.test(a.censusPlaceIdentityStatus||''),c.url);
    const mapped=list(i.verifiedNeighborhoodZctaOverlap).includes(zip)||list(i.verifiedAssociationZctaOverlap).includes(zip)||list(rr.geographicContext?.zipIntersections).some(v=>v.zip===zip&&v.sharePct>0);
    const located=list(i.verifiedSourcePointZctas).includes(zip)||(point.basis==='CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA'&&point.zip===zip)||(p.sourcePointInsideOriginalParentCensusPlace===true&&list(i.originalPointContainedZctas).includes(zip));assert.ok(c.basis==='MAPPED_AREA_INTERSECTION'?mapped:located,`${zip}:${c.url}`);
    if(!x.findings.length&&!x.networkExamples.length&&!x.speeds.length)namedMissing.push([zip,c.url]);
   }
  }
 }
}
const qa={uniqueTransferZips:zipCount,richSourceReports:rich,sourceReportsWithoutVisibleResearch:missing,findings,networkExamples:networks,speedObservations:speeds,namedPairs,cityPairs,emptyNamedTransferPairs:namedMissing.length};fs.writeFileSync(E+'SOURCE_TRANSFER_VERIFICATION.json',JSON.stringify(qa,null,2)+'\n');console.log(JSON.stringify({...qa,sourceReportsWithoutVisibleResearch:missing.length},null,2));

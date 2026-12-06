import {spectrumZipIsInSalesMarket} from './territoryVisibility.mjs';
const arr=v=>Array.isArray(v)?v:[];
const number=v=>typeof v==='number'&&Number.isFinite(v);
const goodSpeed=v=>number(v)&&v>0&&v<=10000;
const spectrum=v=>/\bspectrum\b/i.test(JSON.stringify(v??''));
/** Reuse the original ZIP report inside its intended city destination. This
 * adapter operates on research only: never provider offers, ranks or checkout. */
export function consolidatedZipResearch(raw,zip,city,existing={}){
 if(raw?.zip!==zip||!['2020_CENSUS_ZCTA','CENSUS_2020_ZCTA'].includes(raw.geo_basis))return null;
 const permitted=r=>spectrumZipIsInSalesMarket(zip)||!spectrum(r);
 const seen=new Set([existing?.lead,...arr(existing?.supporting)].filter(Boolean).map(f=>f.id||f.headline));
 const findings=arr(raw.findings).filter(f=>permitted(f)&&f.headline_candidate&&f.consumer_explanation&&arr(f.evidence_refs).length&&
   (f.category!=='MULTIGIG_NETWORK_SOURCE_CONTEXT'||(Number(f.measurements?.max_mbps)<=10000&&Number(f.measurements?.reporting_locations_2000)>=10)))
  .filter(f=>!seen.has(f.finding_id||f.headline_candidate)).map(f=>({id:f.finding_id,headline:f.headline_candidate,detail:f.consumer_explanation,refs:f.evidence_refs,sourcePeriod:f.source_period}));
 const networks=arr(raw.networks).filter(n=>permitted(n)&&number(n.reported_footprint_pct)&&n.reported_footprint_pct>=0&&n.reported_footprint_pct<=100&&number(n.reported_location_count)&&number(n.source_location_universe)&&n.source_location_universe>0&&n.reported_location_count>=0&&n.reported_location_count<=n.source_location_universe);
 const networkExamples=['fiber','cable','fixed_wireless','satellite','dsl'].flatMap(technology=>{
  const n=networks.filter(x=>x.technology===technology).sort((a,b)=>b.reported_location_count-a.reported_location_count)[0];
  return n?[{technology,operator:n.reporter,reportedPct:n.reported_footprint_pct,reportedLocations:n.reported_location_count,sourceLocationUniverse:n.source_location_universe}]:[];
 });
 const speeds=arr(raw.speed_summary).filter(s=>permitted(s)&&goodSpeed(s.reported_max_download_mbps)&&s.source_reported_locations>0).map(s=>({operator:s.reporter,technology:s.technology,down:s.reported_max_download_mbps,up:goodSpeed(s.reported_max_upload_mbps)?s.reported_max_upload_mbps:null,period:s.period,locations:s.source_reported_locations}));
 return {city,zipCount:1,zips:[{zip,findings,networkExamples,speeds,dataPeriod:arr(raw.source_periods)[0]||''}]};
}

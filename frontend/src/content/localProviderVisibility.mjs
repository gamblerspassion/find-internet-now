import { getProgramByName, getPublicCheckoutHref } from '../data/commercial/partnerCatalog.mjs';
import { paidProgramInScope, commercialTechnology } from '../data/commercial/allSpeedMarketPolicy.mjs';
import { SPECTRUM_METRO_ZIPS } from './spectrumOhioMetroZips.mjs';
export const validLocalZips = values => [...new Set((values || []).map(z=>String(typeof z==='string'?z:z?.zip||'')).filter(z=>/^\d{5}$/.test(z)))];
export function neighborhoodShoppingZips(area) {
  if(!area)return [];
  const x=area.phase1Identity||{};
  const outside=['NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY','NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE','NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED'].includes(x.parentMunicipalGeography?.classification);
  const evidence=[x.verifiedNeighborhoodZctaOverlap,x.verifiedCensusPlaceZctaOverlap,x.verifiedAssociationZctaOverlap,x.verifiedSourcePointZctas].find(z=>z?.length);
  return validLocalZips(evidence || (!outside&&x.safeOriginalPointCamera?area.associatedZips:[]));
}
/** A territory-review flag cannot expand existing sales scope. Spectrum uses the owner-approved Ohio ZIP allowlist. */
export function localCandidateAllowed(candidate,state,zip) {
  const p=getProgramByName(candidate?.provider);
  if(!p||candidate.address_qualified!==false||!paidProgramInScope(p,state))return false;
  if(p.id==='spectrum')return String(state).toUpperCase()==='OH'&&SPECTRUM_METRO_ZIPS.has(zip);
  return candidate.status!=='territory_review_required';
}
/** Choose dominant reported cable/fiber reach, not a minor fiber observation. */
export function correctSpectrumTechnology(candidates=[],networks=[]) {
  const best=networks.filter(n=>n.providerId==='spectrum'&&['fiber','cable'].includes(n.technology)&&Number.isFinite(n.reportedCoveragePct)).sort((a,b)=>b.reportedCoveragePct-a.reportedCoveragePct || Number(b.technology==='cable')-Number(a.technology==='cable'))[0];
  return candidates.map(c=>getProgramByName(c.provider)?.id==='spectrum'&&best?{...c,technology:best.technology}:c);
}
export function localNetworkRows(markets, brands={}) {
  const aliases=new Map(Object.entries(brands||{}).flatMap(([id,b])=>(b.operator_ids||[]).map(op=>[op,{id,name:b.name}])));
  const rows=[];
  for(const market of markets||[])for(const n of market?.networks||[]){
    if(!n.providerId || !n.technology)continue;
    if(n.providerId==='spectrum' && !SPECTRUM_METRO_ZIPS.has(market.zip))continue;
    const brand=aliases.get(n.providerId);
    rows.push({zip:market.zip,id:n.providerId,brandId:brand?.id||null,name:n.providerId==='att_air'?'AT&T Internet Air':brand?.name||n.providerName,technology:n.technology,maxDownMbps:n.maxDownMbps??null,reach:n.reportedCoveragePct??null});
  }
  return rows;
}
export function groupLocalNetworks(rows=[],zips=[],programs=[]) {
  const allowed=new Set(validLocalZips(zips));
  const featured=new Set(programs.map(p=>`${p.brandId}:${p.technology}`));
  const result=new Map();
  for(const row of rows){
    if(!allowed.has(row.zip)||featured.has(`${row.brandId}:${row.technology}`))continue;
    // Do not repeat an operator already featured under the same brand/service.
    if(programs.some(p=>p.brandId===row.brandId && (p.technology===row.technology || ['spectrum','xfinity'].includes(p.id)&&['fiber','cable'].includes(row.technology))))continue;
    const key=row.id;
    const entry=result.get(key)||{id:row.id,brandId:row.brandId,name:row.name,zips:[],technologies:[],maxDownMbps:null,bestReportedReach:null};
    if(!entry.zips.includes(row.zip))entry.zips.push(row.zip);
    if(!entry.technologies.includes(row.technology))entry.technologies.push(row.technology);
    if(row.maxDownMbps!=null)entry.maxDownMbps=Math.max(entry.maxDownMbps??0,row.maxDownMbps);
    if(row.reach!=null)entry.bestReportedReach=Math.max(entry.bestReportedReach??0,row.reach);
    result.set(key,entry);
  }
  return [...result.values()].sort((a,b)=>Number((b.bestReportedReach??0)>=1)-Number((a.bestReportedReach??0)>=1)||Number(Boolean(b.brandId))-Number(Boolean(a.brandId))||Number(b.technologies.some(t=>['fiber','cable'].includes(t)))-Number(a.technologies.some(t=>['fiber','cable'].includes(t)))||b.zips.length-a.zips.length||(b.bestReportedReach??-1)-(a.bestReportedReach??-1)||a.name.localeCompare(b.name));
}
/** Current ZIP candidates are the same inputs used on the ZIP results page. A positive record is necessary; a missing record is not authorization. */
export function reconcileAreaPrograms(_legacy={},zipFeeds=[],state=''){
  const byZip=new Map(zipFeeds.filter(({zip,data})=>/^\d{5}$/.test(zip)&&String(data?.state||'').toUpperCase()===String(state).toUpperCase()).map(({zip,data})=>[zip,data]));
  const result={};
  // Current ZIP candidates supersede legacy city rows. Never revive excluded or unverified offers.

  for(const [zip,data] of byZip){
    if(String(data?.state||'').toUpperCase()!==String(state).toUpperCase())continue;
    for(const candidate of data.candidates||[]){
      const p=getProgramByName(candidate.provider);
      if(!localCandidateAllowed(candidate,state,zip))continue;
      if(p.id==='starlink'&&!getPublicCheckoutHref(p,candidate))continue;
      if(p.id==='spectrum'&&(String(state).toUpperCase()!=='OH'||!SPECTRUM_METRO_ZIPS.has(zip)))continue;
      const technology=commercialTechnology(candidate.technology);
      // Prefer current ZIP technology; discard a stale legacy row for this exact program and ZIP.
      const rows=(result[p.brandId]||=[]);
      for(const r of rows)if(r.programId===p.id)r.zips=r.zips.filter(z=>z!==zip);
      rows.push({programId:p.id,brandId:p.brandId,technology,rank:candidate.rank,status:candidate.status,zips:[zip]});
    }
  }
  for(const [brand,rows] of Object.entries(result)){
    result[brand]=rows.filter(r=>r.zips.length && (r.programId!=='spectrum'||String(state).toUpperCase()==='OH')).map(r=>r.programId==='spectrum'?{...r,zips:r.zips.filter(z=>SPECTRUM_METRO_ZIPS.has(z))}:r).filter(r=>r.zips.length);
    if(!result[brand].length)delete result[brand];
  }
  return result;
}

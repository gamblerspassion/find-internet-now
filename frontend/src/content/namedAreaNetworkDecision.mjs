import {isNamedLocalityLabel} from './namedLocalityLabel.mjs';
import {comparableWiredRows,findLocalNetworkContrast} from './localNetworkContrast.mjs';
import {scopeLocalNetworkContrast} from './localResearchTerritory.mjs';
import {localReportVisible} from './localResearchVisibility.mjs';
const zipOk=z=>/^\d{5}$/.test(z||'');
const validShare=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=100;
/** Use only measured neighborhood/association intersections or a corroborated
 * point inside its parent city. No postal-name inference or shopping changes. */
export function neighborhoodAnchor(area,research){
 const i=area?.phase1Identity||{},p=i.parentMunicipalGeography||{};
 if(area?.phase2StandaloneCityGuide||/SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY/.test(area?.censusPlaceIdentityStatus||'')||research?.phase3DecisionResearch?.separatePlace)return null;
 const g=research?.geographicContext;
 if(['MAPPED_NEIGHBORHOOD_ZCTA','MAPPED_ASSOCIATION_ZCTA'].includes(g?.scope)){
  const rows=(g.zipIntersections||[]).filter(r=>zipOk(r.zip)&&validShare(r.sharePct)).sort((a,b)=>b.sharePct-a.sharePct||a.zip.localeCompare(b.zip));
  if(rows.length)return {zip:rows[0].zip,basis:'LARGEST_MAPPED_INTERSECTION',sharePct:rows[0].sharePct};
 }
 const originalParent=p.classification==='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY'&&p.sourcePointInsideOriginalParentCensusPlace===true;
 const correctedParent=p.classification==='NAMED_AREA_POINT_IN_VERIFIED_PARENT_CENSUS_CITY'&&p.sourcePointInsideCurrentParentCensusPlace===true&&p.currentParentCityUrl===area.parentCityUrl&&i.confirmedLocationCityUrl===area.parentCityUrl;
 if(originalParent||correctedParent){
  const pt=research?.localPointContext;
  const z=pt?.basis==='CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA'?pt.zip:research?.phase3DecisionResearch?.parentCorroboratedPointZips?.[0];
  if(zipOk(z)&&(i.originalPointContainedZctas||[]).includes(z)&&(!correctedParent||(i.verifiedSourcePointZctas||[]).includes(z)))return {zip:z,basis:'CORROBORATED_POINT'};
 }
 return null;
}
export function comparableAreaRows(m){return comparableWiredRows(m).filter(r=>localReportVisible(r,r.zip));}
/** One measured comparison against a different named locality in the same city.
 * Call with precomputed pair contrasts to avoid reprocessing dense metros. */
export function selectAreaPeer(anchor,peers,getContrast){
 if(!anchor)return null;
 let best=null;
 for(const p of peers){
  if(p.slug===anchor.slug||p.zip===anchor.zip)continue;
  const c=getContrast(anchor.zip,p.zip);if(!c)continue;
  if(!best||c.gapPct>best.contrast.gapPct||c.gapPct===best.contrast.gapPct&&p.slug<best.peer.slug)best={anchor,peer:p,contrast:c};
 }
 return best;
}
export function areaPairContrast(a,b,rows){return scopeLocalNetworkContrast(findLocalNetworkContrast([a,b],rows));}
export function visibleAreaPeer(record,scopedZip=''){
 if(record?.schema!=='fin-named-area-peer-comparison-v1')return null;
 const {anchor,peer,contrast}=record;
 if(!anchor?.zip||!peer?.zip||!isNamedLocalityLabel(anchor?.name)||!isNamedLocalityLabel(peer?.name)||!/^\/internet\/[a-z]{2}\/[a-z0-9-]+\/areas\/[a-z0-9-]+$/.test(peer.route||'')||anchor.zip===peer.zip||scopedZip&&scopedZip!==anchor.zip)return null;
 if(!scopeLocalNetworkContrast(contrast)||![contrast.low?.zip,contrast.high?.zip].includes(anchor.zip)||![contrast.low?.zip,contrast.high?.zip].includes(peer.zip)||!Number.isFinite(contrast.gapPct)||contrast.gapPct<10)return null;
 return record;
}

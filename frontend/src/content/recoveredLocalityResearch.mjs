import {visibleCityDecisionRecords} from './cityDecisionResearch.mjs';
const directStatuses=new Set(['PARENT_AND_ORIGINAL_ZCTA_CORROBORATED','PARENT_AND_NEW_ZCTA_CORROBORATED']);
const cityRoute=/^\/internet\/[a-z]{2}\/[a-z0-9-]+$/;
const zip=/^\d{5}$/;
/** Recovered locality evidence is research only. It never supplies shopping ZIPs,
 * availability, map boundaries or provider eligibility. */
export function recoveredLocalityResearch(area,scopedZip=''){
 const r=area?.phase3Research?.finalLocalityResearch;
 if(r?.schema!=='fin-recovered-locality-research-v1'||r.route!==area.url||r.name!==area.name||r.state!==area.state||r.parent!==area.parentCityUrl||!zip.test(r.zip||'')||r.record?.zip!==r.zip||scopedZip&&scopedZip!==r.zip)return null;
 if(!Array.isArray(r.point)||r.point.length!==2||!r.point.every(Number.isFinite)||Math.abs(r.point[0])>180||Math.abs(r.point[1])>85||!r.legacySourceId)return null;
 const record=visibleCityDecisionRecords({schema:'fin-city-decision-research-v1',records:[r.record]})[0];if(!record)return null;
 const direct=directStatuses.has(r.status)&&r.confirmedCity===r.parent&&/^\d{7}$/.test(r.parentGeoid||'')&&r.containingPlaces?.length===1&&r.containingPlaces[0]===r.parentGeoid;
 const cityTarget=r.status==='POINT_IN_OTHER_EXISTING_CITY'&&cityRoute.test(r.confirmedCity||'')&&r.confirmedCity!==r.parent?r.confirmedCity:null;
 return {record,direct,cityTarget};
}
export function hasRecoveredLocalitySource(area){return !area?.phase3Research?.phase3DecisionResearch?.separatePlace&&recoveredLocalityResearch(area)?.direct===true;}

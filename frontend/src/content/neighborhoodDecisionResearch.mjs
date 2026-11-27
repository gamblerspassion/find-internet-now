import {visibleCityDecisionRecords,cityDecisionInsight} from './cityDecisionResearch.mjs';
const arr=x=>Array.isArray(x)?x:[];
const bases=new Set(['MAPPED_AREA_ZIP','CITY_CORROBORATED_POINT_ZIP','CORROBORATED_POINT_ZIP','ASSOCIATED_ZIP_RESEARCH','RELATED_CITY_OR_ADJACENT_ZIP']);
const localBases=new Set(['MAPPED_AREA_ZIP','CITY_CORROBORATED_POINT_ZIP','CORROBORATED_POINT_ZIP']);
/** Research only: use the same source-row validation and territory rules as city evidence.
 * No inputs to provider choice, address resolution, or ordering are returned. */
export function neighborhoodDecisionRecords(research,scopedZip=''){
 const r=research?.phase3DecisionResearch;if(r?.schema!=='fin-neighborhood-decision-research-v1')return [];
 return arr(r.records).filter(x=>bases.has(x.basis)&&(!scopedZip||x.zip===scopedZip)).flatMap(x=>visibleCityDecisionRecords({schema:'fin-city-decision-research-v1',records:[{...x,basis:'CITY_ASSOCIATED_ZIP'}]}).map(y=>({...y,basis:x.basis})));
}
export function neighborhoodDecisionIsLocal(record){return localBases.has(record?.basis);}
export function neighborhoodDecisionLabel(record){return ({MAPPED_AREA_ZIP:'ZIP area intersecting this community',CITY_CORROBORATED_POINT_ZIP:'ZIP containing the mapped community location',CORROBORATED_POINT_ZIP:'ZIP containing the mapped community location',ASSOCIATED_ZIP_RESEARCH:'Related ZIP research',RELATED_CITY_OR_ADJACENT_ZIP:'Nearby network comparison'})[record?.basis]||'ZIP research';}
export function neighborhoodDecisionInsight(record){return cityDecisionInsight(record);}
/** Source-review eligibility is not publication approval. A historical ZIP
 * association, nearby report or independent city cannot qualify a neighborhood. */
export function hasNeighborhoodDecisionSource(area){
 const r=area?.phase3Research,i=area?.phase1Identity||{},parent=i.parentMunicipalGeography||{};
 if(r?.phase3DecisionResearch?.separatePlace)return false;
 const mapped=new Set([...arr(r?.geographicContext?.zipIntersections).filter(z=>Number(z.sharePct)>0).map(z=>z.zip),...arr(i.verifiedNeighborhoodZctaOverlap),...arr(i.verifiedAssociationZctaOverlap)]);
 const point=r?.localPointContext;
 return neighborhoodDecisionRecords(r).some(x=>x.basis==='MAPPED_AREA_ZIP'&&mapped.has(x.zip)||x.basis==='CORROBORATED_POINT_ZIP'&&point?.basis==='CORROBORATED_LOCALITY_POINT_INSIDE_2020_CENSUS_ZCTA'&&point.zip===x.zip||x.basis==='CITY_CORROBORATED_POINT_ZIP'&&parent.classification==='NAMED_AREA_SOURCE_POINT_INSIDE_PARENT_CITY'&&parent.sourcePointInsideOriginalParentCensusPlace===true&&arr(i.originalPointContainedZctas).includes(x.zip)&&arr(r?.phase3DecisionResearch?.parentCorroboratedPointZips).includes(x.zip));
}

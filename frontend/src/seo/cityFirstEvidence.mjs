import {hasRecoveredLocalitySource} from '../content/recoveredLocalityResearch.mjs';
import {isNamedLocalityLabel} from '../content/namedLocalityLabel.mjs';
import {hasNeighborhoodDecisionSource} from '../content/neighborhoodDecisionResearch.mjs';
import {hasCityDecisionSource} from '../content/cityDecisionResearch.mjs';
import {localReportVisible} from '../content/localResearchVisibility.mjs';
const list=x=>Array.isArray(x)?x:[];
const validZip=z=>/^\d{5}$/.test(z||'');
const currentGuide=g=>!g?.identityStatus||['2020_NAME_2025_ID_MATCH_CURRENT_NAME_PENDING','CURRENT_CENSUS_RENAMED_PLACE'].includes(g.identityStatus);
const visibleDirect=p=>p?.direct===true&&validZip(p.zip)&&list(p.networks).some(n=>localReportVisible(n,p.zip)&&Number(n.universe)>0&&Number(n.locations)>0&&n.period);
/** Source review eligibility, not editorial approval. The signed release and
 * on-page publication policy still require explicit approval of each route. */
export function cityFirstSourceEvidence(overview,content,guide,supplement){
 if(!overview||!list(overview.zips).length)return false;
 if(!currentGuide(guide))return false;
 if(hasCityDecisionSource(overview,guide,supplement))return true;
 if(guide?.independentPlaceReclassification===true&&/^\d{7}$/.test(guide.geoid||'')&&list(guide.profiles).some(p=>p.mapped2025PlaceOverlap===true&&visibleDirect(p)))return true;
 const zips=new Set(overview.zips.map(z=>z.zip));
 const lead=content?.lead;
 if(content?.research_status==='SOURCE_BACKED'&&lead?.headline&&lead.detail&&list(lead.refs).length&&zips.has(lead.zip)&&localReportVisible(lead,lead.zip))return true;
 if(guide?.newOverview&&currentGuide(guide)&&/^\d{7}$/.test(guide.geoid||'')&&list(guide.profiles).some(p=>zips.has(p.zip)&&visibleDirect(p)))return true;
 if(!guide?.newOverview&&list(supplement?.profiles).some(p=>zips.has(p.zip)&&visibleDirect(p)))return true;
 return false;
}
export function namedFirstSourceEvidence(a){
 if(!a||(a.name!=null&&!isNamedLocalityLabel(a.name))||a.phase2StandaloneCityGuide||/SEPARATE_CENSUS_PLACE|CONSOLIDATED_INTO_CURRENT_CITY/.test(a.censusPlaceIdentityStatus||''))return false;
 const r=a.phase3Research; if(!r)return false;
 if(hasNeighborhoodDecisionSource(a)||hasRecoveredLocalitySource(a))return true;
 const geo=r.geographicContext;
 const mapped=list(geo?.zipIntersections).filter(z=>Number(z.sharePct)>0).map(z=>z.zip);
 const point=r.localPointContext?.researchProfileAvailable===true?r.localPointContext.zip:'';
 // A documented locality point is valid geography: a polygon is not required.
 const zips=new Set([...mapped,point].filter(validZip));
 return zips.size>0&&list(r.profiles).some(p=>zips.has(p.zip)&&p.ref&&list(p.technologyLeaders).some(n=>localReportVisible(n,p.zip)&&Number(n.footprintPct)>0));
}

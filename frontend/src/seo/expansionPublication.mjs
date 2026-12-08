import {comparisonRoutes} from '../content/comparisonRoutes.mjs';
import {TOOL_PATHS} from "../content/consumerTools.mjs";
import {STUDY_PATHS,studyReady} from "../content/originalBroadbandStudies.mjs";
import {BRAND_EXPANSION_PATHS,SERVICE_PATHS,PRODUCT_COMPARISON_PATHS,expansionPage} from '../content/providerExpansion.mjs';
/** Additive SEO candidate inventory; never change the owner-locked geography or grant publication. */
import {createHash} from 'node:crypto';
import {COMMERCIAL_PATHS,COMMERCIAL_LANDINGS} from '../content/commercialLandingPages.mjs';
import {GUIDE_EDITORIAL} from '../content/commercialGuideEditorial.mjs';
import {LOCAL_GUIDE_PATHS,localGuideReady,localShoppingEvidence,exactTechnologyPrograms} from '../content/localShoppingSeo.mjs';
import {LOCAL_GUIDE_PILOT,LOCAL_GUIDE_EXPANSION} from '../content/localGuidePilot.mjs';
import {readLocalShoppingIndex} from '../content/localShoppingIndex.mjs';
const digest=paths=>createHash('sha256').update(paths.join('\n')+'\n').digest('hex');
const commercialReady=p=>{const d=COMMERCIAL_LANDINGS[p.slice(1)],g=GUIDE_EDITORIAL[d?.mode];return Boolean(d?.seoTitle&&d?.description&&d?.sectionHeadings?.research&&d?.additionalFaq?.length===2&&g?.faq?.length===2&&g?.research);};
/** read is optional for staging SSR path enumeration. Release validation rechecks actual current data. */
export function expansionPublicationPlan(base,read){
 if(base?.schema!=='fin.locked-city-first-manifest.v1'||base.lockedRecordCount!==55824||base.candidateTotal!==base.candidatePaths?.length||base.candidateSha256!==digest(base.candidatePaths)||new Set(base.candidatePaths).size!==base.candidateTotal)throw Error('Invalid locked SEO baseline');
 const retained=new Set(base.candidatePaths),commercial=COMMERCIAL_PATHS.filter(p=>!retained.has(p)).sort(),local=LOCAL_GUIDE_PATHS.filter(p=>!retained.has(p)).sort();
 const pilot=new Set([...Object.values(LOCAL_GUIDE_PILOT).flat(),...LOCAL_GUIDE_EXPANSION].map(x=>x.path)),ready=[],holds={};
 const cached=new Map();
 for(const p of commercial)if(commercialReady(p))ready.push(p);else holds[p]='COMMERCIAL_EDITORIAL_EVIDENCE_HOLD';
 for(const p of local){const [,,st,city,topic]=p.split('/'),parent=`/internet/${st}/${city}`;let ok=pilot.has(p)&&retained.has(parent);
  if(ok&&read){const state=st.toUpperCase();if(!cached.has(parent)){const overview=read(`overviews/cities_by_state/${state}.json`)?.cities?.[city];const census=read(`phase2-census-guides/${state}.json`)?.cities?.[city]||read(`phase2-additional-guides/${state}.json`)?.cities?.[city];const data=overview&&!census?.newOverview?readLocalShoppingIndex(read(`local-shopping/${state}.json`),overview.zips,state):null;cached.set(parent,data?localShoppingEvidence(exactTechnologyPrograms(data.partnerCityEvidence,data.localShoppingZips,state),data.localNetworkRows,data.localShoppingZips,state):null);}const e=cached.get(parent);ok=Boolean(e&&localGuideReady(e,topic));}
  if(ok)ready.push(p);else holds[p]='LOCAL_GUIDE_EVIDENCE_HOLD';
 }
 const families={provider_expansion:BRAND_EXPANSION_PATHS,service:SERVICE_PATHS,product_comparison:PRODUCT_COMPARISON_PATHS};
 const additions=Object.values(families).flat().filter(p=>!retained.has(p));
 const registry=read?.('providers/registry.json')?.providers,index=read?.('providers/market-zip-index.json')?.providers;
 for(const p of additions){const d=expansionPage(p);let ok=Boolean(d?.ready);if(ok&&read&&d.kind==='brand'){ok=Boolean(registry&&index&&d.operatorIds.every(id=>registry[id]&&index[id])&&new Set(d.operatorIds.flatMap(id=>index[id].zips||[])).size===d.reportedZipCount);}if(ok)ready.push(p);else holds[p]='PROVIDER_EXPANSION_EVIDENCE_HOLD';}
 const toolPaths=TOOL_PATHS.filter(p=>!retained.has(p)),studyPaths=STUDY_PATHS.filter(p=>!retained.has(p));
 for(const p of toolPaths)ready.push(p);
 for(const p of studyPaths)if(studyReady(p))ready.push(p);else holds[p]='ORIGINAL_STUDY_EVIDENCE_HOLD';
 additions.push(...toolPaths,...studyPaths);
 families.tools=toolPaths;families.original_study=studyPaths;
 // Restore existing state directory routes implied by the retained city inventory.
 // Include the existing location directory linked by the primary navigation.
 // Historical editorial classifications must not omit a real parent hub.
 const hubs=[...new Set(['/explore',...(base.familyPaths.city||[]).map(p=>p.match(/^\/internet\/[a-z]{2}(?=\/)/)?.[0]).filter(Boolean)])].filter(p=>!retained.has(p)).sort();
 const comparisons=comparisonRoutes.filter(p=>!retained.has(p));
 const restoredProviderStates=['/providers/xfinity/wi','/providers/metronet/az','/providers/att/hi','/providers/xfinity/nv','/providers/metronet/ok','/providers/metronet/wi'].filter(p=>!retained.has(p));
 const paths=[...base.candidatePaths,...hubs,...comparisons,...restoredProviderStates,...commercial,...local,...additions].sort(),eligible=[...base.sourceReviewEligiblePaths,...hubs,...comparisons,...restoredProviderStates,...ready].sort(),held=[...base.lookupOnlyPaths,...Object.keys(holds)].sort();
 if(new Set(paths).size!==paths.length||new Set([...eligible,...held]).size!==paths.length||eligible.length+held.length!==paths.length)throw Error('Expanded SEO inventory classification mismatch');
 return {...base,lockedInventorySha256:base.candidateSha256,candidatePaths:paths,candidateTotal:paths.length,candidateSha256:digest(paths),familyPaths:{...base.familyPaths,comparison:[...(base.familyPaths.comparison||[]),...comparisons].sort(),provider_state:[...(base.familyPaths.provider_state||[]),...restoredProviderStates].sort(),static:[...(base.familyPaths.static||[]),...hubs].sort(),commercial,local_guide:local,...Object.fromEntries(Object.entries(families).map(([k,v])=>[k,v.filter(p=>additions.includes(p))]))},sourceReviewEligiblePaths:eligible,lookupOnlyPaths:held,lookupOnlyReasons:{...base.lookupOnlyReasons,...holds},sourceReviewCounts:{...base.sourceReviewCounts,comparison:(base.sourceReviewCounts.comparison||0)+comparisons.length,provider_state:(base.sourceReviewCounts.provider_state||0)+restoredProviderStates.length,static:(base.sourceReviewCounts.static||0)+hubs.length,commercial:commercial.filter(p=>ready.includes(p)).length,local_guide:local.filter(p=>ready.includes(p)).length,...Object.fromEntries(Object.entries(families).map(([k,v])=>[k,v.filter(p=>ready.includes(p)).length]))},expansionPaths:[...commercial,...local,...additions],expansionEligiblePaths:ready.sort(),expansionHeldPaths:Object.keys(holds).sort()};
}

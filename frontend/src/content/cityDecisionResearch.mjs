import {localReportVisible} from './localResearchVisibility.mjs';
const arr=x=>Array.isArray(x)?x:[];
const num=x=>typeof x==='number'&&Number.isFinite(x);
const validZip=z=>/^\d{5}$/.test(z||'');
const validNet=n=>n?.reporter&&n.technology&&n.period&&num(n.pct)&&n.pct>0&&n.pct<=100&&num(n.locations)&&num(n.universe)&&n.locations>0&&n.locations<=n.universe;
const validSpeed=n=>n?.reporter&&n.technology&&n.period&&n.source&&num(n.downMbps)&&n.downMbps>0&&n.downMbps<=10000&&num(n.upMbps)&&n.upMbps>=0&&n.upMbps<=10000&&(n.locations===undefined||(num(n.locations)&&n.locations>0));
export function visibleCityDecisionRecords(research){
 if(research?.schema!=='fin-city-decision-research-v1')return [];
 return arr(research.records).filter(r=>validZip(r.zip)&&['CITY_ASSOCIATED_ZIP','CENSUS_PLACE_INTERSECTION','NEARBY_ZIP'].includes(r.basis))
  .map(r=>({...r,networkExamples:arr(r.networkExamples).filter(n=>validNet(n)&&localReportVisible(n,r.zip)),speedExamples:arr(r.speedExamples).filter(n=>validSpeed(n)&&localReportVisible(n,r.zip))}))
  .filter(r=>r.networkExamples.length||r.speedExamples.length);
}
/** Only count actual displayed direct ZIP observations, or a documented place-to-ZIP intersection. Never qualify a city based on an adjacent ZIP or a historical alias alone. */
export function hasCityDecisionSource(overview,guide,supplement){
 const r=supplement?.phase2DecisionResearch;
 if(r?.historicalIdentity)return false;
 const zips=new Set(arr(overview?.zips).map(z=>z.zip));
 const profileZips=new Set(arr(guide?.profiles||supplement?.profiles).filter(p=>num(p.placeLandPct)&&p.placeLandPct>0).map(p=>p.zip));
 const geoid=guide?.geoid||supplement?.historicalPlaceGeoid;
 return visibleCityDecisionRecords(r).some(x=>x.basis==='CITY_ASSOCIATED_ZIP'&&zips.has(x.zip)||x.basis==='CENSUS_PLACE_INTERSECTION'&&/^\d{7}$/.test(geoid||'')&&r.placeGeoid===geoid&&profileZips.has(x.zip));
}
const tech={fiber:'fiber',cable:'cable',dsl:'DSL',fixed_wireless:'fixed wireless',satellite:'satellite'};
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const wired=n=>['fiber','cable','dsl'].includes(n.technology);
/** Compare individual filings, never add overlapping footprints, and never
 * equate source-reported speeds with retail plan availability. */
export function cityDecisionInsight(record){
 const nets=arr(record?.networkExamples),speeds=arr(record?.speedExamples);
 const a=nets.find(wired)||nets.find(n=>n.technology!=='satellite')||nets[0];
 const b=a&&nets.find(n=>n.technology!==a.technology&&n.period===a.period&&n.universe===a.universe&&n.technology!=='satellite');
 const fast=speeds.find(wired)||speeds.find(n=>n.technology!=='satellite')||speeds[0];
 const alt=fast&&speeds.find(n=>n.technology!==fast.technology&&n.period===fast.period&&n.technology!=='satellite');
 if(a&&b)return {headline:`${a.reporter} ${tech[a.technology]} and ${b.reporter} ${tech[b.technology]}`,detail:`In ZIP ${record.zip}, ${a.reporter} reported ${fmt(a.locations)} of ${fmt(a.universe)} locations for ${tech[a.technology]} (${fmt(a.pct)}%). ${b.reporter} reported ${fmt(b.locations)} of the same source-location count for ${tech[b.technology]} (${fmt(b.pct)}%). Compare the two connection types when checking your address.`};
 if(fast&&alt)return {headline:`${tech[fast.technology]} vs. ${tech[alt.technology]} speeds in ${record.zip}`,detail:`In ZIP ${record.zip}, ${fast.reporter} reported up to ${fmt(fast.downMbps)} Mbps download and ${fmt(fast.upMbps)} Mbps upload for ${tech[fast.technology]}; ${alt.reporter} reported ${fmt(alt.downMbps)} Mbps download and ${fmt(alt.upMbps)} Mbps upload for ${tech[alt.technology]}. Compare both download and upload speeds when selecting a plan.`};
 if(a)return {headline:`${a.reporter} ${tech[a.technology]} in ZIP ${record.zip}`,detail:`In ZIP ${record.zip}, the ${tech[a.technology]} report lists ${fmt(a.locations)} of ${fmt(a.universe)} recorded ZIP locations (${fmt(a.pct)}%). ${fast?`${fast.reporter}'s ${tech[fast.technology]} speed filing lists up to ${fmt(fast.downMbps)} Mbps download. `:''}Check which plans are offered at your address.`};
 if(fast)return {headline:`${fast.reporter} ${tech[fast.technology]} speeds in ZIP ${record.zip}`,detail:`In ZIP ${record.zip}, the FCC speed filing reports up to ${fmt(fast.downMbps)} Mbps download and ${fmt(fast.upMbps)} Mbps upload${fast.locations?` across ${fmt(fast.locations)} reported locations`:''}. Compare local plans by address.`};
 return null;
}
/** Scope only research fields, not programs, plans, or order inputs. Keep original
 * source findings in the stored corpus for reuse and verification. */
export function scopeRepairedCityResearch(c){
 if(!c?.phase2PriorLeadId)return c;
 const findings=arr(c.supporting).filter(f=>localReportVisible(f,f.zip));
 const speed_examples=arr(c.speed_examples).filter(f=>localReportVisible(f,f.zip));
 const comparisons=arr(c.comparisons).filter(x=>localReportVisible(x.higher,x.higher?.zip)&&localReportVisible(x.lower,x.lower?.zip));
 const zip_profiles=arr(c.zip_profiles).map(x=>({...x,network_examples:Object.fromEntries(Object.entries(x.network_examples||{}).filter(([,n])=>localReportVisible(n,x.zip)))}));
 return {...c,supporting:findings,speed_examples,comparisons,zip_profiles,comparison_summary:localReportVisible(c.comparison_summary,'')?c.comparison_summary:null,local_areas:arr(c.local_areas).map(a=>localReportVisible(a,a.zip)?a:{...a,headline:null,category:null})};
}

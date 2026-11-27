import { scopeLocalDecisionExample,scopeLocalNetworkContrast } from './localResearchTerritory.mjs';
import { decisionPercent } from './localDecisionEvidence.mjs';
/** Presentation only: choose a displayable source, not a provider or offer. */
export function chooseVisibleDecisionContext(contexts=[],zip=''){
 return contexts.find(c=>c?.examples?.some(e=>(!zip||e.zip===zip)&&scopeLocalDecisionExample(e)))||null;
}
export function chooseVisibleNetworkContrast(contrasts=[],zip=''){
 return contrasts.find(c=>c&&(!zip||[c.low.zip,c.high.zip].includes(zip))&&scopeLocalNetworkContrast(c))||null;
}
export function decisionHighlights(example){
 const e=scopeLocalDecisionExample(example);if(!e)return [];
 const result=[];
 if(e.pair){const {a,b}=e.pair;const aPct=decisionPercent(a.locations,a.universe),bPct=decisionPercent(b.locations,b.universe);
 const delta=Math.abs(aPct-bPct);const first=aPct>=bPct?a:b,second=first===a?b:a;
 result.push({kind:'network',label:'Wired network comparison',value:`${aPct}% / ${bPct}%`,detail:`${a.reporter} (${a.technology}) and ${b.reporter} (${b.technology}) reported footprints in ZIP ${e.zip}.`,action:delta>=10?`Compare ${first.reporter} and ${second.reporter} at your address; their reported reach differs by ${delta.toFixed(1)} percentage points.`:'Check both networks for available speed tiers and monthly plan prices.'});}
 if(e.speed){const s=e.speed,p=decisionPercent(s.gigLocations,s.locations);result.push({kind:'speed',label:`${s.reporter} · Gigabit reach`,value:`${p}%`,detail:`${s.gigLocations.toLocaleString('en-US')} of ${s.locations.toLocaleString('en-US')} reported network locations support 1 Gig or higher.`,action:s.gigLocations<s.locations?'Compare available speed tiers at your address, not just the advertised maximum.':'Compare gigabit and lower-priced tiers for your household.'});}
 return result;
}

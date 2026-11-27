import {recoveredLocalityResearch} from '@/content/recoveredLocalityResearch.mjs';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { DecisionCard } from '@/components/research/CityDecisionResearch';
import { neighborhoodDecisionRecords,neighborhoodDecisionLabel } from '@/content/neighborhoodDecisionResearch.mjs';

/** Add source-backed buying comparisons after the existing map and plan cards.
 * Do not change the selected service ZIP or imply that ZIP data measures a neighborhood. */
export function NeighborhoodDecisionResearch({area,scopedZip='',shoppingZips=[],onFocusZip}){
 const research=area.phase3Research;
 const records=neighborhoodDecisionRecords(research,scopedZip);
 const target=research?.phase3DecisionResearch?.independentCityTarget;
 const recovered=recoveredLocalityResearch(area,scopedZip);
 const hasRecoveredCard=recovered&&!records.some(r=>r.zip===recovered.record.zip);
 if(!records.length&&!target&&!recovered)return null;
 const card=r=><DecisionCard key={r.zip} record={r} contextLabel={neighborhoodDecisionLabel(r)} actionHref="#named-area-address-check" additionalAction={shoppingZips.includes(r.zip)&&typeof onFocusZip==='function'?<a href="#named-area-plans" className="fin-btn-secondary mt-4 inline-flex" onClick={()=>onFocusZip(r.zip)}>Compare plans for ZIP {r.zip}</a>:null}/>;
 return <Section id="neighborhood-decision-research" eyebrow="Compare internet options" title={`Which connection fits your home in ${area.name}?`} lede="Compare network reach, download and upload speeds, then check plans for your address.">
 {target&&<Link to={target} className="fin-btn-secondary mb-4 inline-flex">Explore the full {area.name} city guide →</Link>}
 {recovered&&<div className="mb-4 rounded-xl border border-line bg-white p-5" data-testid="recovered-locality-research">
 <h3 className="font-display text-lg font-bold text-ink">{recovered.direct?`Internet networks around ${area.name}`:`Explore the network in ZIP ${recovered.record.zip}`}</h3>
 <p className="mt-2 text-sm leading-relaxed text-slate">{recovered.direct?`The mapped location for ${area.name} falls in ZIP ${recovered.record.zip}. Compare this ZIP’s download and upload speeds and network reach.`:`Explore connection options using the network report for ZIP ${recovered.record.zip}, then check your exact address.`}</p>
 <div className="mt-3 flex flex-wrap gap-3"><a href="#named-area-address-check" className="fin-btn-primary">Check my address</a>{recovered.cityTarget&&<Link to={recovered.cityTarget} className="fin-btn-secondary">Explore local city plans →</Link>}<Link to={`/zip/${recovered.record.zip}?lookup=1`} className="fin-btn-secondary">Compare ZIP {recovered.record.zip} plans →</Link></div>
 </div>}
 {hasRecoveredCard&&<div className="mb-4"><DecisionCard record={recovered.record} contextLabel={recovered.direct?'ZIP containing the mapped locality':'Related ZIP network research'} actionHref="#named-area-address-check"/></div>}
 <div className="space-y-4">{records.slice(0,2).map(card)}{records.length>2&&<details className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-semibold text-electric-deep">Compare {records.length-2} more ZIP areas</summary><div className="mt-4 space-y-4">{records.slice(2).map(card)}</div></details>}</div>
 </Section>;
}

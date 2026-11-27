import { decisionHighlights } from '@/content/localResearchPresentation.mjs';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { scopeLocalDecisionExample } from '@/content/localResearchTerritory.mjs';
import { decisionPercent } from '@/content/localDecisionEvidence.mjs';
import { FCC_FIXED_DOWNLOAD } from '@/content/cityEvidenceCitations.mjs';
const n=x=>x.toLocaleString('en-US');
const tech=x=>x==='fiber'?'fiber':'cable';
const pct=(x,y)=>`${decisionPercent(x,y).toFixed(1)}%`;
function MetricBar({label,part,total}) {
 return <div><div className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="font-semibold text-ink">{label}</span><span className="font-mono text-ink">{n(part)} / {n(total)} · {pct(part,total)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-mist" aria-hidden="true"><div className="h-full rounded-full bg-[#087c67]" style={{width:`${part/total*100}%`}}/></div></div>;
}
function EvidenceExample({e,local}) {
 const p=e.pair,s=e.speed;
 const highlights=decisionHighlights(e);
 return <article className="rounded-xl border border-line bg-white p-5 sm:p-6" data-testid={`local-decision-example-${e.zip}`}>
   <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-xl font-extrabold text-ink">ZIP {e.zip} · Internet comparison</h3>{local&&<Link to={`/zip/${e.zip}`} className="fin-link text-sm font-bold">Full ZIP research →</Link>}</div>
   <div className="mb-5 grid gap-3 sm:grid-cols-2" data-testid="local-decision-highlights">{highlights.map(h=><div key={h.kind} className="rounded-lg bg-ink p-4 text-white"><p className="text-xs font-semibold text-mint">{h.label}</p><p className="mt-1 font-display text-3xl font-extrabold text-white">{h.value}</p><p className="mt-2 text-sm text-white/90">{h.detail}</p><p className="mt-2 text-sm font-semibold text-white">{h.action}</p></div>)}</div>
   <div className="grid gap-6 lg:grid-cols-2">
   {p&&<div className="space-y-4" data-testid="decision-wired-pair"><div><p className="text-xs font-bold uppercase tracking-wide text-electric-deep">Wired network alternatives</p><h4 className="mt-1 font-display text-lg font-bold text-ink">Compare two wired networks</h4></div>
     <MetricBar label={`${p.a.reporter} · ${tech(p.a.technology)}`} part={p.a.locations} total={p.a.universe}/><MetricBar label={`${p.b.reporter} · ${tech(p.b.technology)}`} part={p.b.locations} total={p.b.universe}/>
     <div className="rounded-lg bg-mist p-4"><p className="text-xs font-bold text-slate">Estimated potential overlap</p><p className="mt-1 font-display text-2xl font-extrabold text-ink">{n(p.minBoth)}–{n(p.maxBoth)} <span className="text-sm font-semibold">locations</span></p><p className="mt-2 text-sm text-slate">{p.minBoth>0?'If both reports count locations from the same underlying ZIP-area universe, their counts require some overlap.':'These counts alone do not establish any overlap.'} The exact shared locations are unknown. Check both networks at your address.</p></div>
     <details className="text-xs leading-relaxed text-slate"><summary className="cursor-pointer font-semibold text-electric-deep">How the network comparison works</summary><p className="mt-2">FCC report date: {p.a.period}. Each bar is one reporting identity and connection type. The range is calculated from the two counts and the common reported universe size; it is not observed overlap, a count of households or available retail plans.</p></details>
   </div>}
   {s&&<div className="space-y-4" data-testid="decision-gigabit-tier"><div><p className="text-xs font-bold uppercase tracking-wide text-electric-deep">Speed versus reach</p><h4 className="mt-1 font-display text-lg font-bold text-ink">How much of the network reports gigabit?</h4></div>
     <p className="text-sm text-slate"><strong className="text-ink">{s.reporter} · {tech(s.technology)}</strong> reports a maximum download speed of {n(s.maxDown)} Mbps in this source row.</p>
     <MetricBar label="At least 1,000 Mbps download" part={s.gigLocations} total={s.locations}/>{s.multiGigLocations!==null&&<MetricBar label="At least 2,000 Mbps download" part={s.multiGigLocations} total={s.locations}/>}
     <div className="rounded-lg bg-mist p-4"><p className="font-bold text-ink">{s.gigLocations<s.locations?`${n(s.locations-s.gigLocations)} locations in this row are not counted in the reported gigabit tier`:'Every location counted in this row is reported at the gigabit tier or higher'}</p><p className="mt-2 text-sm text-slate">Ask for the actual speed tier, upload speed and all-in monthly price at your address. The headline maximum is not an installation guarantee or a speed test.</p></div>
     <details className="text-xs leading-relaxed text-slate"><summary className="cursor-pointer font-semibold text-electric-deep">Speed data and source</summary><p className="mt-2">{s.period}. Denominator: locations in this single operator/technology speed record, not all locations in the ZIP. Do not combine with the footprint counts or other providers.</p></details>
   </div>}
   </div>
 </article>;
}
export function LocalDecisionEvidence({name,context,zipEvidence,scope='',scopedZip='',onRequest}){
 // Historical ZIP associations only: ZIP data is not measured neighborhood coverage.
 const local=!zipEvidence; const rows=(zipEvidence?[zipEvidence]:(context?.examples||[]).filter(e=>!scopedZip||e.zip===scopedZip)).map(scopeLocalDecisionExample).filter(Boolean);
 if(!rows.length)return scopedZip&&local?<div className="fin-container py-4" data-testid="local-decision-focused-zip-link"><div className="rounded-lg border border-line bg-white p-4 text-sm text-slate">No displayable decision example is available for the selected ZIP. <Link className="fin-link font-bold" to={`/zip/${scopedZip}`}>Explore the full ZIP {scopedZip} research →</Link></div></div>:null;
 return <Section id="local-decision-evidence" eyebrow="Internet comparison" title={`Compare internet speeds and networks in ${name}`} lede={local?'Compare network reach and speed tiers in nearby ZIP areas.':'Two useful checks beyond advertised maximum speeds and provider names.'} tone="mist">
   {local&&<p className="mb-4 text-sm text-slate">{scope==='HISTORICAL_ZIP_CONTEXT_ONLY'?'Related ZIP research. ':''}{scopedZip?`Focused example for ZIP ${scopedZip}.`:`Showing ${rows.length} selected examples; ${context.evidenceZipCount} associated ZIP areas have usable source evidence.`}</p>}
   <div className="space-y-3" data-testid="local-decision-evidence"><EvidenceExample e={rows[0]} local={local}/>{rows.length>1&&<details className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-bold text-electric-deep">Compare {rows.length-1} more local ZIP {rows.length===2?'example':'examples'}</summary><div className="mt-4 space-y-4">{rows.slice(1).map(e=><EvidenceExample key={e.zip} e={e} local={local}/>)}</div></details>}</div>
   <p className="mt-4 text-xs leading-relaxed text-slate">Source: <a className="fin-link font-semibold" href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noopener noreferrer">FCC Broadband Data Collection</a>. Check plans at your address.</p>
   {onRequest&&<button type="button" onClick={onRequest} className="fin-btn-primary mt-4">Check internet at my address</button>}
 </Section>;
}

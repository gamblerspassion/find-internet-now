import {Link} from 'react-router-dom';
import {cityDecisionInsight,visibleCityDecisionRecords} from '@/content/cityDecisionResearch.mjs';
import {FCC_FIXED_DOWNLOAD} from '@/content/cityEvidenceCitations.mjs';
const tech={fiber:'Fiber',cable:'Cable',dsl:'DSL',fixed_wireless:'Fixed wireless',satellite:'Satellite'};
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const speed=n=>n>=1000?`${fmt(n/1000)} Gig`:`${fmt(n)} Mbps`;
export function DecisionCard({record,contextLabel,actionHref,additionalAction}){
 const insight=cityDecisionInsight(record);if(!insight)return null;
 const nets=record.networkExamples,speeds=record.speedExamples;
 return <article className="rounded-xl border border-line bg-white p-5 sm:p-6" data-testid={`city-decision-zip-${record.zip}`}>
  <p className="text-xs font-bold uppercase tracking-wide text-electric-deep">{contextLabel||(record.basis==='NEARBY_ZIP'?'Nearby network comparison':record.basis==='CENSUS_PLACE_INTERSECTION'?'ZIP area intersecting this community':'Local network comparison')} · {record.zip}</p>
  <h3 className="mt-2 font-display text-xl font-extrabold text-ink">{insight.headline}</h3><p className="mt-2 text-sm leading-relaxed text-slate">{insight.detail}</p>
  {nets.length>0&&<div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{nets.map(n=><div key={n.technology} className="rounded-lg border border-line bg-mist p-3"><p className="text-xs font-bold text-electric-deep">{tech[n.technology]}</p><p className="mt-1 font-semibold text-ink">{n.reporter}</p><p className="mt-2 font-display text-xl font-extrabold text-ink">{fmt(n.pct)}%</p><p className="text-xs text-slate">{fmt(n.locations)} / {fmt(n.universe)} reported ZIP locations</p></div>)}</div>}
  {speeds.length>0&&<div className="mt-4 overflow-x-auto"><table className="fin-table min-w-[440px] text-sm"><caption className="sr-only">Reported speeds for ZIP {record.zip}</caption><thead><tr><th>Network</th><th>Connection</th><th>Download</th><th>Upload</th></tr></thead><tbody>{speeds.map(n=><tr key={n.technology}><td>{n.reporter}</td><td>{tech[n.technology]}</td><td className="font-semibold">{speed(n.downMbps)}</td><td>{speed(n.upMbps)}</td></tr>)}</tbody></table></div>}
  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate"><a href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noreferrer" className="fin-link font-semibold">FCC network reports</a>{record.basis==='NEARBY_ZIP'&&<Link to={`/zip/${record.zip}`} className="fin-link font-semibold">Explore ZIP {record.zip} →</Link>}<span>Reported ZIP networks · Check plans by address</span></div>{actionHref&&<a className="fin-btn-primary mt-4 inline-flex" href={actionHref}>Check plans at my address</a>}{additionalAction&&<div>{additionalAction}</div>}
 </article>;
}
export function CityDecisionResearch({research}){
 const rows=visibleCityDecisionRecords(research);if(!rows.length)return null;
 return <div className="mb-5 space-y-4" data-testid="city-locked-content-decision">{rows.slice(0,3).map(r=><DecisionCard key={r.zip} record={r}/>)}{rows.length>3&&<details className="rounded-xl border border-line bg-white p-4"><summary className="cursor-pointer font-semibold text-electric-deep">Compare {rows.length-3} additional ZIP areas</summary><div className="mt-4 space-y-4">{rows.slice(3).map(r=><DecisionCard key={r.zip} record={r}/>)}</div></details>}</div>;
}

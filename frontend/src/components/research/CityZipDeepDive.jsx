import { zipResearchTradeoff, speedResearchPeriodLabel } from '@/content/zipResearchTradeoffs.mjs';
import { Section } from '@/components/layout/Primitives';
import { siteConfig } from '@/config/site';
import { publishedCityEvidenceUrl, cityEvidenceCitations, readablePeriod } from '@/content/cityEvidenceCitations.mjs';

const TECH={fiber:'Fiber',cable:'Cable',fixed_wireless:'Fixed wireless',satellite:'Satellite',dsl:'DSL'};
function ZipEvidence({record,onSelectZip,canSelectZip,actionLabel}) {
  const tradeoff=zipResearchTradeoff(record);
  return <article id={`zip-research-${record.zip}`} className="rounded-xl border border-line bg-white p-5" data-testid={`city-deep-zip-${record.zip}`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="font-display text-lg font-bold text-ink">ZIP {record.zip} — network research</h3>
      {(!canSelectZip||canSelectZip(record.zip))&&onSelectZip&&<button type="button" className="font-semibold text-electric-deep hover:underline" onClick={()=>onSelectZip(record.zip)}>{actionLabel||"View ZIP on map"}</button>}
    </div>
    {record.networkExamples?.length>0 && <div className="mt-4 grid gap-2 sm:grid-cols-2">
      {record.networkExamples.map(n=><div className="rounded-lg bg-mist p-3" key={`${record.zip}:${n.technology}`}>
        <strong className="text-sm text-ink">{TECH[n.technology]||n.technology} · {n.operator}</strong>
        <p className="mt-1 text-sm text-slate">Reported network footprint: {n.reportedPct}% of this ZIP-area source ({n.reportedLocations.toLocaleString()} of {n.sourceLocationUniverse.toLocaleString()} recorded locations).</p>
      </div>)}
    </div>}
    {tradeoff && <div className="mt-4 rounded-xl border border-line bg-ice p-4" data-testid="zip-upload-tradeoff">
      <p className="text-xs font-bold uppercase tracking-wide text-electric-deep">Compare download and upload</p>
      <h4 className="mt-1 font-display font-bold text-ink">{tradeoff.high.operator} {TECH[tradeoff.high.technology]} vs. {tradeoff.low.operator} {TECH[tradeoff.low.technology]}</h4>
      <div className="mt-3 grid grid-cols-2 gap-2">{[tradeoff.high,tradeoff.low].map(n=><div key={n.technology} className="rounded-lg bg-white p-3"><p className="text-xs font-semibold text-slate">{TECH[n.technology]}</p><p className="mt-1 font-display text-lg font-bold text-ink">{n.down.toLocaleString('en-US')} <span className="text-xs">Mbps down</span></p><p className="font-display text-lg font-bold text-ink">{n.up.toLocaleString('en-US')} <span className="text-xs">Mbps up</span></p></div>)}</div>
      <p className="mt-3 text-sm text-slate">{tradeoff.downloadTradeoff?'The faster reported download option has a lower reported upload speed. ':''}For video meetings, cloud backups or sending large files, compare upload as well as download when choosing your plan.</p><p className="mt-2 text-xs text-slate">Reported network speeds · {speedResearchPeriodLabel(tradeoff.high.period)}</p>
    </div>}
    {!!record.speeds?.length && <details className="mt-4 rounded-lg border border-line p-3"><summary className="cursor-pointer font-semibold text-electric-deep">Compare reported network speeds</summary><div className="mt-3 overflow-x-auto"><table className="fin-table min-w-[460px] text-sm"><thead><tr><th>Network</th><th>Technology</th><th>Download</th><th>Upload</th></tr></thead><tbody>{record.speeds.map((r,i)=><tr key={i}><td>{r.operator}</td><td>{TECH[r.technology]||r.technology}</td><td>{r.down.toLocaleString()} Mbps</td><td>{r.up?r.up.toLocaleString()+' Mbps':'—'}</td></tr>)}</tbody></table></div></details>}
    {(record.findings||[]).map((f,i)=><div key={`${record.zip}:${i}`} className="mt-4 border-t border-line pt-4">
      <h4 className="text-base font-semibold text-ink">{f.headline}</h4>
      <p className="mt-2 text-sm leading-relaxed text-slate">{f.detail}</p>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate">
        {f.sourcePeriod && <span>Source period: {readablePeriod(f.sourcePeriod)}</span>}
        {cityEvidenceCitations(f.refs,2).map(ref=><a href={publishedCityEvidenceUrl(ref,siteConfig.marketDataBaseUrl)} key={ref.ref} target="_blank" rel="noopener noreferrer" className="font-semibold text-electric-deep underline">{ref.label}</a>)}
      </div>
    </div>)}

  </article>;
}
export function CityZipDeepDive({content,onSelectZip,canSelectZip,actionLabel,sectionId="city-all-zip-deepdives"}) {
  if (!content?.zips?.length) return null;
  const rich=content.zips.filter(z=>z.findings?.length || z.networkExamples?.length || z.speeds?.length);
  const initial=rich.slice(0,6),more=rich.slice(6);
  if(!rich.length)return null;
  return <Section id={sectionId} eyebrow="Complete local comparison"
    title={content.zips.length===1 ? `Internet network research for ZIP ${content.zips[0].zip} in ${content.city}` : `ZIP-by-ZIP internet research across ${content.city}`}
    lede={`Compare reported networks and speeds across ${rich.length} ZIP ${rich.length===1?'area':'areas'} associated with ${content.city}. Select your ZIP to explore internet options.`}>
    <div className="grid gap-4 lg:grid-cols-2" data-testid="city-all-zip-deep-dives">{initial.map(z=><ZipEvidence key={z.zip} record={z} onSelectZip={onSelectZip} canSelectZip={canSelectZip} actionLabel={actionLabel}/>)}</div>
    {more.length>0 && <details className="mt-5 rounded-xl border border-line bg-white p-4" data-testid="city-more-zip-deepdives">
      <summary className="cursor-pointer font-bold text-electric-deep">Explore {more.length} additional ZIP-by-ZIP research reports</summary>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">{more.map(z=><ZipEvidence key={z.zip} record={z} onSelectZip={onSelectZip} canSelectZip={canSelectZip} actionLabel={actionLabel}/>)}</div>
    </details>}

  </Section>;
}

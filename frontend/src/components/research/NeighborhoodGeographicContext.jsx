import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { mappedAreaShoppingRows,MAPPED_AREA_TECHS } from '@/content/mappedAreaShoppingResearch.mjs';
import { FCC_FIXED_DOWNLOAD,readablePeriod } from '@/content/cityEvidenceCitations.mjs';
const labels={fiber:'Fiber',cable:'Cable',fixed_wireless:'Fixed wireless'};
const displayPct=n=>n<0.1&&n>0?'<0.1%':`${n.toFixed(1)}%`;
/** Real polygon intersections, not subscriber weights or provider coverage. */
export function NeighborhoodGeographicContext({area,scopedZip='',shoppingZips=[],onFocusZip}) {
  const context=area.phase3Research?.geographicContext;
  const rows=mappedAreaShoppingRows(area.phase3Research,scopedZip);
  if(!rows.length)return null;
  const top=[...rows].sort((a,b)=>b.sharePct-a.sharePct)[0];
  const authority=String(context.sourceAuthority||'').includes('ASSOCIATION')||String(context.sourceAuthority||'').includes('HOA')?'Mapped association footprint':'Mapped local area';
  const hasNetwork=rows.some(r=>Object.keys(r.technologies).length);
  const shop=z=>shoppingZips.includes(z)&&typeof onFocusZip==='function'?<a href="#named-area-plans" className="fin-btn-secondary inline-flex" onClick={()=>onFocusZip(z)}>Compare plans</a>:<a href="#named-area-address-check" className="fin-btn-secondary inline-flex">Check my address</a>;
  return <Section eyebrow="Explore your area" title={`Find internet by ZIP in ${area.name}`} lede="Find your ZIP, compare local connection types and explore plans for your address.">
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" data-testid="neighborhood-geographic-context">
      <div className="rounded-xl border border-line bg-ink p-6 text-white"><p className="text-xs font-bold uppercase tracking-wide text-white/70">{authority}</p><p className="mt-3 font-display text-4xl font-extrabold">{rows.length} <span className="text-xl">ZIP {rows.length===1?'area':'areas'}</span></p><p className="mt-4 text-sm text-white/90">ZIP {top.zip} contains {displayPct(top.sharePct)} of the mapped area.</p><p className="mt-2 text-xs text-white/80">Mapped size: {context.areaSqKm<0.01?'<0.01':context.areaSqKm.toFixed(2)} km².</p><a className="mt-4 inline-block text-sm font-semibold text-white underline" href={context.sourceUrl} target="_blank" rel="noopener noreferrer">Boundary source →</a><a href="#named-area-address-check" className="mt-5 block rounded-lg bg-white p-3 text-center text-sm font-bold text-ink">Find plans at my address</a></div>
      <div className="rounded-xl border border-line bg-white p-4 sm:p-6"><h3 className="font-display text-xl font-bold text-ink">Compare your local ZIP areas</h3><p className="mt-1 text-xs text-slate">Geographic share and reported network footprints are separate measurements.</p>
        <ul className="mt-4 divide-y divide-line">{rows.map(z=><li key={z.zip} className={`py-4 ${z.selected?'rounded-lg bg-ice px-3':''}`}><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-display text-lg font-bold text-ink">ZIP {z.zip}{z.selected&&<span className="ml-2 text-xs font-semibold text-electric-deep">Selected</span>}</p><p className="text-xs text-slate">{displayPct(z.sharePct)} of mapped area</p></div>{shop(z.zip)}</div><div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-mist overflow-hidden"><div className="h-full rounded-full bg-[#087c67]" style={{width:`${Math.min(100,z.sharePct)}%`}}/></div>
          {!!Object.keys(z.technologies).length&&<div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3" data-testid={`mapped-area-network-${z.zip}`}>{MAPPED_AREA_TECHS.filter(t=>z.technologies[t]).map(t=><div key={t} className="min-w-0 rounded-md bg-mist p-2"><p className="text-xs font-bold text-slate">{labels[t]}</p><p className="mt-1 font-display font-bold text-ink">{displayPct(z.technologies[t].footprintPct)}</p><p className="break-words text-xs text-slate">{z.technologies[t].reporter}</p></div>)}</div>}
          <div className="mt-2 flex flex-wrap gap-3 text-xs"><Link className="font-semibold text-electric-deep underline" to={`/zip/${z.zip}`}>Full ZIP research →</Link>{z.period&&Object.keys(z.technologies).length>0&&<span className="text-slate">FCC · {readablePeriod(z.period)}</span>}</div></li>)}</ul>
        {hasNetwork&&<p className="mt-2 text-xs leading-relaxed text-slate">Network percentages show the leading reported operator in each full ZIP area. <a className="font-semibold text-electric-deep underline" href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noreferrer">FCC broadband data</a>.</p>}
        <details className="mt-3 border-t border-line pt-3 text-xs text-slate"><summary className="cursor-pointer font-semibold text-electric-deep">Map and network research details</summary><p className="mt-2 leading-relaxed">{context.zipBoundaryBasis}. Percentages of mapped area are not share of homes or serviceable addresses. Only matched source ZIP polygons are shown; intersections need not sum to 100%. Operator footprints overlap and must not be added.{context.missingZipPolygons?.length?` Unmatched ZIP polygons: ${context.missingZipPolygons.join(', ')}.`:''}</p></details>
      </div>
    </div>
  </Section>;
}

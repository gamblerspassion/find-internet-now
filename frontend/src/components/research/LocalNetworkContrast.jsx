import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { FCC_FIXED_DOWNLOAD } from '@/content/cityEvidenceCitations.mjs';
import { scopeLocalNetworkContrast } from '@/content/localResearchTerritory.mjs';
import { contrastPercent } from '@/content/localNetworkContrast.mjs';
const fmt=n=>n.toLocaleString('en-US');
function ZipBar({row,label}){
 return <div className="rounded-lg border border-line bg-white p-4"><div className="flex flex-wrap justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-wide text-slate">{label}</p><Link to={`/zip/${row.zip}`} className="mt-1 inline-block font-display text-xl font-extrabold text-electric-deep underline">ZIP {row.zip} →</Link></div><p className="font-mono text-2xl font-extrabold text-ink">{contrastPercent(row.locations,row.universe)}%</p></div><div className="mt-4 h-2.5 overflow-hidden rounded-full bg-mist" aria-hidden="true"><div className="h-full rounded-full bg-[#087c67]" style={{width:`${100*row.locations/row.universe}%`}}/></div><p className="mt-3 text-xs text-slate">{fmt(row.locations)} of {fmt(row.universe)} source locations</p></div>;
}
export function LocalNetworkContrast({name,contrast,scope='',scopedZip=''}){
 const c=scopeLocalNetworkContrast(contrast);
 if(!c)return null;
 if(scopedZip&&![c.low.zip,c.high.zip].includes(scopedZip))return null;
 return <Section id="local-network-contrast" eyebrow="Compare by location" title={`Internet coverage across ${name}`} lede={`${c.reporter} reports different ${c.technology} footprints in two associated ZIP areas. ${scope==='HISTORICAL_ZIP_CONTEXT_ONLY'?'These are historical ZIP associations, not confirmed neighborhood geography.':'Both figures describe entire associated Census ZIP areas.'}`}>
 <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" data-testid="local-network-contrast"><div className="rounded-xl bg-ink p-5 text-white sm:p-6"><p className="text-xs font-bold uppercase tracking-wide text-mint">Reported footprint difference</p><p className="mt-2 font-display text-4xl font-extrabold">{c.gapPct.toFixed(1)}</p><p className="text-sm font-semibold text-white/80">percentage points</p><p className="mt-4 text-sm leading-relaxed text-white/85">The same network can have a very different reported footprint across nearby ZIP areas. Verify the specific address before comparing plans.</p></div><div className="grid gap-3 sm:grid-cols-2"><ZipBar row={c.low} label="Lower reported footprint"/><ZipBar row={c.high} label="Higher reported footprint"/></div></div>
 <details id="local-network-contrast-source" className="mt-4 text-xs leading-relaxed text-slate"><summary className="cursor-pointer font-semibold text-electric-deep">Source and methodology</summary><p className="mt-2">Source: <a href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noopener noreferrer" className="fin-link font-semibold">FCC Broadband Data Collection</a>, {c.period}. This compares counts for the same reporting identity (FRN {c.frn}), technology and reporting date across {c.comparedZipCount} associated ZIP areas with comparable records. The percentages use each ZIP's own source-location denominator. Missing reports are not counted as zero. This is not measured neighborhood coverage, observed speeds or address-level serviceability.</p></details>
 </Section>;
}

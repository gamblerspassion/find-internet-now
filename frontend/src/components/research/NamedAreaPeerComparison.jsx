import {Link} from 'react-router-dom';
import {visibleAreaPeer} from '@/content/namedAreaNetworkDecision.mjs';
import {contrastPercent} from '@/content/localNetworkContrast.mjs';
import {FCC_FIXED_DOWNLOAD,readablePeriod} from '@/content/cityEvidenceCitations.mjs';

/** A measured ZIP-to-ZIP comparison tied to real named areas, not a claim of
 * neighborhood-level serviceability. Keep both shopping actions on the page. */
export function NamedAreaPeerComparison({area,scopedZip='',shoppingZips=[],onFocusZip}){
 const r=visibleAreaPeer(area.phase3Research?.phase5PeerComparison,scopedZip);if(!r)return null;
 const {anchor,peer,contrast:c}=r;const local=c.low.zip===anchor.zip?c.low:c.high,other=c.low.zip===peer.zip?c.low:c.high;
 const tech=c.technology==='fiber'?'fiber':'cable';
 const points=[{...local,name:area.name,basis:anchor},{...other,name:peer.name,basis:peer}];
 return <section className="fin-container pb-10" aria-labelledby="named-area-peer-heading" data-testid="named-area-peer-comparison">
  <div className="rounded-2xl border border-line bg-white p-5 sm:p-7">
   <p className="text-xs font-bold uppercase tracking-wider text-electric-deep">Compare local areas</p>
   <h2 id="named-area-peer-heading" className="mt-2 font-display text-2xl font-extrabold text-ink">{area.name} vs. {peer.name}: {c.reporter} {tech}</h2>
   <p className="mt-2 text-sm leading-relaxed text-slate">The {tech} network's reported footprint differs by {c.gapPct.toLocaleString('en-US')} percentage points between the two ZIP areas. Compare each area's network, then check the plans for your address.</p>
   <div className="mt-5 grid gap-3 sm:grid-cols-2">{points.map(p=><div key={p.zip} className="rounded-xl bg-mist p-4">
    <p className="font-display font-bold text-ink">{p.name}</p><p className="mt-1 text-xs text-slate">ZIP {p.zip} · {p.basis.basis==='LARGEST_MAPPED_INTERSECTION'?`${p.basis.sharePct.toLocaleString('en-US',{maximumFractionDigits:2})}% of mapped area intersects this ZIP`:'Contains the mapped community location'}</p>
    <p className="mt-3 font-display text-3xl font-extrabold text-ink">{contrastPercent(p.locations,p.universe)}%</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true"><div className="h-full rounded-full bg-[#087c67]" style={{width:`${contrastPercent(p.locations,p.universe)}%`}}/></div>
    <p className="mt-2 text-xs text-slate">{p.locations.toLocaleString('en-US')} of {p.universe.toLocaleString('en-US')} reported ZIP locations</p>
   </div>)}</div>
   <div className="mt-5 flex flex-wrap gap-3">{shoppingZips.includes(anchor.zip)&&typeof onFocusZip==='function'?<a className="fin-btn-primary" href="#named-area-plans" onClick={()=>onFocusZip(anchor.zip)}>Compare plans in {area.name}</a>:<a className="fin-btn-primary" href="#named-area-address-check">Check my address</a>}<Link className="fin-btn-secondary" to={peer.route}>Explore {peer.name} →</Link></div>
   <p className="mt-4 text-xs text-slate">Same operator and reporting period · {readablePeriod(c.period)} · ZIP-level network reports · <a className="font-semibold text-electric-deep underline" href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noreferrer">FCC source</a></p>
  </div>
 </section>;
}

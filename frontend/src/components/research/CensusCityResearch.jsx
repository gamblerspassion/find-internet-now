import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import {CityDecisionResearch} from '@/components/research/CityDecisionResearch';
import {visibleCityDecisionRecords} from '@/content/cityDecisionResearch.mjs';
import {SupplementalSpeedResearch} from '@/components/research/SupplementalSpeedResearch';
import {scopeLocalProfiles,scopeLocalComparisons} from '@/content/localResearchVisibility.mjs';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { FCC_FIXED_DOWNLOAD, CENSUS_ZCTA_PLACE, readablePeriod } from '@/content/cityEvidenceCitations.mjs';
const tech=t=>({fiber:'Fiber',cable:'Cable',dsl:'DSL',fixed_wireless:'Fixed wireless',satellite:'Satellite'}[t]||t);
const pct=v=>v==null?"Not recorded":v<0.01&&v>0?'<0.01%':`${Number(v).toLocaleString('en-US',{maximumFractionDigits:2})}%`;
const speed=v=>`${Number(v).toLocaleString('en-US')} Mbps`;

/** Independent municipal context. Network metrics describe entire 2020 ZCTAs,
 * never the 2025 place polygon, household reach or confirmed commercial turf. */
export function CensusCityResearch({guide,onRequest}) {
  const profiles=scopeLocalProfiles(guide.profiles), direct=profiles.filter(p=>p.direct);
  const primary=direct[0];
  const network=primary?.networks.find(n=>['fiber','cable'].includes(n.technology))||primary?.networks[0];
  const types=[...new Set(direct.flatMap(p=>p.networks.map(n=>n.technology)))];
  return <Section id="census-city-research" eyebrow="Independent local research" title={`Internet network research around ${guide.name}`} tone="mist" data-testid="phase2-census-city-research">
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl border border-line bg-white p-5"><p className="text-xs font-bold text-slate">Community</p><p className="mt-2 font-display text-xl font-extrabold text-ink">{guide.officialType}</p><p className="mt-2 text-xs text-slate">Census geographic research</p></div>
      <div className="rounded-xl border border-line bg-white p-5"><p className="text-xs font-bold text-slate">ZIP areas explored</p><p className="mt-2 font-display text-3xl font-extrabold text-ink">{guide.independentPlaceReclassification ? profiles.length : guide.historicalZctaIntersections.length}</p><p className="mt-2 text-xs text-slate">{direct.length} with network reports</p></div>
      <div className="rounded-xl border border-line bg-white p-5"><p className="text-xs font-bold text-slate">Reported connection types</p><p className="mt-2 font-display text-lg font-extrabold text-ink">{types.map(tech).join(' · ')||'Address check needed'}</p><p className="mt-2 text-xs text-slate">ZIP-area observations, not confirmed home service</p></div>
    </div>
    {guide.identityContext?.relatedRoute && canonicalNavigation.has(guide.identityContext.relatedRoute) && <p className="mt-4 text-sm text-slate">{guide.identityContext.kind==='HISTORICAL_MUNICIPALITY'?'Former municipality. Explore the current city: ':guide.identityContext.kind==='RENAMED_CDP_NEW_ROUTE_CANDIDATE'?'Now known as: ':'Related community: '}<Link className="fin-link font-semibold" to={guide.identityContext.relatedRoute}>{guide.identityContext.relatedName} →</Link></p>}
    <NetworkContrasts comparisons={scopeLocalComparisons(guide.comparisons)} />
    {network && <div className="mt-5 rounded-xl border-l-4 border-electric bg-white p-5" data-testid="phase2-census-local-observation"><h3 className="font-display text-xl font-bold text-ink">Start with ZIP {primary.zip}</h3><p className="mt-2 leading-relaxed text-slate">{guide.independentPlaceReclassification ? `ZIP ${primary.zip} overlaps the mapped community of ${guide.name}. ` : `In the 2020 Census geography, ZIP area ${primary.zip} intersected ${pct(primary.placeLandPct)} of the land of ${guide.name}. `}{network.reporter} reported {tech(network.technology).toLowerCase()} at {network.locations.toLocaleString('en-US')} of {network.universe.toLocaleString('en-US')} source locations in that entire ZIP area ({pct(network.pct)}). Check your address to compare plans.</p></div>}
    <div className="mt-6 space-y-4">
    {profiles.map(p=><article key={p.zip} className="rounded-xl border border-line bg-white p-5" data-testid={`phase2-census-zip-${p.zip}`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-xl font-bold text-ink">ZIP {p.zip}</h3><Link className="fin-link font-semibold" to={`/zip/${p.zip}`}>Explore ZIP research →</Link></div>
      <p className="mt-2 text-sm text-slate">{guide.independentPlaceReclassification && p.placeLandPct==null ? 'ZIP overlaps the mapped community.' : `2020 land intersection: ${pct(p.placeLandPct)} of the place and ${pct(p.zctaLandPct)} of the ZIP area. These are geographic land percentages, not internet coverage.`}</p>
      <ShoppingEvidence profile={p}/>
      {p.networks.length>0 ? <div className="mt-4 overflow-x-auto"><table className="fin-table min-w-[540px] text-sm"><caption className="sr-only">FCC reported networks for the whole ZIP area {p.zip}</caption><thead><tr><th>Reporting network</th><th>Connection</th><th>Reported ZIP footprint</th><th>Source date</th></tr></thead><tbody>{p.networks.slice(0,8).map((n,i)=><tr key={`${n.reporter}:${n.technology}:${i}`}><td>{n.reporter}</td><td>{tech(n.technology)}</td><td><strong>{pct(n.pct)}</strong><span className="block text-xs text-slate">{n.locations.toLocaleString('en-US')} / {n.universe.toLocaleString('en-US')} locations</span></td><td>{readablePeriod(n.period)}</td></tr>)}</tbody></table>{p.networks.length>8&&<details className="mt-3"><summary className="cursor-pointer font-semibold text-electric-deep">See {p.networks.length-8} more reports</summary><ul className="mt-2 divide-y divide-line">{p.networks.slice(8).map((n,i)=><li className="py-2 text-sm" key={i}>{n.reporter} · {tech(n.technology)} · {pct(n.pct)} · {readablePeriod(n.period)}</li>)}</ul></details>}</div>:<p className="mt-3 text-sm text-slate">No direct network report in this snapshot. Check the address for current options.</p>}
      {p.speeds.length>0 && <div className="mt-4 rounded-lg bg-mist p-3"><h4 className="font-semibold text-ink">Reported advertised speed ceilings</h4><ul className="mt-2 space-y-1 text-sm text-slate">{p.speeds.map((s,i)=><li key={i}>{s.reporter} · {tech(s.technology)} · {speed(s.downMbps)} download{s.upMbps!==null?` / ${speed(s.upMbps)} upload`:''}</li>)}</ul><p className="mt-2 text-xs text-slate">Source-reported speed ceilings, not speed tests or available plans at every address.</p></div>}
    </article>)}
    </div>
    <div className="mt-5 rounded-lg border border-line bg-white p-4 text-sm text-slate"><p>Sources: <a className="fin-link font-semibold" href={CENSUS_ZCTA_PLACE} target="_blank" rel="noreferrer">2020 Census ZIP-to-place relationships</a> · <a className="fin-link font-semibold" href="https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html" target="_blank" rel="noreferrer">2025 Census place boundaries</a> · <a className="fin-link font-semibold" href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noreferrer">FCC broadband network data</a>. Explore the sources behind these local comparisons.</p>{guide.sourceDraftUrl && canonicalNavigation.has(guide.sourceDraftUrl) && <p className="mt-2"><Link to={guide.sourceDraftUrl} className="fin-link">Original related community research →</Link></p>}<button type="button" className="fin-btn-primary mt-4" onClick={onRequest}>Check my address</button></div>
  </Section>;
}


function NetworkContrasts({comparisons=[]}) {
  if (!comparisons.length) return null;
  return <div className="mt-6 space-y-3" data-testid="phase2-network-contrasts">
    <h3 className="font-display text-xl font-bold text-ink">Where network footprints differ</h3>
    <p className="text-sm text-slate">Strongest individual reports for the same connection type and source period, not combined coverage or a household-level comparison.</p>
    {comparisons.map(c=><div key={`${c.technology}-${c.period}`} className="rounded-xl border border-line bg-white p-4">
      <p className="font-bold text-ink">{tech(c.technology)} · {c.gap} percentage-point difference</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">{[c.higher,c.lower].map(n=><div key={n.zip}>
        <Link className="fin-link font-semibold" to={`/zip/${n.zip}`}>ZIP {n.zip}</Link><p className="mt-1 text-sm text-slate">{n.reporter} · {pct(n.pct)} · {n.locations.toLocaleString('en-US')} / {n.universe.toLocaleString('en-US')} locations</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-mist" aria-hidden="true"><div className="h-full rounded-full bg-electric" style={{width:`${n.pct}%`}} /></div>
      </div>)}</div><p className="mt-3 text-xs text-slate">{readablePeriod(c.period)} · FCC ZIP-area reports</p>
    </div>)}
  </div>;
}

export function CitySupplementResearch({content,onRequest}) {
  const profiles=scopeLocalProfiles(content.profiles),direct=profiles.filter(p=>p.direct);
  const historical=content.scope.startsWith('HISTORICAL_CENSUS');
  const hasDecision=visibleCityDecisionRecords(content.phase2DecisionResearch).length>0;
  const types=[...new Set(direct.flatMap(p=>p.networks.map(n=>n.technology)))];
  return <Section id="city-additional-evidence" eyebrow="ZIP-level network evidence" title={`Local internet evidence for ${content.name}`} tone="mist" data-testid="phase2-city-supplement">
    {historical && <p className="mb-4 text-sm text-slate">The ZIP areas below intersect the matching historical 2020 Census place. They may extend beyond its boundaries.</p>}
    <CityDecisionResearch research={content.phase2DecisionResearch}/>
    {!hasDecision&&<SupplementalSpeedResearch research={content.supplementalSpeedResearch} name={content.name}/>}
    {direct.length>0 ? <>
      <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-line bg-white p-5"><p className="text-xs font-bold text-slate">ZIP areas with direct network reports</p><p className="mt-2 font-display text-3xl font-extrabold text-ink">{direct.length}</p></div><div className="rounded-xl border border-line bg-white p-5"><p className="text-xs font-bold text-slate">Reported connection types</p><p className="mt-2 font-display text-lg font-extrabold text-ink">{types.map(tech).join(' · ')}</p></div></div>
      <NetworkContrasts comparisons={scopeLocalComparisons(content.comparisons)}/>
      <div className="mt-5 space-y-3">{profiles.map(p=><article className="rounded-xl border border-line bg-white p-4 sm:p-5" key={p.zip}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-lg font-bold text-ink">ZIP {p.zip}</h3><Link className="fin-link font-semibold" to={`/zip/${p.zip}`}>Full ZIP research →</Link></div>
        {historical&&p.placeLandPct!=null&&<p className="mt-2 text-xs text-slate">2020 geographic intersection: {pct(p.placeLandPct)} of historical place land, not internet coverage.</p>}
        <ShoppingEvidence profile={p}/>
        {p.networks.length ? <div className="mt-3 overflow-x-auto"><table className="fin-table min-w-[510px] text-sm"><caption className="sr-only">Source network observations in ZIP area {p.zip}</caption><thead><tr><th>Reporting network</th><th>Connection</th><th>Reported footprint</th><th>Source date</th></tr></thead><tbody>{p.networks.slice(0,6).map((n,i)=><tr key={i}><td>{n.reporter}</td><td>{tech(n.technology)}</td><td>{pct(n.pct)}<span className="block text-xs text-slate">{n.locations.toLocaleString('en-US')} / {n.universe.toLocaleString('en-US')}</span></td><td>{readablePeriod(n.period)}</td></tr>)}</tbody></table>{p.networks.length>6&&<details className="mt-3"><summary className="cursor-pointer font-semibold text-electric-deep">See {p.networks.length-6} more reports</summary><ul className="mt-2 divide-y divide-line">{p.networks.slice(6).map((n,i)=><li className="py-2 text-sm" key={i}>{n.reporter} · {tech(n.technology)} · {pct(n.pct)} · {readablePeriod(n.period)}</li>)}</ul></details>}</div>:<p className="mt-2 text-sm text-slate">No direct network report in this source ZIP snapshot.</p>}
        {p.speeds.length>0&&<div className="mt-3 rounded-lg bg-mist p-3"><h4 className="font-bold text-ink">Reported advertised speed ceilings</h4><ul className="mt-2 space-y-1 text-sm text-slate">{p.speeds.map((s,i)=><li key={i}>{s.reporter} · {tech(s.technology)} · {speed(s.downMbps)} down{s.upMbps!=null?` / ${speed(s.upMbps)} up`:''}<span className="block text-xs">{s.period}</span></li>)}</ul></div>}
      </article>)}</div>
    </>:!hasDecision&&<div className="rounded-xl border border-line bg-white p-5"><h3 className="font-display text-xl font-bold text-ink">Check service at your address</h3><p className="mt-2 text-slate">Compare plans, prices and connection types available at your exact address.</p></div>}
    <p className="mt-5 text-sm text-slate">Source: <a className="fin-link" href={FCC_FIXED_DOWNLOAD} target="_blank" rel="noreferrer">FCC broadband data</a> and <a className="fin-link" href={CENSUS_ZCTA_PLACE} target="_blank" rel="noreferrer">Census geographic relationships</a>. Reported ZIP footprints are not citywide coverage; speed ceilings are not measured speeds or guaranteed retail plans.</p>
    <button type="button" className="fin-btn-primary mt-4" onClick={onRequest}>Check my address</button>
  </Section>;
}

function ShoppingEvidence({profile}) {
  const d=profile.shoppingEvidence;
  if (!d?.primary) return null;
  const p=d.primary, a=d.alternative;
  return <div className="mt-3 rounded-lg border-l-4 border-electric bg-mist p-3 text-sm text-ink" data-testid="phase2-shopping-evidence">
    <p className="font-bold">What to compare at your address</p>
    <p className="mt-1">{p.reporter} reports {tech(p.technology).toLowerCase()} at {p.locations.toLocaleString('en-US')} of {p.universe.toLocaleString('en-US')} source locations in ZIP {profile.zip} ({pct(p.pct)}). {a ? `${a.reporter}'s ${tech(a.technology).toLowerCase()} report for the same period covers ${pct(a.pct)} of its source locations. Compare both connection types at your address.` : d.wiredReportCount>0 ? 'Ask which wired plans qualify at your address; the source does not establish a second connection type there.' : 'Check fixed wireless, wired and satellite options at your address before relying on this report.'}</p>
    <p className="mt-2 text-xs text-slate">{readablePeriod(d.period)} · Individual reported network footprints, not retail plan eligibility.</p>
  </div>;
}

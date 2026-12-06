import retainedZipReports from '@/seo/locked-local-zip-reports.json';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';
import { FaqList } from '@/components/research/Research';
import { siteConfig } from '@/config/site';
import { publishedCityEvidenceUrl, cityEvidenceCitations, FCC_FIXED_DOWNLOAD, FCC_MAP_HELP, CENSUS_ZCTA_PLACE, CENSUS_ZCTA_EXPLAINER, readablePeriod } from '@/content/cityEvidenceCitations.mjs';

/** City-first research. Every claim originates in a current residential ZIP
 * source record. ZIP measurements are never relabeled as citywide percentages.
 * One city ZIP / one commercial program is a first-class layout.
 */
const retainedZipSet=new Set(retainedZipReports);
const TECH = { fiber:'Fiber', cable:'Cable', fixed_wireless:'Fixed wireless', satellite:'Satellite', dsl:'DSL' };
const fmtSpeed = value => Number.isFinite(Number(value)) && Number(value) > 0
  ? `${Number(value).toLocaleString('en-US')} Mbps` : '—';
const pct = value => Number.isFinite(Number(value)) ? `${Number(value).toFixed(1)}%` : '—';
const techName = tech => TECH[tech] || String(tech || '').replaceAll('_',' ');

function FindingCard({ item, lead = false }) {
  if (!item?.headline || !item?.detail) return null;
  return <article className={`fin-city-finding rounded-xl border-2 bg-white p-5 sm:p-6 ${lead ? 'fin-city-finding-lead border-ink' : 'border-line'}`}
    data-testid={lead ? 'city-research-lead' : 'city-research-supporting'}>
    <p className="text-xs font-bold uppercase tracking-wider text-electric-deep">ZIP {item.zip} · Local network research</p>
    <h3 className={`mt-2 font-display font-bold text-ink ${lead ? 'text-xl sm:text-2xl' : 'text-lg'}`}>{item.headline}</h3>
    <p className="mt-3 text-[15px] leading-relaxed text-slate">{item.detail}</p>
    {item.period && <p className="mt-3 text-xs font-semibold text-slate">Network reporting period: {readablePeriod(item.period)}</p>}
    {cityEvidenceCitations(item.refs, 3).length > 0 && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs" data-testid="city-finding-source-links">
      {cityEvidenceCitations(item.refs, 3).map(source => <a key={source.ref} href={publishedCityEvidenceUrl(source,siteConfig.marketDataBaseUrl)} target="_blank" rel="noopener noreferrer" className="font-semibold text-electric-deep underline underline-offset-2" title={source.detail}>{source.kind === 'fcc' ? `FCC data · ZIP ${source.ref.split(':').pop()}` : source.kind === 'census' ? 'Census ZIP geography' : 'Original ZIP research'}</a>)}
    </div>}
  </article>;
}

function LocalAreaItem({ area, onSelectZip }) {
  const content = <>
    <span className="font-mono text-xs font-bold uppercase tracking-wider text-electric-deep">ZIP {area.zip}</span>
    <span className="mt-1 block text-sm font-semibold text-ink">{area.headline || 'View this ZIP on the city map'}</span>
    <span className="mt-2 block text-xs font-semibold text-electric-deep">{area.independent ? 'Open the detailed ZIP report →' : 'Focus this area on the city map →'}</span>
  </>;
  const classes='block h-full w-full rounded-lg border border-line bg-white p-4 text-left hover:border-electric focus-visible:outline-2 focus-visible:outline-electric';
  return <li>{area.independent
    ? <Link to={`/zip/${area.zip}`} className={classes} data-testid={`city-independent-local-${area.zip}`}>{content}</Link>
    : <button type="button" className={classes} onClick={()=>onSelectZip?.(area.zip)} data-testid={`city-inline-zip-${area.zip}`}>{content}</button>
  }</li>;
}

function CityZipNetworkComparison({content,onSelectZip}) {
  if (content.residential_zip_count < 2 || !content.zip_profiles?.length) return null;
  const contrasts=content.comparisons || [];
  const profiles=content.zip_profiles || [];
  const first=profiles.slice(0,12);
  const more=profiles.slice(12);
  const technologies=Object.entries(content.technology_zip_counts||{})
    .filter(([,n])=>Number(n)>0 && Number.isFinite(Number(n)))
    .sort((a,b)=>b[1]-a[1]);
  const table=(rows) => <div className="overflow-x-auto rounded-lg border border-line bg-white">
    <table className="fin-table min-w-[650px] text-sm">
      <caption className="sr-only">Individual ZIP network examples by connection technology</caption>
      <thead><tr><th scope="col">ZIP area</th><th scope="col">Fiber</th><th scope="col">Cable</th><th scope="col">Fixed wireless</th><th scope="col">Satellite</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.zip}>
        <th scope="row"><button type="button" className="font-mono font-semibold text-electric-deep underline-offset-2 hover:underline" onClick={()=>onSelectZip?.(row.zip)} aria-label={`Focus ZIP ${row.zip} on the city map`}>{row.zip}</button></th>
        {['fiber','cable','fixed_wireless','satellite'].map(t=>{
          const n=row.network_examples?.[t];
          return <td key={t}>{n ? <><strong className="block font-mono text-ink">{pct(n.reported_pct)}</strong><span className="block max-w-[200px] text-xs text-slate">{n.reporter}</span></> : <span className="text-dim">—</span>}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </div>;
  return <Section id="city-zip-comparison" eyebrow="Across the city"
    title={`How internet networks differ between ${content.city} ZIP areas`}
    lede={content.comparison_summary || `Compare the source-backed network observations across ${profiles.length} ZIP areas associated with ${content.city}.`}
    tone="mist">
    {technologies.length>0 && <p className="mb-5 max-w-4xl text-sm leading-relaxed text-slate" data-testid="city-network-technology-synthesis">
      Across the {content.residential_zip_count} residential ZIP areas in this city guide, FCC source records document
      {' '}{technologies.slice(0,4).map(([tech,n],i)=><span key={tech}>{i>0?', ':''}<strong className="font-semibold text-ink">{techName(tech).toLowerCase()}</strong> networks in {n} ZIP {n===1?'area':'areas'}</span>)}.
      Explore the ZIP-by-ZIP figures below.
    </p>}
    {contrasts.length>0 && <div className="grid gap-4 md:grid-cols-2" data-testid="city-measured-multi-zip-comparisons">
      {contrasts.map(c=><article key={`${c.technology}:${c.period}`} className="rounded-xl border-2 border-line bg-white p-5">
        <h3 className="font-display text-lg font-bold text-ink">{techName(c.technology)} network contrast</h3>
        <p className="mt-1 text-sm text-slate">{c.same_reporter ? `Same reported network: ${c.higher.reporter}` : `Leading reported networks differ by ZIP`}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[c.lower,c.higher].map(point=><div key={point.zip} className="rounded-lg bg-mist p-3">
            <p className="text-xs font-semibold text-slate">ZIP {point.zip}</p>
            <strong className="mt-1 block font-display text-2xl font-extrabold text-ink">{pct(point.reported_pct)}</strong>
            <p className="mt-1 text-xs text-slate">{point.reporter}</p>
            {Number.isFinite(point.reported_locations) && Number.isFinite(point.source_location_universe) && <p className="mt-2 text-xs text-slate">{point.reported_locations.toLocaleString('en-US')} of {point.source_location_universe.toLocaleString('en-US')} source locations</p>}
            <button type="button" className="mt-2 text-xs font-semibold text-electric-deep underline-offset-2 hover:underline" onClick={()=>onSelectZip?.(point.zip)}>View this area on the map</button>
          </div>)}
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate">A {c.difference_pp.toFixed(1)}-point difference in the reported {techName(c.technology).toLowerCase()} footprint means the choices worth comparing can change across {content.city}. Select either ZIP to explore the map and the providers above.</p>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold" data-testid="city-comparison-source-links">
          {cityEvidenceCitations(c.source_refs, 3).map(source => <a key={source.ref} href={publishedCityEvidenceUrl(source,siteConfig.marketDataBaseUrl)} target="_blank" rel="noopener noreferrer" title={source.detail} className="text-electric-deep underline underline-offset-2">FCC source · {source.ref.split(':').pop()}</a>)}
          <span className="text-slate">{readablePeriod(c.period)}</span>
        </div>
      </article>)}
    </div>}
    <div className="mt-6 space-y-3" data-testid="city-full-zip-network-matrix">
      <h3 className="font-display text-lg font-bold text-ink">Compare reported networks by ZIP</h3>
      <p className="text-sm text-slate">Each cell shows an FCC-reported network footprint for that ZIP area and the network operator. Select a ZIP to explore the local map. <a className="font-semibold text-electric-deep underline underline-offset-2" target="_blank" rel="noopener noreferrer" href={FCC_FIXED_DOWNLOAD}>Explore the FCC broadband data</a>.</p>
      {table(first)}
      {more.length>0 && <details className="rounded-lg border border-line bg-white p-4" data-testid="city-full-zip-network-more">
        <summary className="cursor-pointer font-semibold text-electric-deep">Compare {more.length} additional ZIP areas</summary>
        <div className="mt-3">{table(more)}</div>
      </details>}
    </div>
  </Section>;
}

export function CityResearchSections({ content, stateName, programs = [], onSelectZip }) {
  if (!content) return null;
  const city = content.city;
  const researched=content.research_status === 'SOURCE_BACKED';
  const local=(content.local_areas || []).map(area=>({...area,independent:retainedZipSet.has(area.zip)}));
  const visibleLocal=local.slice(0,8);
  const extraLocal=local.slice(8);
  const periods=content.source_periods || [];
  const selected=[content.lead,...(content.supporting || [])].filter(Boolean);
  const refs=[...new Set([...selected.flatMap(f=>f.refs||[]),...(content.comparisons||[]).flatMap(c=>c.source_refs||[])])].slice(0,24);
  const programNames=programs.map(p=>p.name);
  const count=content.residential_zip_count;
  const strongestNetworkExample=content.speed_examples?.[0] || null;
  const programStatement=programNames.length === 1
    ? `${programNames[0]} is the current featured shopping option for this city in our partner directory.`
    : programNames.length > 1
      ? `Featured shopping programs include ${programNames.slice(0,4).join(', ')}${programNames.length>4?', and additional programs':''}.`
      : 'Use the provider information above to explore the reported local network options.';
  const faqs=[
    {q:`Which ZIP codes does the ${city} guide include?`,
      a:count===1?`This guide covers residential ZIP ${local[0]?.zip || 'listed on the map'}. The ZIP network research is included on this city page.`:
        `This guide draws on ${count} residential ZIP areas associated with ${city}. Select a ZIP in the local-area section to focus the city map.`},
    {q:`Which internet programs can I explore in ${city}?`, a:programStatement},
  ];
  if (content.speed_examples?.length) faqs.push({q:`What internet speeds are reported around ${city}?`,
    a:`FCC records for ZIP ${content.speed_examples[0].zip} include a reported ${TECH[content.speed_examples[0].technology] || content.speed_examples[0].technology} download ceiling of ${fmtSpeed(content.speed_examples[0].down_mbps)}. The city speed table shows other reported ZIP-level examples.`});
  if (researched && content.lead?.detail) faqs.push({
    q:`What is distinctive about the internet networks near ${city}?`,
    a:`One documented finding for ZIP ${content.lead.zip}: ${content.lead.detail}`
  });
  if (count > 1 && (content.supporting || []).length > 0) {
    const zipEvidence=[...new Set([content.lead,...content.supporting].filter(Boolean).map(f=>f.zip))];
    faqs.push({q:`Do internet networks differ between ZIP areas of ${city}?`,
      a:zipEvidence.length>1
        ? `The research documents separate network observations for ZIP areas ${zipEvidence.slice(0,4).join(', ')}. Explore each ZIP above to compare the local evidence and map.`
        : `Current ZIP-area findings focus on ${zipEvidence[0]}. The local-area section lists the other ZIPs associated with this city.`});
  }
  if (count > 1 && content.comparisons?.length) {
    const c=content.comparisons[0];
    faqs.push({q:`Which parts of ${city} have different reported ${techName(c.technology).toLowerCase()} networks?`,
      a:`The source reports ${pct(c.lower.reported_pct)} in ZIP ${c.lower.zip} (${c.lower.reporter}) and ${pct(c.higher.reported_pct)} in ZIP ${c.higher.zip} (${c.higher.reporter}). Use the comparison table to explore more local network reports.`});
  }
  if (programNames.length===1) faqs.push({
    q:`How do I explore ${programNames[0]} internet options in ${city}?`,
    a:`Select the ${programNames[0]} offer above to explore plans and start your request.`
  });
  return <>
    {/* For larger cities lead with the city's own ZIP-to-ZIP comparisons;
        neighboring-area findings follow as supporting research. */}
    {count > 1 && <CityZipNetworkComparison content={content} onSelectZip={onSelectZip}/>}
    {researched && <Section id="city-research" eyebrow="City internet research"
      title={`What the network data reveals about ${city}`}
      lede={`Explore the network findings that distinguish internet options around ${city}.${count>1?` We found detailed reporting for ${content.research_zip_count} residential ZIP areas.`:''}`}
      tone="mist">
      <div className="space-y-4" data-testid="city-source-backed-research">
        <FindingCard item={content.lead} lead />
        {content.supporting?.length > 0 && <div className="grid gap-4 md:grid-cols-2">
          {content.supporting.slice(0,3).map(item=><FindingCard key={`${item.zip}:${item.id}`} item={item}/>)}</div>}
        {content.supporting?.length > 3 && <details className="rounded-xl border border-line bg-white p-4" data-testid="city-extra-source-findings">
          <summary className="cursor-pointer text-sm font-bold text-electric-deep">Explore {content.supporting.length-3} additional cited local findings</summary>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {content.supporting.slice(3).map(item=><FindingCard key={`${item.zip}:${item.id}`} item={item}/>)}</div>
        </details>}
      </div>
    </Section>}
    <Section id="city-local-areas" eyebrow="Explore locally"
      title={count===1 ? `Internet options in ZIP ${local[0]?.zip || ''}` : `Explore ZIP areas within ${city}`}
      lede={count===1
        ? `Explore reported internet networks and plan choices around ZIP ${local[0]?.zip || ''} in ${city}, ${stateName}.`
        : `Local connection types and reported network footprints can differ across ${city}. Select an area to explore its map context or open a retained local report.`}>
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate">
        <span><strong className="text-ink">{count.toLocaleString('en-US')}</strong> residential ZIP {count===1?'area':'areas'}</span>
        {content.research_zip_count > 0 && <span><strong className="text-ink">{content.research_zip_count.toLocaleString('en-US')}</strong> with detailed network findings</span>}
      </div>
      {local.length>0 && <>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-testid="city-research-zip-navigator">
          {visibleLocal.map(area=><LocalAreaItem key={area.zip} area={area} onSelectZip={onSelectZip}/>)}</ul>
        {extraLocal.length>0 && <details className="mt-4 rounded-lg border border-line p-4" data-testid="city-more-local-areas">
          <summary className="cursor-pointer text-sm font-semibold text-electric-deep">Explore {extraLocal.length} more researched ZIP areas</summary>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{extraLocal.map(area=><LocalAreaItem key={area.zip} area={area} onSelectZip={onSelectZip}/>)}</ul>
        </details>}
      </>}
    </Section>
    {!researched && content.network_zip_count > 0 && strongestNetworkExample &&
      <Section id="city-direct-network-observation" eyebrow="Local network reporting"
        title={`What internet network reports show in ${city}`} tone="mist"
        lede={`FCC network records include ${content.network_zip_count} residential ZIP ${content.network_zip_count===1?'area':'areas'} associated with ${city}. The observations below identify individual ZIPs and technologies.`}>
        <div className="rounded-xl border-2 border-line bg-white p-5" data-testid="city-network-only-source-note">
          <p className="text-xs font-bold uppercase tracking-wider text-electric-deep">ZIP {strongestNetworkExample.zip} · {TECH[strongestNetworkExample.technology] || strongestNetworkExample.technology}</p>
          <h3 className="mt-2 font-display text-xl font-bold text-ink">{strongestNetworkExample.reporter} reported in ZIP {strongestNetworkExample.zip}</h3>
          <p className="mt-3 text-sm leading-relaxed text-slate">The FCC ZIP-area records include a reported maximum download of {fmtSpeed(strongestNetworkExample.down_mbps)} for this {TECH[strongestNetworkExample.technology]?.toLowerCase() || strongestNetworkExample.technology} network. Compare the other reported connection types below and explore the internet offers above.</p>
          {strongestNetworkExample.period && <p className="mt-3 text-xs text-dim">Reporting period: {strongestNetworkExample.period}</p>}
        </div>
      </Section>}
    {(content.speed_examples?.length>0) && <Section id="city-speed-evidence" eyebrow="Speeds and connection types"
      title={`Internet speed research in ${city}`} tone="mist"
      lede="Compare the download and upload speed ceilings recorded for local fiber, cable, wireless, and satellite networks.">
      <div className="overflow-x-auto rounded-lg border-2 border-ink bg-white" data-testid="city-speed-evidence-table">
        <table className="fin-table min-w-[610px]"><caption className="sr-only">Local speed evidence by ZIP and technology</caption>
          <thead><tr><th scope="col">Connection</th><th scope="col">ZIP</th><th scope="col">Reported network</th><th scope="col">Maximum download</th><th scope="col">Maximum upload</th></tr></thead>
          <tbody>{content.speed_examples.map(s=><tr key={`${s.zip}:${s.technology}`}>
            <td>{TECH[s.technology]||s.technology}</td><td className="font-mono">{s.zip}</td>
            <td>{s.reporter}</td><td className="font-mono font-semibold">{fmtSpeed(s.down_mbps)}</td>
            <td className="font-mono">{fmtSpeed(s.up_mbps)}</td></tr>)}</tbody></table>
      </div>
      <p className="mt-3 text-sm"><a className="fin-link font-semibold" href={FCC_FIXED_DOWNLOAD} rel="noopener noreferrer" target="_blank">FCC fixed broadband source data</a> · Reporting period: {periods.map(readablePeriod).join(', ') || 'see individual entries'}</p>
    </Section>}
    <Section id="city-faq" eyebrow="Local questions" title={`Internet questions for ${city}`}>
      <div className="max-w-4xl"><FaqList faqs={faqs} testId="city-research-faq"/></div>
    </Section>
    {(researched || content.comparisons?.length>0 || content.speed_examples?.length>0) && <Section id="city-source-notes" eyebrow="The data behind this city guide" title={`Explore the internet research for ${city}`}
      lede={`Explore the FCC network filings and Census geographic data behind the local comparisons. ${periods.length ? `Network reporting: ${periods.map(readablePeriod).join(', ')}.` : ''}`} tone="mist">
      <div className="grid gap-4 sm:grid-cols-2" data-testid="city-visible-citable-research-sources">
        <a href={FCC_FIXED_DOWNLOAD} rel="noopener noreferrer" target="_blank" className="block rounded-xl border-2 border-line bg-white p-5 hover:border-electric focus-visible:outline-2 focus-visible:outline-electric">
          <h3 className="font-display text-lg font-bold text-ink">FCC National Broadband Map data ↗</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate">Explore the broadband network filings and reported speed records used in the local comparisons.</p>
        </a>
        <a href={CENSUS_ZCTA_PLACE} rel="noopener noreferrer" target="_blank" className="block rounded-xl border-2 border-line bg-white p-5 hover:border-electric focus-visible:outline-2 focus-visible:outline-electric">
          <h3 className="font-display text-lg font-bold text-ink">U.S. Census ZIP-to-place geography ↗</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate">Explore the ZIP-area geography connecting this city guide to nearby communities.</p>
        </a>
      </div>
      {cityEvidenceCitations(refs, 16).length>0 && <div className="mt-5" data-testid="city-research-source-refs">
        <h3 className="font-display text-base font-bold text-ink">Sources for the findings on this page</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {cityEvidenceCitations(refs, 16).map(ref=><li key={ref.ref} className="text-sm"><a href={publishedCityEvidenceUrl(ref,siteConfig.marketDataBaseUrl)} target="_blank" rel="noopener noreferrer" title={ref.detail} className="fin-link">{ref.label}</a></li>)}
        </ul>
      </div>}
      <div className="mt-5 flex flex-wrap gap-4 text-sm">
        <a className="fin-link font-semibold" href={FCC_MAP_HELP} target="_blank" rel="noopener noreferrer">How to explore the FCC map ↗</a>
        <a className="fin-link font-semibold" href={CENSUS_ZCTA_EXPLAINER} target="_blank" rel="noopener noreferrer">What is a Census ZIP area? ↗</a>
      </div>
      <p className="mt-4 text-sm"><a href={programs.length ? '#city-partner-offers' : '#local-offers'} className="fin-link font-semibold">Return to internet options for {city} ↑</a></p>
    </Section>}
  </>;
}

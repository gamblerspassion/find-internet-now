import independentTownRoutes from '@/seo/independent-town-route-map.json';
import reconciledTownRoutes from '@/seo/reconciled-town-directory-links.json';
import { compareGeographicPages } from '@/content/geographicPagePriority.mjs';
import { Link } from 'react-router-dom';
import { Section } from '@/components/layout/Primitives';

/** Source-verified municipal/association/ZIP scope is separated from legacy
 * postal research. This directory is not a list of pre-approved SEO URLs.
 */
export function NationalLocalAreaDirectory({city,areas=[],onSelectZip}) {
  if (!Array.isArray(areas) || !areas.length) return null;
  const ordered=[...areas].sort(compareGeographicPages);
  const visible=ordered.slice(0,12), extra=ordered.slice(12);
  const cards=list=><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="named-local-area-cards">
    {list.map(a=>{
      const scopedZips=a.phase1ReconciledDiscoveryZctas?.length ? a.phase1ReconciledDiscoveryZctas
        : a.phase1VerifiedZctaOverlaps?.length ? a.phase1VerifiedZctaOverlaps : [];
      const cityDestination=independentTownRoutes[a.url]||reconciledTownRoutes[a.url];
      const separatelyRecognized=Boolean(a.phase1SeparateCensusPlace||cityDestination);
      const historicMergedCommunity=Boolean(a.phase1HistoricalMergedCommunity);
      const mappedAssociation=Boolean(a.phase1AssociationFootprint);
      const sourcePointCorrected=Boolean(a.phase1CorrectedLocationCityUrl);
      const hasMappedNeighborhood=Boolean(a.phase1VerifiedZctaOverlaps?.length) && !mappedAssociation && !separatelyRecognized;
      const label=sourcePointCorrected ? 'Verified source-point ZIP'
        : historicMergedCommunity ? 'Related ZIP areas'
        : separatelyRecognized ? (scopedZips.length ? 'Local ZIP areas' : 'Related ZIP areas')
        : mappedAssociation ? 'Local ZIP areas'
        : hasMappedNeighborhood ? 'Local ZIP areas' : 'Related ZIP areas';
      const zipText=scopedZips.length ? scopedZips.join(', ') : a.associatedZips.join(', ');
      const context=historicMergedCommunity ? 'Part of Springdale since 2020.' : separatelyRecognized ? 'Separate Census-recognized town or community.' : mappedAssociation ? 'Local association footprint is mapped.' : '';
      const selectedZip=(scopedZips.length ? scopedZips : sourcePointCorrected || separatelyRecognized || historicMergedCommunity ? [] : a.associatedZips)[0];
      return <li key={a.url} className="rounded-lg border border-line bg-white p-4">
        <Link to={cityDestination||a.url} className="font-display text-base font-bold text-ink hover:text-electric" data-testid={`named-area-${a.slug}`}>{a.name} →</Link>
        <p className="mt-2 text-xs text-slate">{label}: {zipText}</p>
        {context&&<p className="mt-2 text-xs text-slate">{context}</p>}
        {a.phase1CorrectedCityBoundaryVerified && a.phase1CorrectedCityMappedZctas?.length>0 && <p className="mt-2 text-xs text-slate">Mapped outline ZIP overlaps: {a.phase1CorrectedCityMappedZctas.join(', ')}</p>}
        {selectedZip && !cityDestination && <button type="button" className="mt-2 text-sm font-semibold text-electric-deep hover:underline" onClick={()=>onSelectZip?.(selectedZip)}>Explore ZIP {selectedZip} {scopedZips.length?'on the map':'research'} </button>}
      </li>;
    })}
  </ul>;
  return <Section id="named-local-areas" eyebrow="Communities" title={`Explore neighborhoods around ${city}`}
    lede="Explore internet options by neighborhood and community.">
    {cards(visible)}
    {extra.length>0 && <details className="mt-4 rounded-lg border border-line p-4" data-testid="named-local-areas-more">
      <summary className="cursor-pointer font-semibold text-electric-deep">View {extra.length} more neighborhoods and communities</summary>
      <div className="mt-4">{cards(extra)}</div>
    </details>}
  </Section>;
}

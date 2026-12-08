import {MarketPeerLinks} from '@/components/research/MarketPeerLinks';
import { areaShoppingMeta } from '@/content/commercialMetadata.mjs';
import {LocalShoppingSeo} from '@/components/providers/LocalShoppingSeo';
import {exactTechnologyPrograms} from '@/content/localShoppingSeo.mjs';
import { AreaShopping,AreaProviderCompare } from "@/components/providers/AreaShopping";
import { neighborhoodShoppingZips } from "@/content/localProviderVisibility.mjs";
import {VERIFIED_GEOGRAPHIC_ALTERNATES} from '@/seo/verifiedGeographicAlternates.mjs';
import reconciledTownRoutes from '@/seo/reconciled-town-directory-links.json';
import {canonicalLocalParent} from '@/seo/localParentAliases.mjs';
import {isNamedLocalityLabel} from '@/content/namedLocalityLabel.mjs';
import { NamedAreaPeerComparison } from '@/components/research/NamedAreaPeerComparison';
import { CityZipDeepDive } from "@/components/research/CityZipDeepDive";
import { NeighborhoodDecisionResearch } from '@/components/research/NeighborhoodDecisionResearch';
import {namedFirstSourceEvidence} from "@/seo/cityFirstEvidence.mjs";
import {localReportVisible} from '@/content/localResearchVisibility.mjs';
import { LocalNetworkContrast } from "@/components/research/LocalNetworkContrast";
import { LocalDecisionEvidence } from "@/components/research/LocalDecisionEvidence";
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useResource } from '@/hooks/useResource';
import { loaders } from '@/data/routeLoaders';
import { Loading, EmptyState, Section } from '@/components/layout/Primitives';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { LocationSearch } from '@/components/search/LocationSearch';
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { Seo, ld } from '@/seo/Seo';
import { stateName } from '@/config/states';
import { StaticShoppingMap } from '@/components/map/static/StaticShoppingMap';
import { selectCityPartnerPrograms } from '@/content/cityPartnerPrograms.mjs';
import { OnlineRequestDialog } from '@/components/checkout/DeferredRequestDialog';
import { regionalRequestOffer, getProviderPlanExamples } from '@/content/providerPlans.mjs';
import { NeighborhoodGeographicContext } from '@/components/research/NeighborhoodGeographicContext';
import { NeighborhoodNetworkResearch } from '@/components/research/NeighborhoodNetworkResearch';
import { siteConfig } from '@/config/site';
import { publishedCityEvidenceUrl, cityEvidenceCitations, readablePeriod } from '@/content/cityEvidenceCitations.mjs';

/** Staging page: ZIP facts remain ZIP-scoped and place identification requires
 * independent geometry confirmation. Never index historical association alone.
 */
export default function NamedLocalAreaPage() {
  const {state,city,area}=useParams();
  const [searchParams,setSearchParams]=useSearchParams();
  const res=useResource(loaders.namedLocalArea(state.toUpperCase(),city,area));
  const [request,setRequest]=useState({open:false,program:null,planId:''});
  if(res.status==='loading')return <Loading/>;
  if(res.status!=='success'||!res.data.area)return <div className="fin-container py-20"><EmptyState title="Local-area research not found" body="Try a ZIP or city search to explore internet providers."/></div>;
  const originalArea=res.data.area;
  const namedLabel=isNamedLocalityLabel(originalArea.name);
  const a=namedLabel?originalArea:{...originalArea,name:`${originalArea.parentCity} local area`};
  const mappedBoundaryDescription=a.phase1Identity?.municipalBoundaryDescription||a.phase1Identity?.associationBoundaryDescription||a.phase1Identity?.censusPlaceBoundaryDescription||'';
  const correctedCityOutline=a.phase1Identity?.correctedCityBoundaryEvidence?.sourcePointInside === true ? a.phase1Identity.correctedCityBoundaryEvidence : null;
  const associationFootprint=Boolean(a.phase1Identity?.associationBoundaryDescription);
  const mappedAreaZipLabel=associationFootprint ? 'ZIP areas overlapping this community' : 'Nearby ZIP areas';
  const separateCensusPlace=['MATCHED_CENSUS_PLACE_SEPARATE_IDENTITY_REVIEW','CONFIRMED_2025_SEPARATE_CENSUS_PLACE_WITH_2025_TILE'].includes(a.censusPlaceIdentityStatus);
  const historicMergedCommunity=a.censusPlaceIdentityStatus==='HISTORIC_PLACE_2020_CONSOLIDATED_INTO_CURRENT_CITY';
  const path=a.url;
  const primaryLocalGuide=VERIFIED_GEOGRAPHIC_ALTERNATES[path]||reconciledTownRoutes[path];
  // Use geographic ZIP overlap when an independently verified neighborhood
  // outline exists. Preserve older ZIP-wide research separately, without
  // presenting its entire footprint as neighborhood coverage.
  const municipalScope=a.phase1Identity?.parentMunicipalGeography?.classification || '';
  const outsideParentCity=['NAMED_AREA_POINT_IN_ANOTHER_EXISTING_CITY','NAMED_AREA_POINT_IN_SEPARATE_CENSUS_PLACE','NAMED_AREA_OUTSIDE_CITY_UNINCORPORATED_OR_UNRESOLVED'].includes(municipalScope);
  const confirmedLocationCity=a.phase1Identity?.confirmedLocationCityName||'';
  const confirmedLocationCityUrl=a.phase1Identity?.confirmedLocationCityUrl||'';
  const contextualParentCity=confirmedLocationCity||a.parentCity;
  const contextualParentCityUrl=canonicalLocalParent(confirmedLocationCityUrl||a.parentCityUrl);
  // For source-point-verified city corrections use that actual point's ZCTA,
  // never the historic ZIPs from a wrongly assigned postal-city record.
  const verifiedSourcePointZctas=a.phase1Identity?.verifiedSourcePointZctas || [];
  const areaZips=neighborhoodShoppingZips(a);
  // If an old centroid disagrees with the associated research ZIPs, keep the
  // historical research readable, but do not suggest those ZIP-specific orders
  // as availability inside this named place.

  const scopedZip=areaZips.includes(searchParams.get('zip')) ? searchParams.get('zip') : '';
  const focusZip=zip=>{const next=new URLSearchParams(searchParams);if(zip&&areaZips.includes(zip))next.set('zip',zip);else next.delete('zip');setSearchParams(next,{preventScrollReset:true});};
  // A historic ZIP/city relationship cannot authorize offers in a different municipality.
  const visibleZipFindings=a.zipResearch.filter(f=>(!scopedZip||f.zip===scopedZip)&&localReportVisible(f,f.zip));
  const programs=(outsideParentCity || separateCensusPlace || historicMergedCommunity) ? [] : selectCityPartnerPrograms(res.data.partnerCityEvidence,(scopedZip?[scopedZip]:areaZips).map(zip=>({zip})),a.state,res.data.localNetworkRows||[]);
  const crumbs=[{label:'Home',href:'/'},{label:stateName(a.state),href:`/internet/${a.state.toLowerCase()}`},
    {label:separateCensusPlace?`${a.parentCity} region`:outsideParentCity?`${contextualParentCity} area`:a.parentCity,href:contextualParentCityUrl},{label:a.name,href:path}];
  const openPlan=(p,planId)=>setRequest({open:true,program:p,planId});
  const selected=request.program;
  const offer=selected?regionalRequestOffer(selected.id,selected.name,getProviderPlanExamples(selected.id,a.state,selected.technology).filter(p=>p.programId===selected.programId),{programIds:[selected.programId],technologies:[selected.technology].filter(Boolean),zips:selected.matchedZips||(scopedZip?[scopedZip]:areaZips)}):null;
  return <>
    <Seo shopping={areaShoppingMeta((!outsideParentCity&&!separateCensusPlace?a.name+", "+a.parentCity:a.name)+", "+a.state,(outsideParentCity||separateCensusPlace||historicMergedCommunity)?[]:selectCityPartnerPrograms(res.data.partnerCityEvidence,areaZips.map(zip=>({zip})),a.state,res.data.localNetworkRows||[]),a.state,outsideParentCity)} title={separateCensusPlace?`Internet providers in ${a.name}, ${a.state}`:outsideParentCity?`Internet providers near ${a.name}, ${a.state}`:`Internet providers near ${a.name}, ${a.parentCity}, ${a.state}`}
      description={separateCensusPlace?`Research internet service around ${a.name}, ${a.state} and compare local provider programs by address.`:`Explore ZIP-specific fiber, cable, wireless and satellite network research associated with ${a.name} near ${contextualParentCity}. Compare programs by address.`}
      path={path} noindex={!namedFirstSourceEvidence(originalArea)} jsonLd={[ld.breadcrumbs(crumbs)]}/>
    {primaryLocalGuide&&<div className="fin-container py-3 text-sm"><Link className="fin-link" to={primaryLocalGuide}>View the primary local internet guide for {a.name} →</Link></div>}
    <section className="fin-area-hero fin-city-shopping-hero fin-map-hero" data-testid="named-area-hero">
      <div className="fin-map-hero-header min-w-0">
        <div className="fin-city-hero-heading-row fin-map-hero-heading-row"><Breadcrumbs items={crumbs}/><MapHeroLocationSearch id="named-area-address-check" testId="named-area-hero-change-location"><LocationSearch variant="compact" placeholder="City, neighborhood, ZIP or address" buttonLabel="Search" preferredState={a.state} testPrefix="named-area-search"/></MapHeroLocationSearch></div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-electric-deep">Local internet options</p>
        <h1 className="mt-3 fin-results-h1 font-display font-extrabold text-ink">Internet providers {outsideParentCity&&!separateCensusPlace?"near":"in"} {a.name}</h1>
        <p className="fin-map-hero-meta text-sm text-slate" style={{color:"#cbd5e1"}}>{separateCensusPlace?`${stateName(a.state)}`:outsideParentCity?`Source location in ${contextualParentCity}, ${stateName(a.state)}`:`${a.parentCity}, ${stateName(a.state)}`} · {(a.phase1Identity?.verifiedNeighborhoodZctaOverlap?.length||a.phase1Identity?.verifiedAssociationZctaOverlap?.length||a.phase1Identity?.verifiedCensusPlaceZctaOverlap?.length) ? `${mappedAreaZipLabel}: ${areaZips.join(', ')}` : verifiedSourcePointZctas.length ? `Local ZIP: ${verifiedSourcePointZctas.join(', ')}` : a.associatedZips.length ? `Related ZIP research: ${a.associatedZips.join(', ')}` : 'Address-level check needed'}</p>
        {a.phase2StandaloneCityGuide && !primaryLocalGuide && <Link className="mt-4 inline-block font-bold text-electric-deep underline" to={a.phase2StandaloneCityGuide}>Explore the independent {a.name} city guide →</Link>}
        {historicMergedCommunity && <p className="mt-2 text-sm leading-relaxed text-slate">Bethel Heights was consolidated into Springdale in August 2020. This is retained as historical local-community research, not a separate current municipality. <a href={a.phase1Identity?.consolidationSourceUrl} target="_blank" rel="noopener noreferrer" className="underline">Benton County consolidation order</a>.</p>}
        {areaZips.length>1&&<div className="mt-2 flex flex-wrap items-center gap-2" data-testid="named-area-zip-scope"><label htmlFor="named-area-zip-focus" className="block text-sm font-semibold text-ink">Explore by ZIP area</label><select id="named-area-zip-focus" value={scopedZip} onChange={e=>focusZip(e.target.value)} className="rounded-lg border border-line bg-white px-3 py-2.5 font-semibold text-ink sm:max-w-xs"><option value="">All nearby ZIP areas</option>{[...new Set(areaZips)].map(z=><option key={z} value={z}>ZIP {z}</option>)}</select>{scopedZip&&<Link to={`/zip/${scopedZip}`} className="block text-sm font-semibold text-electric-deep underline">View ZIP {scopedZip} options →</Link>}</div>}
        {scopedZip&&areaZips.length===1&&<p className="mt-3 rounded-lg border border-line px-3 py-2 text-sm">Focusing on ZIP {scopedZip} · <Link className="underline" to={`/zip/${scopedZip}`}>Full ZIP research</Link></p>}
        <p className="fin-results-intro">Compare internet providers, plans and local network coverage.</p>
      <a className="fin-mobile-coverage-link" href="#local-coverage-map">View local map ↓</a>
        </div>
        <div className="fin-map-hero-shopping min-w-0">
        <div id="named-area-plans" className="scroll-mt-24">
        {!programs.length && <><h2 className="font-display text-xl font-bold text-ink">Compare internet plans</h2><p className="mt-4 text-slate">Check your address to explore available internet plans.</p>
          <button type="button" className="fin-btn-primary mt-4" onClick={()=>setRequest({open:true,program:null,planId:''})}>Request Service</button></>}
          <AreaShopping key={`${a.name}:${scopedZip}`} place={a.name} state={a.state} programs={programs} rows={res.data.localNetworkRows} zips={scopedZip?[scopedZip]:areaZips} onChoose={openPlan} selectedZip={scopedZip} onClearZip={()=>focusZip('')}/>
        </div>
        {mappedBoundaryDescription && a.phase1Identity?.geometrySourceUrl && <p className="px-1 text-xs leading-relaxed text-slate"><a className="font-semibold underline" href={a.phase1Identity.geometrySourceUrl} target="_blank" rel="noopener noreferrer">View geographic boundary source</a>.</p>}
        {correctedCityOutline?.residentialZctaOverlaps?.length>0 && <p className="px-1 text-xs leading-relaxed text-slate">Nearby ZIP areas: {correctedCityOutline.residentialZctaOverlaps.join(', ')}.</p>}
      </div>
      <div id="local-coverage-map" className="fin-map-hero-map relative min-h-0" data-testid="named-area-signal-map">
          <StaticShoppingMap zip={scopedZip || null} state={state} citySlug={city} areaSlug={area} displayName={a.name} testId="named-area-map" />
        </div>
    </section>
    <nav className="fin-local-shopping-nav" aria-label="Local internet shopping" data-testid="named-area-shopping-nav">
      <div className="fin-container fin-local-shopping-nav-inner">
        <span className="fin-local-shopping-place"><strong>{a.name}</strong>{scopedZip && <small>ZIP {scopedZip}</small>}</span>
        <a className="fin-local-shopping-link" href="#named-area-plans">Compare plans</a>
        <a className="fin-local-shopping-primary" href="#named-area-address-check">See My Options</a>
      </div>
    </nav>
    <MarketPeerLinks links={res.data.peerLinks} title="Explore other local communities"/>
    <LocalShoppingSeo key={`${a.name}:${scopedZip}`} place={a.name} state={a.state} programs={outsideParentCity||separateCensusPlace||historicMergedCommunity?[]:exactTechnologyPrograms(res.data.partnerCityEvidence,scopedZip?[scopedZip]:areaZips,a.state)} rows={res.data.localNetworkRows} zips={scopedZip?[scopedZip]:areaZips} onChoose={openPlan}/>
    <AreaProviderCompare place={a.name} state={a.state} programs={programs} rows={res.data.localNetworkRows} zips={scopedZip?[scopedZip]:areaZips} onChoose={openPlan} selectedZip={scopedZip}/>
    <div className="fin-local-research-flow">
    <NeighborhoodDecisionResearch area={a} scopedZip={scopedZip} shoppingZips={areaZips} onFocusZip={focusZip} />
    <NamedAreaPeerComparison area={a} scopedZip={scopedZip} shoppingZips={areaZips} onFocusZip={focusZip} />
    <NeighborhoodGeographicContext area={a} scopedZip={scopedZip} shoppingZips={areaZips} onFocusZip={focusZip} />
    <LocalDecisionEvidence name={a.name} context={a.phase3Research?.phase5Decision} scope={a.phase3Research?.scope} scopedZip={scopedZip} />
    <LocalNetworkContrast name={a.name} contrast={a.phase3Research?.phase5Contrast} scope={a.phase3Research?.scope} scopedZip={scopedZip} />
    <NeighborhoodNetworkResearch area={a} scopedZip={scopedZip} shoppingZips={areaZips} onFocusZip={focusZip} />
    <CityZipDeepDive content={res.data.transferredZipResearch} sectionId="named-area-original-zip-research" canSelectZip={z=>areaZips.includes(z)} onSelectZip={z=>{focusZip(z);document.getElementById('named-area-plans')?.scrollIntoView({behavior:'smooth'});}} actionLabel="Compare plans for this ZIP" />
    {visibleZipFindings.length>0 && <Section id="named-area-zip-evidence" eyebrow="Local network differences"
      title={`Compare the ZIP areas associated with ${a.name}`}
      lede="Compare local network reports by ZIP to help choose the right internet plan.">
      <div className="grid gap-4 md:grid-cols-2">
        {visibleZipFindings.map((f,i)=><article key={`${f.zip}:${i}`} className="rounded-xl border border-line bg-white p-5" data-testid={`named-area-finding-${f.zip}`}>
          <span className="font-mono text-xs font-bold text-electric-deep">ZIP {f.zip}</span>
          {(a.phase1Identity?.verifiedNeighborhoodZctaOverlap?.length>0||a.phase1Identity?.verifiedAssociationZctaOverlap?.length>0||a.phase1Identity?.verifiedCensusPlaceZctaOverlap?.length>0||verifiedSourcePointZctas.length>0) && <span className="ml-2 text-[11px] font-semibold text-slate">{areaZips.includes(f.zip)?(verifiedSourcePointZctas.length?'Contains verified locality point':associationFootprint?'Overlaps mapped association':separateCensusPlace?'Overlaps mapped Census place':'Overlaps mapped neighborhood'):'Historical source ZIP research only'}</span>}
          <h3 className="mt-2 font-display text-lg font-bold text-ink">{f.headline}</h3>
          <p className="mt-3 text-sm leading-relaxed text-slate">{f.detail}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate">
            {f.period&&<span>Reporting: {readablePeriod(f.period)}</span>}
            {cityEvidenceCitations(f.refs,2).map(r=><a href={publishedCityEvidenceUrl(r,siteConfig.marketDataBaseUrl)} key={r.ref} target="_blank" rel="noopener noreferrer" className="font-semibold text-electric-deep underline">{r.label}</a>)}
          </div>
        </article>)}
      </div>
    </Section>}
    <Section title="Explore nearby ZIP research and the full city guide" eyebrow="Find your area" tone="mist">
      <div className="flex flex-wrap gap-3">{[...new Set([...areaZips,...a.associatedZips])].map(z=><Link key={z} to={`/zip/${z}`} className="rounded-lg border border-line bg-white px-4 py-3 font-mono font-semibold text-electric-deep">ZIP {z} →</Link>)}</div>
      <Link to={contextualParentCityUrl} className="fin-link mt-5 inline-block font-bold">Compare internet across {contextualParentCity} →</Link>
    </Section>
    </div>
    <OnlineRequestDialog open={request.open} onOpenChange={open=>setRequest(s=>({...s,open}))}
      zip={scopedZip||(areaZips.length===1?areaZips[0]:'')} city={separateCensusPlace?a.name:outsideParentCity?'':a.parentCity} state={a.state}
      provider={selected?.name||''} providerId={selected?.id||''} offer={offer} initialPlanId={request.planId}/>
  </>;
}

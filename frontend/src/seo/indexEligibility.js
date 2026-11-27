import { localProviderAnswer, providerCityDifferenceSampleQuality, providerCityIndependentEvidence } from "../content/providerCityContent.js";
import { spectrumCityIsInSalesMarket, spectrumReportedZipIsInSalesMarket } from "../content/territoryVisibility.mjs";
/** ZIP publication criteria shared by rendered pages and national route generation. */
export const isZipIndexEligible = (market, shoppingIntelligence, editorialDecision = null) =>
  Boolean(market && market.dataStatus === "DIRECT" &&
    Array.isArray(market.findings) && market.findings.length &&
    shoppingIntelligence?.index_candidate !== false &&
    editorialDecision?.decision === "QUALITY_CANDIDATE" &&
    Array.isArray(editorialDecision.selected) && editorialDecision.selected.length > 0 &&
    Boolean(editorialDecision.evidence_fingerprint));

/** A city route is useful for public search only when it has its own vetted rollup. */
/** Distinct, evidence-backed city answers. A chart is not mandatory: a
 * sourced local choice or ZIP-specific network snapshot can also qualify. */
export function cityEligibility(city, cityResearch = null, cityPrograms = []) {
  if (city?.phase2DraftNoindex === true) return {eligible:false,reason:"reconstructed_draft_pending_review"};
  if (!Array.isArray(city?.zips) || city.zips.length < 1)
    return {eligible:false,reason:"no_city_zip_evidence"};
  // A distinct city answer may be built from ONE ZIP and ONE source-backed
  // partner program. No ZIP-count or provider-count minimum applies, including
  // in multi-ZIP cities whose best local option happens to be one program.
  // Editorial approval still prevents automatically indexing generic pages.
  const cityZipSet = new Set(city.zips.map(item => item.zip));
  const approvedLocalZips = (city.cityFirstEditorial?.sourceZips || []).filter(zip => cityZipSet.has(zip));
  const approvedSource = (city.marketIntelligence?.exampleLocalFindings || []).some(f =>
    approvedLocalZips.includes(f.zip) && f.headline) ||
    Boolean(cityResearch?.research_status === 'SOURCE_BACKED' &&
      approvedLocalZips.includes(cityResearch.lead?.zip) &&
      cityResearch.lead?.headline && cityResearch.lead?.detail && cityResearch.lead?.refs?.length);
  const currentlyFeaturedPrograms = new Set((cityPrograms || []).map(p => p.id));
  const relevantPrograms = (city.cityFirstEditorial?.programIds || []).filter(id =>
    !cityPrograms?.length || currentlyFeaturedPrograms.has(id));
  if (city.cityFirstEditorial?.decision === "QUALITY_CANDIDATE" &&
      approvedLocalZips.length >= 1 && relevantPrograms.length >= 1 && approvedSource)
    return {eligible:true,reason:"city_first_single_program_local_answer",evidenceZips:approvedLocalZips};
  if (!city.seoIndexCandidate || city.cityEditorialQuality?.decision !== "QUALITY_CANDIDATE")
    return {eligible:false,reason:"no_positive_editorial_decision"};
  const geo=city.geo18Comparison;
  if (geo && geo.higher_zip!==geo.lower_zip && Number(geo.difference_percentage_points)>=8 && geo.source_period)
    return {eligible:true,reason:"measured_fiber_variation",evidenceZips:[geo.higher_zip,geo.lower_zip]};
  const networks=city.cityNetworkComparison;
  if (networks && networks.a_id!==networks.b_id && Number(networks.shared_reported_zip_count)>=2 && networks.source_period)
    return {eligible:true,reason:"distinct_network_options",evidenceZips:networks.example_shared_zips||[]};
  const choice=city.cityLocalChoice;
  if (choice && choice.lower?.zip!==choice.higher?.zip && choice.source_period &&
      Number.isFinite(Number(choice.lower?.value)) && Number.isFinite(Number(choice.higher?.value)) &&
      Number(choice.lower.value)!==Number(choice.higher.value))
    return {eligible:true,reason:"measured_local_choice",evidenceZips:[choice.lower.zip,choice.higher.zip]};
  const snapshots=city.cityZipNetworkSnapshot||[];
  if (snapshots.length>=2 && snapshots.some((a,i)=>snapshots.slice(i+1).some(b=>
      a.zip!==b.zip && (a.network_type!==b.network_type ||
      Math.abs(Number(a.reported_pct)-Number(b.reported_pct))>=8))))
    return {eligible:true,reason:"distinct_zip_network_snapshot",evidenceZips:snapshots.slice(0,2).map(z=>z.zip)};
  return {eligible:false,reason:"no_material_city_level_answer"};
}
export const isCityIndexEligible = (city, cityResearch = null, cityPrograms = []) => cityEligibility(city, cityResearch, cityPrograms).eligible;

/** A state is not index-worthy just because it contains a directory of ZIPs. */
export function stateEligibility(state) {
  const evidence=state?.marketIntelligence;
  if (!state?.state || !evidence || Number(evidence.directEvidenceZipCount)<2)
    return {eligible:false,reason:"insufficient_direct_state_evidence"};
  const findings=(evidence.exampleLocalFindings||[]).filter(f=>/^\d{5}$/.test(f.zip||'') && f.headline && f.category);
  const unique=[...new Map(findings.map(f=>[f.zip,f])).values()];
  if(unique.length<2 || new Set(unique.map(f=>f.category)).size<2)
    return {eligible:false,reason:"no_distinct_state_shopper_findings"};
  return {eligible:true,reason:"state_local_evidence_synthesis",evidenceZips:unique.slice(0,3).map(f=>f.zip)};
}
export const isStateIndexEligible = state => stateEligibility(state).eligible;

/** Provider/state pages must show a supported intra-market distinction,
 * not merely a parent brand and an aggregated state ZIP count. */
export function providerStateEligibility(record, profile) {
  if(!record?.index_candidate || !isConsumerProviderIndexEligible(profile))
    return {eligible:false,reason:"unapproved_brand_or_source_candidate"};
  if(!record.source_period || Number(record.reported_zip_count)<3 || !Array.isArray(record.cities) || record.cities.length<2)
    return {eligible:false,reason:"insufficient_provider_state_source_evidence"};
  const variations=(record.within_city_variations||[]).filter(v=>v.sample_status==='supported' && v.source_period &&
    v.higher_zip!==v.lower_zip && /^\d{5}$/.test(v.higher_zip||'') && /^\d{5}$/.test(v.lower_zip||'') &&
    Number(v.difference_points)>=12);
  if(variations.length && !String(record.index_reason||'').startsWith('source_vetted_'))
    return {eligible:true,reason:"measured_provider_state_zip_variation",evidenceZips:[variations[0].higher_zip,variations[0].lower_zip]};
  const cases=new Set(['cross_city_zip_difference','multiple_city_technologies','multiple_city_network_overlaps']);
  const examples=record.multi_city_source_evidence||[];
  if(record.multi_city_evidence_case==='multiple_city_network_overlaps') {
    const overlap=record.multi_city_overlap_evidence||[];
    if(overlap.length>=2 && overlap[0].city_slug!==overlap[1].city_slug &&
      overlap.every(e=>e.alternative_brand_id && Number(e.shared_zip_count)>=2 &&
        /^\d{5}$/.test(e.example_zip||'') && e.source_period===record.source_period))
      return {eligible:true,reason:'multiple_city_network_overlaps',evidenceZips:overlap.map(e=>e.example_zip)};
  }
  if(cases.has(record.multi_city_evidence_case) && examples.length>=2 &&
    examples[0].city_slug!==examples[1].city_slug && examples[0].zip!==examples[1].zip &&
    examples.every(e=>/^\d{5}$/.test(e.zip||'') && Number(e.reported_location_universe)>=100 &&
      Number(e.reported_locations)>=10 && e.source_period===record.source_period))
    return {eligible:true,reason:record.multi_city_evidence_case,evidenceZips:examples.slice(0,2).map(e=>e.zip)};
  return {eligible:false,reason:"no_material_provider_state_local_difference"};
}
export const isProviderStateIndexEligible = (record, profile) => providerStateEligibility(record,profile).eligible;

/** One local consumer brand, not an arbitrary FCC reporting identity. */
export const isConsumerProviderIndexEligible = (profile) =>
  Boolean(profile?.verifiedNetworkBrand && Array.isArray(profile?.sourceOperatorIds) &&
    profile.sourceOperatorIds.length && (profile.marketZipCount ?? 0) >= 20);

/**
 * An explicit minimum useful local-provider page. A city name + a network name
 * alone is not sufficient: require direct multi-ZIP evidence plus a meaningful
 * local distinction (3+ ZIPs, measured local variation, or multiple technologies).
 * No offer or price is invented to make a page qualify.
 */
export function providerCityEligibility(record) {
  if (!record || record.index_candidate !== true) return { eligible:false, reason:"source_not_approved" };
  if (record.brand_id === "spectrum" && !spectrumCityIsInSalesMarket(record.state,record.city_slug))
    return { eligible:false, reason:"outside_spectrum_sales_territory" };
  if (record.brand_id === "spectrum" && (record.reported_zips||[]).filter(spectrumReportedZipIsInSalesMarket).length < 2)
    return { eligible:false, reason:"insufficient_spectrum_territory_evidence" };
  if (!/^[a-z0-9-]+$/.test(record.brand_id || "") ||
      !Array.isArray(record.operator_ids) || !record.operator_ids.length)
    return { eligible:false, reason:"unmapped_consumer_brand" };
  if (!Array.isArray(record.reported_zips) || record.reported_zips.length < 2 ||
      record.reported_zip_count !== record.reported_zips.length)
    return { eligible:false, reason:"insufficient_direct_zip_evidence" };
  if (!Array.isArray(record.technologies) || !record.technologies.some(t => t !== "satellite"))
    return { eligible:false, reason:"no_local_terrestrial_network" };
  const differentiated = record.reported_zip_count >= 3 ||
    Boolean(record.local_zip_difference) || record.technologies.length >= 2;
  if (!differentiated) return { eligible:false, reason:"insufficient_distinct_local_content" };
  // Publication must match the actual consumer-facing local answer. A third
  // listed ZIP alone no longer qualifies a mostly generic single-tech page.
  if (!localProviderAnswer(record))
    return { eligible:false, reason:"no_specific_local_shopper_answer" };
  return { eligible:true, reason:"locally_differentiated_network" };
}
export const isProviderCityIndexEligible = (record) => providerCityPublicationEligibility(record).eligible;

/** The current publication guard is shared by metadata, internal links and release selection. */
export function providerCityPublicationEligibility(record){
  const base=providerCityEligibility(record); if(!base.eligible)return base;
  if (record.local_zip_difference && (!providerCityDifferenceSampleQuality(record) || providerCityDifferenceSampleQuality(record).limited) && !providerCityIndependentEvidence(record).length)
    return {eligible:false,reason:"weak_comparison_without_independent_local_evidence"};
  return base;
}

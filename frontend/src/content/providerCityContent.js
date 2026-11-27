/** Source-backed local market interpretation, never a retail availability claim. */
const techName = t => ({fixed_wireless:"fixed wireless",dsl:"DSL",fiber:"fiber",cable:"cable",satellite:"satellite"})[t] || String(t).replace(/_/g," ");
const footprintText = p => Number(p)>0 && Number(p)<0.05 ? '<0.1%' : `${Number(p).toFixed(1)}%`;
/** The two ZIP measurements are matched directly to the raw FCC market shard.
 * Small provider counts (<10) or small source universes (<100) are not
 * reliable evidence for a broad ZIP-to-ZIP coverage comparison.
 */
export function providerCityDifferenceSampleQuality(record) {
  if (!record?.local_zip_difference) return null;
  const counts=record.local_zip_difference_source_counts;
  if (!counts) return null;
  const valid = [counts.higher,counts.lower].every(row =>
    Number.isInteger(row?.reported_locations) && row.reported_locations > 0 &&
    Number.isInteger(row?.source_location_universe) && row.source_location_universe >= row.reported_locations);
  if (!valid) return null;
  const limitedCount=[counts.higher,counts.lower].filter(row =>
    row.reported_locations < 10 || row.source_location_universe < 100).length;
  return {limited:limitedCount > 0, limitedCount, counts};
}

/** Independent, sufficiently populated ZIP evidence (not either weak comparison ZIP). */
export function providerCityIndependentEvidence(record) {
  const change=record?.local_zip_difference;
  return (record?.local_coverage_examples||[]).filter(e => /^\d{5}$/.test(String(e.zip||'')) &&
    e.zip!==change?.higher_zip && e.zip!==change?.lower_zip &&
    Number.isInteger(e.reported_locations) && e.reported_locations>=10 &&
    Number.isInteger(e.reported_location_universe) && e.reported_location_universe>=Math.max(100,e.reported_locations) &&
    ['fiber','cable','dsl','fixed_wireless'].includes(e.technology));
}
/** Editorial view of selected FCC measurements without inventing a citywide average.
 * A sparse count does not invalidate a report: it does rule out presenting it as
 * strong evidence of the provider's broad ZIP footprint.
 */
export function providerCityEvidenceInsight(record) {
  if (!record || record.local_zip_difference) return null;
  const rows=(record.local_coverage_examples||[]).filter(x =>
    /^\d{5}$/.test(String(x?.zip||'')) &&
    ['fiber','cable','dsl','fixed_wireless'].includes(x?.technology) &&
    Number.isFinite(x?.reported_footprint_pct) && x.reported_footprint_pct >= 0 && x.reported_footprint_pct <= 100 &&
    Number.isInteger(x?.reported_locations) && x.reported_locations > 0 &&
    Number.isInteger(x?.reported_location_universe) && x.reported_location_universe >= x.reported_locations);
  if (rows.length < 2) return null;
  const sparse=rows.filter(x=>x.reported_locations<10);
  const smallUniverse=rows.filter(x=>x.reported_location_universe<100);
  const substantial=rows.filter(x=>x.reported_locations>=10);
  const brand=record.brand_name;
  const groups=new Map();
  for (const x of substantial) {
    if (!groups.has(x.technology)) groups.set(x.technology,[]);
    groups.get(x.technology).push(x);
  }
  const comparable=[...groups.entries()].filter(([,xs])=>xs.length>=2).sort((a,b)=>
    b[1].length-a[1].length || b[1].reduce((sum,x)=>sum+x.reported_locations,0)-a[1].reduce((sum,x)=>sum+x.reported_locations,0));
  let insight,category;
  if (comparable.length) {
    const [tech,group]=comparable[0];
    const sorted=[...group].sort((a,b)=>b.reported_footprint_pct-a.reported_footprint_pct||a.zip.localeCompare(b.zip));
    const high=sorted[0], low=sorted.at(-1);
    const delta=high.reported_footprint_pct-low.reported_footprint_pct;
    const highText=footprintText(high.reported_footprint_pct),lowText=footprintText(low.reported_footprint_pct);
    category=delta<3?'close_zip_measurements':'measured_zip_range';
    insight=delta<3
      ? `In these selected ${techName(tech)} reports, ${brand} has similar reported ZIP-area footprints: ${highText} in ZIP ${high.zip} and ${lowText} in ZIP ${low.zip}. Similar ZIP percentages do not guarantee the same plans at two addresses.`
      : `Selected ${techName(tech)} reports show ${brand} at ${highText} in ZIP ${high.zip} and ${lowText} in ZIP ${low.zip}. Compare these as two ZIP-area reports, not as the provider's coverage rate for the whole city.`;
  } else if (substantial.length>=2) {
    const a=substantial[0],b=substantial.find(x=>x.technology!==a.technology)||substantial[1];
    category='different_technologies';
    insight=`The selected ${brand} reports include ${techName(a.technology)} in ZIP ${a.zip} and ${techName(b.technology)} in ZIP ${b.zip}. Those are different connection types, so their percentages are not a like-for-like measure of one network's reach.`;
  } else if (substantial.length===1) {
    const a=substantial[0];
    category='one_usable_measurement';
    insight=`One selected ${brand} report records ${a.reported_locations.toLocaleString('en-US')} ${techName(a.technology)} locations in ZIP ${a.zip}. The other selected ZIP reports have very small counts, so they do not support a broad ZIP-to-ZIP comparison.`;
  } else {
    category='only_small_counts';
    insight=`The selected ${brand} ZIP reports each contain fewer than ten provider-reported locations. These observations identify source records, but are too small to support a meaningful comparison of wider neighborhood coverage.`;
  }
  const sparseNote=[
    sparse.length ? `${sparse.length} of ${rows.length} selected ZIP reports contain fewer than ten provider-reported locations.` : null,
    smallUniverse.length ? `${smallUniverse.length} of ${rows.length} selected ZIP source areas have fewer than 100 reported locations in total.` : null,
  ].filter(Boolean).join(' ') || null;
  return {category,insight,sparseNote,sparseCount:sparse.length,smallUniverseCount:smallUniverse.length,reportCount:rows.length,substantialCount:substantial.length};
}

/** Preserve proper case as recorded except for all-capital source-city labels. */
export function providerCityDisplayName(name) {
  if (typeof name!=='string' || !/^[A-Z][A-Z\s.'-]*$/.test(name) || !/[A-Z]{3}/.test(name)) return name;
  return name.toLowerCase().replace(/(^|[\s'-])([a-z])/g,(_,before,ch)=>before+ch.toUpperCase());
}

export function localProviderAnswer(record) {
  if (!record) return null;
  const {brand_name:brand,city,local_zip_difference:change,technologies:types=[]} = record;
  if (change && Number(change.difference_points) >= 12 && change.higher_zip && change.lower_zip) {
    const quality=providerCityDifferenceSampleQuality(record);
    if (!quality || quality.limited) {
      const independent=providerCityIndependentEvidence(record)[0];
      if(independent)return `${brand} reports ${independent.reported_locations.toLocaleString('en-US')} ${techName(independent.technology)} locations in ZIP ${independent.zip} near ${city}. Check your address for service; other ZIP comparisons include a small location sample or an unverified sample.`;
      return `${brand} has FCC-reported ${techName(change.technology)} networks in ZIP areas ${change.higher_zip} and ${change.lower_zip} near ${city}. At least one ZIP report uses a small location sample or an unverified sample, so its percentages should not be treated as a broad coverage comparison. Check service at your address.`;
    }
    return `${brand}'s reported ${techName(change.technology)} network covers a larger share of reported locations in ZIP ${change.higher_zip} (${change.higher_pct}%) than in ZIP ${change.lower_zip} (${change.lower_pct}%) near ${city}. Start with the plans offered at your own address because options can vary across the city.`;
  }
  // Later-added ZIP evidence is supplementary; retain the previously vetted
  // technology or provider-comparison opening rather than silently replacing it.
  if (record.local_coverage_examples_role === 'supplemental') {
    const existingLead=localProviderAnswer({...record,local_coverage_examples:[],local_coverage_examples_role:null});
    if (existingLead) return existingLead;
  }
  const localEvidence=record.local_coverage_examples || [];
  if (localEvidence.length >= 2) {
    // Do not lead with one-location reports if stronger local measurements exist.
    // Preserve the earlier vetted openings for the 5,510 supplemental pages.
    const insight=providerCityEvidenceInsight(record);
    if (insight?.sparseCount && record.local_coverage_examples_role !== 'supplemental') {
      if (insight.category==='only_small_counts') {
        return `${brand} has FCC-reported network records in ZIP areas around ${city}, but the selected samples each contain fewer than ten provider-reported locations. Check your exact address for service options.`;
      }
      if (insight.category==='one_usable_measurement') {
        const usable=localEvidence.find(x=>x.reported_locations>=10);
        return `${brand} reports ${techName(usable.technology)} in ZIP ${usable.zip}, including ${usable.reported_locations.toLocaleString('en-US')} FCC-reported locations. Other selected ZIP records are small. Check plans at your address in ${city}.`;
      }
      if (insight.category==='close_zip_measurements' || insight.category==='measured_zip_range') {
        return `${insight.insight} Check the actual plans offered at your address in ${city}.`;
      }
      if (insight.category==='different_technologies') {
        return `${insight.insight} Check the connection offered at your address in ${city}.`;
      }
    }
    const first=localEvidence[0],second=localEvidence.find(x=>x.zip!==first.zip);
    if (first && second) return `${brand} reports ${techName(first.technology)} network reach at ${footprintText(first.reported_footprint_pct)} of FCC-reported locations in ZIP ${first.zip}, and ${techName(second.technology)} at ${footprintText(second.reported_footprint_pct)} in ZIP ${second.zip} near ${city}. Check your address for plans.`;
  }
  if (types.includes('fiber') && types.includes('dsl')) {
    return `${brand} reports both fiber and DSL connections in parts of ${city}. These are different services: check the connection type available at your address rather than assuming every ${brand} plan uses fiber.`;
  }
  if (types.includes('fiber') && types.includes('fixed_wireless')) {
    return `${brand} reports both wired fiber and wireless internet networks in the ${city} area. Check which connection is offered at your address before comparing speeds and plans.`;
  }
  if (types.includes('cable') && types.includes('fiber')) {
    return `${brand} reports cable and fiber connections in the ${city} area. The exact service type and plans depend on your address.`;
  }
  const contrast=record.local_competitor_contrast;
  if (contrast && Number(contrast.overlapping_reported_zip_count) >= 2 && contrast.alternative_name) {
    const ownTypes=types.map(techName).join(' and ');
    const otherTypes=(contrast.alternative_technologies||[]).map(techName).join(' and ');
    return `${brand} reports ${ownTypes} connections in ${record.reported_zip_count} ZIP areas associated with ${city}. In ${contrast.overlapping_reported_zip_count} of those same ZIP areas, ${contrast.alternative_name} reports ${otherTypes} network service. Compare the connection types, but check your exact address; shared ZIP reporting does not establish that both networks serve one home.`;
  }
  return null;
}

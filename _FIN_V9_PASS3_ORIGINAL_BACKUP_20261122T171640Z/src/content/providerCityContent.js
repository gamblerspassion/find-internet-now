/** Source-backed local market interpretation, never a retail availability claim. */
const techName = t => ({fixed_wireless:"fixed wireless",dsl:"DSL",fiber:"fiber",cable:"cable",satellite:"satellite"})[t] || String(t).replace(/_/g," ");
const footprintText = p => Number(p)>0 && Number(p)<0.05 ? '<0.1%' : `${Number(p).toFixed(1)}%`;
export function localProviderAnswer(record) {
  if (!record) return null;
  const {brand_name:brand,city,local_zip_difference:change,technologies:types=[]} = record;
  if (change && Number(change.difference_points) >= 12 && change.higher_zip && change.lower_zip) {
    return `${brand}'s reported ${techName(change.technology)} network covers a larger share of reported locations in ZIP ${change.higher_zip} (${change.higher_pct}%) than in ZIP ${change.lower_zip} (${change.lower_pct}%) near ${city}. Start with the plans offered at your own address because options can vary across the city.`;
  }
  const localEvidence=record.local_coverage_examples || [];
  if (localEvidence.length >= 2) {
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

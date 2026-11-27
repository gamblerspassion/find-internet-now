/** Source-grounded copy for the smaller national page families.
 * No address qualification or current price is inferred from FCC records.
 * Never truncate sentences to reach an SEO description length.
 */
const VALID_ZIP = /^\d{5}$/;
const TOPICS = Object.freeze({
  FIBER_CABLE_ASYMMETRY: 'fiber and cable network reach',
  MULTI_FIBER_BRANDS: 'overlapping fiber network brands',
  FEWER_WIRED_CHOICES: 'limited wired-network choice',
  MULTI_TECH_NETWORK: 'multiple connection technologies',
  WITHIN_MARKET_TECH_PATCHWORK: 'the fiber-versus-cable network mix',
  WIRED_CONCENTRATION: 'competition among wired networks',
  CURRENT_NEIGHBOR_FIBER_GAP: 'fiber network differences between ZIPs',
  CURRENT_NEIGHBOR_CABLE_GAP: 'cable network differences between ZIPs',
  WIRELESS_ALTERNATIVE: 'fixed-wireless versus wired network options',
  DUAL_WIRED: 'overlapping wired network choices',
  V11_DOWNLOAD_COMPARISON: 'reported download-speed differences',
  V11_UPLOAD_COMPARISON: 'reported upload-speed differences',
  FIBER_CABLE_REPORTED_SPEED_GAP: 'reported fiber and cable speed ceilings',
  ADJACENT_FIBER_CONTRAST: 'fiber network differences between adjacent ZIPs'
});
const NAME_TECH = Object.freeze({fiber:'fiber',cable:'cable',dsl:'DSL',fixed_wireless:'fixed wireless',satellite:'satellite'});
const tech = s => NAME_TECH[s] || String(s || '').replaceAll('_',' ');
const finitePositive = n => Number.isFinite(Number(n)) && Number(n) > 0;
const complete = (options, fallback, max=160) => options.find(s=>s.length<=max) || fallback;

/** Pick two independent ZIP findings, preferring different editorial categories. */
export function stateEditorialEvidence(overview) {
  const findings=(overview?.marketIntelligence?.exampleLocalFindings || [])
    .filter(f=>VALID_ZIP.test(String(f?.zip || '')) && typeof f.category==='string' && TOPICS[f.category]);
  const a=findings[0];
  const b=a && (findings.find(f=>f.zip!==a.zip && f.category!==a.category) || findings.find(f=>f.zip!==a.zip));
  return a && b ? [{zip:a.zip,category:a.category,topic:TOPICS[a.category]},
    {zip:b.zip,category:b.category,topic:TOPICS[b.category]}] : [];
}

export function stateEvidenceIntro(overview) {
  if(!overview)return '';
  const place=overview.stateName || overview.state;
  const findings=stateEditorialEvidence(overview);
  if(findings.length===2) {
    const [a,b]=findings;
    return `Internet network research in ${place} identifies ${a.topic} in ZIP ${a.zip} and ${b.topic} in ZIP ${b.zip}. These FCC-reported patterns describe local networks, not guaranteed service at a home. Compare providers and check your address for plans.`;
  }
  return `Compare reported internet networks across ${(overview.zips||[]).length.toLocaleString('en-US')} ZIP areas in ${place}, then check your address for current options.`;
}
export function stateEvidenceMeta(overview) {
  if(!overview)return '';
  const place=overview.stateName||overview.state;
  const [a,b]=stateEditorialEvidence(overview);
  if(a && b) return complete([
    `Internet in ${place}: ${a.topic} in ZIP ${a.zip}; ${b.topic} in ZIP ${b.zip}. Compare local providers and check plans by address.`,
    `Internet in ${place}: compare FCC findings in ZIPs ${a.zip} and ${b.zip}, then check plans for your address.`
  ], `Internet in ${place}: compare networks and check your address.`);
  return `Compare reported internet networks across ${place} and check plans by address.`;
}

export function providerStateEvidenceMeta(record, area) {
  if(!record)return '';
  const brand=record.brand_name, place=area||record.state;
  const v=(record.within_city_variations||[]).find(v=>v.sample_status==='supported' && VALID_ZIP.test(String(v.higher_zip)) && VALID_ZIP.test(String(v.lower_zip)) && v.higher_zip!==v.lower_zip && finitePositive(v.difference_points));
  if(v) return complete([
    `${brand} ${tech(v.technology)} reports differ between ZIPs ${v.higher_zip} and ${v.lower_zip} near ${v.city}, ${place}. Compare local networks and check plans.`,
    `${brand} reports different ${tech(v.technology)} footprints in ZIPs ${v.higher_zip} and ${v.lower_zip} in ${place}. Check plans by address.`,
    `${brand} internet in ${place}: compare network reports in ZIPs ${v.higher_zip} and ${v.lower_zip}. Check plans by address.`
  ], `${brand} internet in ${place}: compare local network reports and check plans.`);
  const regional=record.multi_city_source_evidence||[];
  if(regional.length>=2 && regional[0].city_slug!==regional[1].city_slug)
    return complete([
      `${brand} internet in ${place}: FCC network examples from ${regional[0].city} (ZIP ${regional[0].zip}) and ${regional[1].city} (ZIP ${regional[1].zip}). Check plans by address.`,
      `${brand} network reports differ across ${place}; compare ZIPs ${regional[0].zip} and ${regional[1].zip} before checking service.`
    ], `${brand} internet in ${place}: compare local networks and check plans.`);
  const overlap=record.multi_city_overlap_evidence||[];
  if(overlap.length>=2) return complete([
    `${brand} network reports overlap with other providers in ZIPs ${overlap[0].example_zip} and ${overlap[1].example_zip} in ${place}. Compare by address.`,
    `${brand} internet in ${place}: compare local network reports and check plans by address.`
  ], `${brand} internet in ${place}: check plans by address.`);
  return complete([
    `${brand} reports ${record.technologies.slice(0,2).map(tech).join(' and ')} networks across ${record.reported_zip_count} ZIP areas in ${place}. Check plans by address.`,
    `${brand} internet in ${place}: explore reported ZIP networks and check plans by address.`
  ], `${brand} internet in ${place}: check plans by address.`);
}
export function providerStateEvidenceIntro(record, area) {
  if(!record)return '';
  const v=(record.within_city_variations||[]).find(v=>v.sample_status==='supported');
  if(v && VALID_ZIP.test(String(v.higher_zip)) && VALID_ZIP.test(String(v.lower_zip)))
    return `FCC records associate ${record.brand_name} with ${record.city_count} city areas in ${area}. For example, its reported ${tech(v.technology)} footprint varies between ZIPs ${v.higher_zip} and ${v.lower_zip} near ${v.city}. Compare available plan examples and check your service address.`;
  const regional=record.multi_city_source_evidence||[];
  if(regional.length>=2 && regional[0].city_slug!==regional[1].city_slug)
    return `FCC network records associate ${record.brand_name} with ${record.reported_zip_count} ZIP areas in ${area}. For a closer comparison, examine ${regional[0].city} (ZIP ${regional[0].zip}) and ${regional[1].city} (ZIP ${regional[1].zip}). These are reported network footprints, not address-level service confirmations.`;
  const overlap=record.multi_city_overlap_evidence||[];
  if(overlap.length>=2)
    return `FCC records associate ${record.brand_name} with ${record.city_count} city areas in ${area}. In ${overlap[0].city} and ${overlap[1].city}, multiple consumer networks report overlapping ZIP footprints. Compare the local options before checking an address.`;
  return `FCC network records associate ${record.brand_name} with ${record.reported_zip_count} ZIP areas and ${record.city_count} city areas in ${area}. Compare connection types and check plans for your address.`;
}

export function providerEvidenceMeta(profile, fullMarket, providerInsight) {
  if(!profile)return '';
  const n=fullMarket?.zips?.length ?? profile.marketZipCount ?? 0;
  const states=Object.keys(fullMarket?.states || {}).length;
  const t=Object.entries(providerInsight?.technology_zip_counts || {})
    .filter(([,count])=>Number(count)>0).sort((a,b)=>b[1]-a[1]).map(([technology])=>tech(technology));
  const kinds=t.slice(0,2).join(' and ');
  return complete([
    `FCC records show ${profile.name} ${kinds} networks across ${n.toLocaleString('en-US')} ZIP areas in ${states} states or territories. Compare plans by address.`,
    `${profile.name} has network reports in ${n.toLocaleString('en-US')} ZIP areas across ${states} states or territories. Compare plans by address.`,
    `Explore ${profile.name} internet network reports, connection types and plan examples. Check your address.`
  ], `${profile.name} internet: compare network reports and check plans by address.`);
}

export function comparisonEvidenceMeta(a,b,sharedCount) {
  if(!a || !b)return '';
  const n=Number(sharedCount);
  if(Number.isFinite(n) && n>=0) return complete([
    `${a.name} and ${b.name} report networks in ${n.toLocaleString('en-US')} shared ZIP areas. Compare advertised plan examples, speeds and connection types by address.`,
    `${a.name} vs ${b.name}: ${n.toLocaleString('en-US')} shared ZIP areas. Compare plan examples and check your address.`
  ], `${a.name} vs ${b.name}: compare plans, connection types and local options.`);
  return `${a.name} vs ${b.name}: compare internet plans and check your address.`;
}

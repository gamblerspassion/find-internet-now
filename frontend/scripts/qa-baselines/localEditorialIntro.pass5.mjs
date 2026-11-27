/** Evidence-led location copy for ZIP/city/state pages.
 * Consumes existing national market data; no per-ZIP text files or invented plans.
 * Never assumes an FCC-reported ZIP footprint means a home is qualified.
 */
const percent = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100
  ? `${Number(n.toFixed(1))}%` : null;
const speed = n => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 100000
  ? `${Math.round(n).toLocaleString('en-US')} Mbps` : null;
const label = value => typeof value === 'string' && value.trim() && !/^\d{7,}$/.test(value.trim())
  ? value.trim() : null;
const techLabel = value => ({fiber:'fiber',cable:'cable',dsl:'DSL',fixed_wireless:'fixed wireless',satellite:'satellite'})[value] || String(value || '').replace(/_/g,' ');
const phrase = (market) => {
  const city = label(market.city) || label(market.areaLabel) || label(market.source?.hero?.city);
  return city && city !== market.zip ? `${city} ZIP ${market.zip}` : `ZIP ${market.zip}`;
};
function rawFinding(market, choice) {
  const findings = market.source?.findings || [];
  const matching = choice?.lead_id ? findings.find(f=>f.finding_id === choice.lead_id) : null;
  return matching || findings.find(f=>f?.measurements && f?.evidence_refs?.length && f?.category) || null;
}
function findingsLead(f, market) {
  const x=f?.measurements || {}, cat=f?.category, where=phrase(market),
    a=percent(x.zip_pct), b=percent(x.neighbor_pct);
  if ((cat==='CURRENT_NEIGHBOR_FIBER_GAP' || cat==='CURRENT_NEIGHBOR_CABLE_GAP') && a && b && /^\d{5}$/.test(String(x.neighbor_zip||''))) {
    const t=cat.includes('FIBER')?'fiber':'cable';
    return `The leading reported ${t} network covers ${a} of this ZIP-area source in ${where}, compared with ${b} in bordering ZIP ${x.neighbor_zip}.`;
  }
  if (cat==='FIBER_CABLE_ASYMMETRY' && percent(x.fiber_pct) && percent(x.cable_pct)) {
    return `In ${where}, the strongest reported fiber footprint is ${percent(x.fiber_pct)}, compared with ${percent(x.cable_pct)} for cable.`;
  }
  if (cat==='DUAL_WIRED' && percent(x.pct_a) && percent(x.pct_b) && label(x.network_a) && label(x.network_b)) {
    return `FCC records in ${where} show ${label(x.network_a)} (${techLabel(x.technology_a)}) at a ${percent(x.pct_a)} ZIP-area footprint and ${label(x.network_b)} (${techLabel(x.technology_b)}) at ${percent(x.pct_b)}.`;
  }
  if (cat==='WIRELESS_ALTERNATIVE' && percent(x.fwa_pct) && percent(x.strongest_wired_pct)) {
    return `In ${where}, the leading reported fixed-wireless footprint is ${percent(x.fwa_pct)}, while the strongest wired footprint is ${percent(x.strongest_wired_pct)}.`;
  }
  if (cat==='WIRED_CONCENTRATION' && percent(x.top_pct) && percent(x.runner_up_pct)) {
    return `In ${where}, the leading wired network reports a ${percent(x.top_pct)} ZIP-area footprint; the next-largest independent wired network reports ${percent(x.runner_up_pct)}.`;
  }
  if (cat==='V11_DOWNLOAD_COMPARISON' && speed(x.mbps_a) && speed(x.mbps_b) && label(x.network_a) && label(x.network_b)) {
    return `Reported download-speed ceilings in ${where} differ between ${label(x.network_a)} (${speed(x.mbps_a)}) and ${label(x.network_b)} (${speed(x.mbps_b)}).`;
  }
  if (cat==='V11_UPLOAD_COMPARISON' && speed(x.upload_a) && speed(x.upload_b) && label(x.network_a) && label(x.network_b)) {
    return `The reported upload-speed ceilings in ${where} differ between ${label(x.network_a)} (${speed(x.upload_a)}) and ${label(x.network_b)} (${speed(x.upload_b)}).`;
  }
  if (cat==='FIBER_CABLE_REPORTED_SPEED_GAP' && speed(x.fiber_mbps) && speed(x.cable_mbps)) {
    return `The local FCC speed records for ${where} report ${speed(x.fiber_mbps)} for fiber and ${speed(x.cable_mbps)} for cable at the network level.`;
  }
  if (cat==='ADJACENT_FIBER_CONTRAST' && percent(x.zip_fiber_pct) && percent(x.neighbor_avg_pct)) {
    return `The leading fiber network in ${where} reports a ${percent(x.zip_fiber_pct)} footprint, versus ${percent(x.neighbor_avg_pct)} across the sampled bordering ZIPs.`;
  }
  return null;
}
function networkLead(market) {
  const raw=market.source?.networks || [];
  // Lead with familiar residential networks when the FCC file includes both
  // consumer brands and enterprise-only operators in the same ZIP.
  const consumer=/^(spectrum|xfinity|comcast|frontier|brightspeed|kinetic|windstream|att|at&t|optimum|altice|altafiber|metronet|t-mobile|tmobile|verizon|breezeline|astound|cox|ziply|centurylink|google fiber|wow|mediacom|buckeye|fidium)$/i;
  // Select unlike wired technologies when possible; avoid treating fixed wireless as fiber.
  const entries=raw.map(n=>({name:label(n.reporter)||label(n.provider_name),operator:label(n.operator_key),tech:n.technology,pct:percent(n.reported_footprint_pct ?? n.coverage_pct)}))
    .filter(n=>n.name && n.pct && ['fiber','cable','dsl','fixed_wireless'].includes(n.tech));
  const consumerRows=entries.filter(n=>consumer.test(n.operator||'') || consumer.test(n.name||''));
  const considered=consumerRows.length ? consumerRows : entries;
  const wired=considered.filter(n=>['fiber','cable','dsl'].includes(n.tech));
  const first=wired[0]||considered[0];
  if (!first) return null;
  const second=wired.find(n=>n.name!==first.name && n.tech!==first.tech) || wired.find(n=>n.name!==first.name);
  if (second) return `Network reports for ${phrase(market)} include ${first.name} ${techLabel(first.tech)} (${first.pct} reported ZIP footprint) and ${second.name} ${techLabel(second.tech)} (${second.pct}).`;
  return `In ${phrase(market)}, ${first.name} reports ${techLabel(first.tech)} coverage across ${first.pct} of the FCC ZIP-area location source.`;
}
/** Two short, useful sentences, driven by substantive measurements rather than ZIP-ID substitutions. */
export function zipLocalIntro(market, editorialDecision = null) {
  if (!market?.zip) return '';
  if (market.dataStatus !== 'DIRECT') return market.research?.summary || `Explore internet options in ZIP ${market.zip} and request a service check for your address.`;
  const lead = findingsLead(rawFinding(market, editorialDecision), market) || networkLead(market);
  if (!lead) return market.research?.summary || `Compare reported internet networks near ZIP ${market.zip}.`;
  return `${lead} Compare the local options and request a plan for your address.`;
}
/** Short search snippet (not an artificial keyword list). */
export function zipLocalMeta(market, editorialDecision = null) {
  const intro=zipLocalIntro(market,editorialDecision);
  const firstSentence=intro.match(/^.*?\.(?=\s|$)/)?.[0] || intro;
  const scoped=firstSentence.length<=147 ? firstSentence : '';
  return scoped ? `${scoped} Compare internet plans.` : `Compare internet providers, connection types and local network reports in ZIP ${market?.zip || ''}. Request internet options for your address.`;
}
export function areaLocalIntro(overview, kind='city') {
  const city=overview?.city, state=overview?.stateName || overview?.state;
  if (!overview) return '';
  const n=overview.zips?.length||0;
  const contrast=overview.geo18Comparison;
  if (kind==='city' && contrast && /^\d{5}$/.test(String(contrast.higher_zip||'')) && /^\d{5}$/.test(String(contrast.lower_zip||'')) && percent(contrast.higher_pct) && percent(contrast.lower_pct)) {
    return `Internet options differ across ${city}, ${state}: the leading reported fiber footprint is ${percent(contrast.higher_pct)} in ZIP ${contrast.higher_zip}, compared with ${percent(contrast.lower_pct)} in ZIP ${contrast.lower_zip}. Compare plans using your address.`;
  }
  if (kind==='city' && overview.cityLocalChoice) {
    const c=overview.cityLocalChoice, low=c.lower, high=c.higher;
    if (c.kind==='wired_choice_count')
      return `In ${city}, ${state}, internet choices differ across nearby ZIP areas: ZIP ${low.zip} has ${low.value} reported wired network${low.value===1?'':'s'}, compared with ${high.value} in ZIP ${high.zip}. Check plans for your address.`;
    return `Local ${c.metric} coverage differs across ${city}, ${state}: ${percent(low.value)} in ZIP ${low.zip}, compared with ${percent(high.value)} in ZIP ${high.zip}. Compare available plans for your address.`;
  }
  if (kind==='city' && overview.cityNetworkComparison) {
    const c=overview.cityNetworkComparison;
    const z=(c.example_shared_zips||[]).filter(v=>/^\d{5}$/.test(String(v))).slice(0,2);
    const count=Number(c.shared_reported_zip_count);
    if (c.a_name && c.b_name && c.a_id!==c.b_id && Number.isInteger(count) && count>=2 && c.source_period) {
      const examples=z.length===2 ? `, including ZIPs ${z[0]} and ${z[1]}` : '';
      return `In ${city}, ${state}, ${c.a_name} and ${c.b_name} both report internet networks across ${count} of the same local ZIP areas${examples}. Check your address to compare the plans actually offered at your home.`;
    }
  }
  if (kind==='city' && n) {
    const tech=[...new Set((overview.networkRollup||[]).flatMap(r=>r.technologies||[]))].filter(t=>['fiber','cable','fixed_wireless','dsl'].includes(t));
    return `${city}, ${state} has ${n} ZIP areas in our internet comparison directory${tech.length ? `, with reported ${tech.slice(0,3).map(techLabel).join(', ')} network options` : ''}. Search your address to compare available plans.`;
  }
  const cityCount=overview.cities?.length||0;
  return `Explore broadband options across ${state}, including ${n.toLocaleString('en-US')} ZIP areas${cityCount?` and ${cityCount.toLocaleString('en-US')} city listings`:''}. Compare reported local networks and request internet plans for your address.`;
}

/** Search snippet with complete, concise facts rather than arbitrary truncation. */
export function areaLocalMeta(overview, kind='city') {
  if(!overview)return '';
  const name=kind==='city'?`${overview.city}, ${overview.stateName||overview.state}`:(overview.stateName||overview.state);
  const n=overview.zips?.length||0;
  const delta=overview.geo18Comparison;
  if(kind==='city' && delta && percent(delta.higher_pct) && percent(delta.lower_pct)) {
    const detailed=`Internet providers in ${name}: reported fiber footprints vary from ${percent(delta.lower_pct)} to ${percent(delta.higher_pct)} across local ZIPs. Compare plans by address.`;
    if(detailed.length<=160) return detailed;
    return `Fiber network reach varies from ${percent(delta.lower_pct)} to ${percent(delta.higher_pct)} across ZIP areas near ${name}. Check plans by address.`;
  }
  const comparison=kind==='city' && overview.cityNetworkComparison;
  if(comparison && comparison.a_name && comparison.b_name && Number(comparison.shared_reported_zip_count)>=2)
    return `${comparison.a_name} and ${comparison.b_name} report internet networks in ${name}. Compare local connection options and check plans by address.`;
  return `Compare internet providers in ${name} across ${n.toLocaleString('en-US')} ZIP areas. Explore available connection types and request plans for your address.`;
}


/** Complete, concise SEO snippet from facts actually present in the provider-city record. */
export function localProviderMetaDescription(record) {
  if (!record) return '';
  const {brand_name:brand,city,state,technologies:types=[]}=record;
  const place=`${city}, ${state}`;
  const change=record.local_zip_difference;
  let first='';
  if(change && /^\d{5}$/.test(String(change.higher_zip)) && /^\d{5}$/.test(String(change.lower_zip))) {
    first=`${brand} ${techLabel(change.technology)} coverage varies between ZIPs ${change.higher_zip} and ${change.lower_zip} near ${place}.`;
  } else if(record.local_competitor_contrast?.alternative_name) {
    first=`Compare ${brand} with ${record.local_competitor_contrast.alternative_name} in ${place}.`;
  } else if(types.length>1) {
    first=`Compare ${brand} ${types.slice(0,2).map(techLabel).join(' and ')} connections in ${place}.`;
  } else {
    first=`Explore ${brand} internet networks in ${place}.`;
  }
  const extra=' Check plans by address.';
  // Never cut a word or sentence. Avoid losing provider/city context on long names.
  const result=first+extra;
  if (result.length<=160) return result;
  const short=`Check ${brand} internet service in ${place}.`;
  if (short.length+extra.length<=160) return short+extra;
  return `Check internet options by address in ${place}.`;
}

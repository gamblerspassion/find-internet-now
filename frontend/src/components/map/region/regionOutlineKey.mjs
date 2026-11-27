/** Distinct identity for SIGNAL's active overlay. Do not cache two named areas
 * (or two ZIP selections) under the same parent-city key. */
export function regionOutlineKey(region) {
  if (!region) return '';
  const {kind,geoid,feature,zips,state,city}=region;
  if (kind === 'neighborhood' || kind === 'zip-context') {
    const p=feature?.properties || {};
    return [kind,p.state || state || '',p.parent_city_slug || city || '',
      p.area_slug || p.slug || p.zip || p.geoid || '',
      p.source_record_id || p.source_feature_id || '',p.source_authority || ''].join(':');
  }
  if (kind === 'zcta-list') return `${kind}:${Array.isArray(zips) ? zips.join(',') : ''}`;
  return `${kind}:${geoid || `${state || ''}:${city || ''}`}`;
}

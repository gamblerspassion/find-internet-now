/** Link only to SEO-approved local routes from the publication-derived metadata.
 * All three destinations exist; missing classification fails safe to the
 * established provider overview instead of promoting an unapproved URL. */
export function providerStateCityLink(state, citySlug, brand, approvedKind) {
  const st=String(state || '').toLowerCase(), slug=String(citySlug||'');
  if(approvedKind==='local_provider')return {
    href:`/internet/${st}/${slug}/${brand}`, kind:'approved-provider-city', label:'Local provider report'
  };
  if(approvedKind==='city_overview')return {
    href:`/internet/${st}/${slug}`, kind:'approved-city', label:'Compare networks in this city'
  };
  return {href:`/providers/${brand}`, kind:'provider-overview',label:'Provider overview · check local address'};
}

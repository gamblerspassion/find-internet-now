/** Verified postal alias: the Ventura postal-only route is not a second
 * residential city destination. Preserve original child URLs and ZIP scope. */
export const canonicalLocalParent=path=>path==='/internet/ca/ventura'?'/internet/ca/san-buenaventura-ventura':path;
export const directoryParentSlugs=(state,slug)=>state==='CA'&&slug==='san-buenaventura-ventura'?[slug,'ventura']:[slug];

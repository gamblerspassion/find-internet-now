/** A release ledger describes recorded authorization, not observed deployment/indexing. */
export function ledgerRouteRows(manifest,release=null){
 const eligible=new Set(manifest.sourceReviewEligiblePaths),approved=new Set(release?.paths||[]),routes={};
 if(approved.size!==(release?.paths?.length||0)||[...approved].some(p=>!eligible.has(p)))throw Error('Ledger approval exceeds source eligibility');
 for(const [family,paths] of Object.entries(manifest.familyPaths))for(const route of paths){
  if(Object.hasOwn(routes,route))throw Error('Duplicate route '+route);
  const authorized=approved.has(route);
  routes[route]={family,sourceQualified:eligible.has(route),reason:eligible.has(route)?'CURRENT_SOURCE_EVIDENCE':manifest.lookupOnlyReasons?.[route]||'CURRENT_SOURCE_REVIEW_HOLD',rendered:authorized?'APPROVAL_RECORDED':'NOT_VERIFIED',editorial:authorized?'APPROVAL_RECORDED':'NOT_APPROVED',publicApproved:authorized};
 }
 if(Object.keys(routes).length!==manifest.candidatePaths.length||manifest.candidatePaths.some(p=>!Object.hasOwn(routes,p)))throw Error('Ledger inventory mismatch');
 return routes;
}

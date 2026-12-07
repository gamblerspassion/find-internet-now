/** Source-verified overlapping identities; preserve every route and research record.
 * The preferred mapped or standalone page is the sole public index candidate.
 * Not a redirect map. No effect on ZIP search or shopping.
 * Evidence: audit/FIN_PHASE1_GEOGRAPHIC_IDENTITY_REVIEW_2026-12-06.md.
 */
export const VERIFIED_GEOGRAPHIC_ALTERNATES=Object.freeze({
  "/internet/ca/los-angeles/areas/baldwin-hillscrenshaw": "/internet/ca/los-angeles/areas/baldwin-hills-crenshaw",
  "/internet/wa/spokane/areas/brownes-addition": "/internet/wa/spokane/areas/browne-s-addition",
  "/internet/la/metairie/areas/bridge-city": "/internet/la/bridge-city",
  "/internet/md/baltimore/areas/gwynns-fallsleakin-park": "/internet/md/baltimore/areas/gwynns-falls-leakin-park",
  "/internet/md/baltimore/areas/middle-branchreedbird-parks": "/internet/md/baltimore/areas/middle-branch-reedbird-parks",
  "/internet/tx/houston/areas/northsidenorthline": "/internet/tx/houston/areas/northside-northline",
  "/internet/md/baltimore/areas/ridgelys-delight": "/internet/md/baltimore/areas/ridgely-s-delight"
});
export const isVerifiedGeographicAlternate=route=>Object.hasOwn(VERIFIED_GEOGRAPHIC_ALTERNATES,route);
export function canonicalLaunchPaths(sourceQualified){
 const source=new Set(sourceQualified);
 for(const [alternate,preferred] of Object.entries(VERIFIED_GEOGRAPHIC_ALTERNATES)){
  if(!source.has(alternate)||!source.has(preferred)||alternate===preferred||isVerifiedGeographicAlternate(preferred))throw Error('Geographic alternate evidence must be reconciled with current inventory: '+alternate);
 }
 return sourceQualified.filter(p=>!isVerifiedGeographicAlternate(p));
}

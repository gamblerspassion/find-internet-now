import { PARTNER_PROGRAMS } from "../data/commercial/partnerCatalog.mjs";

/** The first section is driven by actual configured shopping programs.
 * Directory entries without a consumer profile never become generated pages.
 */
export function featuredDirectoryProviders(providers = []) {
  const brandRank = new Map();
  for (const program of PARTNER_PROGRAMS) {
    if (!program.brandId || !program.checkout) continue;
    // Search-featured programs are ordered first; other supported brands remain
    // eligible for the directory, without implying they are featured in search.
    const rank = program.featuredInSearch && Number.isInteger(program.rank)
      ? program.rank : 1000;
    brandRank.set(program.brandId, Math.min(brandRank.get(program.brandId) ?? Infinity, rank));
  }
  return providers.filter(p => p.profileId && brandRank.has(p.profileId))
    .sort((a,b) => (brandRank.get(a.profileId) - brandRank.get(b.profileId)) || a.name.localeCompare(b.name));
}

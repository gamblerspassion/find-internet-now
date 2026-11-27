/** Short shopper-facing reasons drawn only from the current ZIP's provider records.
 * A reported network footprint is not an address-level orderability claim.
 */
const TECH_NAMES = Object.freeze({
  fiber: 'Fiber internet',
  cable: 'Cable internet',
  fixed_wireless: 'Wireless home internet',
  dsl: 'DSL internet',
  satellite: 'Satellite internet',
  other: 'Internet',
});

export function providerLocalReason(option) {
  const networks = Array.isArray(option?.networks) ? option.networks : [];
  const valid = networks.filter(n => Number.isFinite(n?.reportedCoveragePct)
    && n.reportedCoveragePct >= 0 && n.reportedCoveragePct <= 100);
  const strongest = valid.reduce((best, n) =>
    !best || n.reportedCoveragePct > best.reportedCoveragePct ? n : best, null);
  const tech = strongest?.technology || option?.technologies?.[0] || 'other';
  const name = TECH_NAMES[tech] || TECH_NAMES.other;
  if (strongest && strongest.reportedCoveragePct > 0) {
    const reach = Number(strongest.reportedCoveragePct.toFixed(1));
    return `${name} reported in ${reach}% of this ZIP's service locations.`;
  }
  if (option?.partnerCandidate || option?.offer?.plans?.length) {
    return `${name} plans to explore for your address.`;
  }
  return `${name} network to explore in your area.`;
}

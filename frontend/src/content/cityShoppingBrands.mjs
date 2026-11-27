/**
 * Source-grounded shopping choices for city hubs.
 *
 * Approved provider-city pages remain the preferred destinations. Where a
 * city has no approved provider-city child, reported consumer-brand records
 * may still be useful on the CITY shopping page. They must link to the
 * existing provider overview rather than creating/indexing a thin URL.
 *
 * `scopedBrands` is already filtered by the territory visibility layer.
 */
import { isProviderCityIndexEligible } from '../seo/indexEligibility.js';

export function selectCityShoppingBrands(scopedBrands = {}) {
  const records = Object.values(scopedBrands || {}).filter(r =>
    r && typeof r.brand_id === 'string' && /^[a-z0-9-]+$/.test(r.brand_id) && !/^\d+$/.test(r.brand_id) &&
    typeof r.brand_name === 'string' && r.brand_name.trim() &&
    Array.isArray(r.operator_ids) && r.operator_ids.length > 0 &&
    Array.isArray(r.reported_zips) && r.reported_zips.some(z => /^\d{5}$/.test(String(z))) &&
    Array.isArray(r.technologies) && r.technologies.some(t => ['fiber','cable','dsl','fixed_wireless'].includes(t))
  );
  // A city shopping hub is not the same thing as a directory of approved
  // provider-city SEO articles. Show all source-backed shopping candidates,
  // including providers that do not have sufficient unique evidence for a
  // separately indexed article. The destination is decided per provider.
  const approved = records.filter(isProviderCityIndexEligible);
  // Only admit the documented limited-local-uniqueness reason for otherwise
  // unapproved source candidates. Do not promote arbitrary FCC identities,
  // satellite-only brands or one-ZIP limited-evidence records.
  const reported = records.filter(r => isProviderCityIndexEligible(r) ||
    r.index_candidate === true ||
    (r.index_candidate === false && r.index_reason === 'limited_or_overlapping_local_evidence' &&
      new Set(r.reported_zips).size >= 2));
  // Retain the established mode values so existing city analytics stay stable.
  // On mixed city hubs, some brands link locally and others to provider overviews.
  return reported.length ? { brands: reported, mode: approved.length ? 'approved_local' : 'reported_only' }
    : { brands: [], mode: 'none' };
}

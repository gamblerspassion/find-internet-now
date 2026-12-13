import { getProgramByName, getProgramById } from './partnerCatalog.mjs';
export function commercialTechnology(t) {
  const v = String(t || '').toLowerCase().trim();
  if (v.includes('fib') || v === '50') return 'fiber';
  if (v.includes('dsl') || v.includes('copper') || v === '10') return 'dsl';
  if (v.includes('cable') || v === '40') return 'cable';
  if (v.includes('wireless') || ['70','71','72','5g'].includes(v)) return 'fixed_wireless';
  if (v.includes('sat') || ['60','61'].includes(v)) return 'satellite';
  return '';
}
export const isDsl = t => commercialTechnology(t) === 'dsl';
const techOrder = {fiber:0,cable:1,dsl:2,fixed_wireless:3,satellite:4};
export const technologyPriority = t => techOrder[commercialTechnology(t)] ?? 99;
export function paidProgramInScope(program,state) {
  // Owner authorization updated 2026-11-29: Xfinity's entire reported service footprint.
  // Geographic authorization is not address qualification; positive area evidence is still required.
  return Boolean(program?.featuredInSearch);
}
export function candidateRank(program, row = {}) {
  if (!program) return 1000;
  if (!isDsl(row.technology)) return program.rank ?? 1000;
  // Rank values are public merchandising positions, not commission amounts.
  // Unknown Brightspeed tier is low priority. Frontier HSI stays below Starlink.
  if (program.id === 'kinetic') return program.rank;
  if (program.id === 'brightspeed') return row.rank === program.rank ? program.rank : 12.2;
  if (program.id === 'frontier') return 12.3;
  return 12.5;
}
/** Expand only Xfinity, using positive, direct, wired evidence in an already loaded local market.
 * Callers must supply non-fixture DIRECT network rows (or their compact state-index projection).
 * No additional network requests, prices, address qualification or rank changes.
 */
export function expandXfinityFootprint(candidates = [], networks = []) {
  const program = getProgramById('xfinity');
  if (!program?.featuredInSearch) return candidates;
  const positive = n => (typeof n === 'number' && Number.isFinite(n) && n > 0);
  const matches = networks.filter(n =>
    (n.providerId ?? n.id) === 'xfinity' &&
    ['fiber','cable'].includes(commercialTechnology(n.technology)) &&
    (positive(n.reportedCoveragePct ?? n.reach) || positive(n.locationCount))
  );
  if (!matches.length) return candidates;
  const prior = candidates.find(c => getProgramByName(c?.provider)?.id === program.id);
  if (prior?.status === 'area_candidate' && prior.address_qualified === false &&
      prior.rank === program.rank && matches.some(n => commercialTechnology(n.technology) === commercialTechnology(prior.technology))) return candidates;
  const best = [...matches].sort((a,b) =>
    (b.reportedCoveragePct ?? b.reach ?? 0) - (a.reportedCoveragePct ?? a.reach ?? 0) ||
    Number(commercialTechnology(b.technology) === 'cable') - Number(commercialTechnology(a.technology) === 'cable')
  )[0];
  const added = { provider:program.name, provider_id:program.brandId,
    technology:commercialTechnology(best.technology), rank:program.rank, status:'area_candidate',
    address_qualified:false, order_href:null,
    source_basis:'Owner-authorized national Xfinity footprint (2026-11-29); direct positive FCC wired area evidence; address request only' };
  const out = candidates.filter(c => getProgramByName(c?.provider)?.id !== program.id);
  const next = out.findIndex(c => candidateRank(getProgramByName(c.provider),c) > program.rank);
  out.splice(next < 0 ? out.length : next,0,added);
  return out;
}
export function mergeZipCommercialCandidates(base = [], change = {}, state = '') {
  const excluded = new Set(change?.exclude || []);
  const byProgram = new Map();
  for (const row of [...base,...(change?.upsert || [])]) {
    const program = getProgramByName(row?.provider);
    if (!paidProgramInScope(program,state) || excluded.has(row.provider)) continue;
    if (row.address_qualified !== false) continue;
    const old = byProgram.get(program.id);
    // The later explicit all-speed source supersedes the legacy row, while its
    // own per-ZIP producer always chooses fiber first where both are reported.
    const normalized = {...row, technology:commercialTechnology(row.technology), rank:candidateRank(program,row)};
    byProgram.set(program.id, normalized);
  }
  return [...byProgram.values()].sort((a,b)=>a.rank-b.rank || a.provider.localeCompare(b.provider));
}
export function mergeCityCommercialEvidence(base = {}, update = {}, state = '') {
  const output = {};
  // Overlay ZIP sets supersede overlapping legacy rows, not unrelated new ZIPs.
  for (const brand of new Set([...Object.keys(base || {}),...Object.keys(update || {})])) {
    const add = Array.isArray(update?.[brand]) ? update[brand] : [];
    const touched = new Map();
    for (const r of add) {
      const z = touched.get(r.programId) || new Set();
      for (const zip of r.zips || []) z.add(String(zip));
      touched.set(r.programId,z);
    }
    const old = (base?.[brand] || []).map(r=>({...r,zips:(r.zips || []).filter(z=>!touched.get(r.programId)?.has(String(z)))}));
    const rows = [...old,...add].filter(r=>r.zips?.length && paidProgramInScope(getProgramById(r.programId),state));
    if (rows.length) output[brand] = rows;
  }
  return output;
}

/** Promote Viasat only on positive, direct satellite evidence for its own identity. */
export function expandViasatFootprint(candidates = [], networks = []) {
  const program = getProgramById('viasat');
  if (!program?.featuredInSearch) return candidates;
  const positive = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
  const found = networks.some(n => (n.providerId ?? n.id) === program.brandId && commercialTechnology(n.technology) === 'satellite' && (positive(n.reportedCoveragePct ?? n.reach) || positive(n.locationCount)));
  if (!found) return candidates;
  const prior = candidates.find(c => getProgramByName(c.provider)?.id === program.id);
  if (prior?.status === 'territory_review_required') return candidates;
  const added = { provider:program.name, provider_id:program.brandId, technology:'satellite', rank:program.rank, status:'area_candidate', address_qualified:false, order_href:null, source_basis:'Owner-authorized Viasat partner; positive direct FCC satellite area evidence; address request only' };
  return [...candidates.filter(c => getProgramByName(c.provider)?.id !== program.id),added].sort((a,b)=>candidateRank(getProgramByName(a.provider),a)-candidateRank(getProgramByName(b.provider),b));
}

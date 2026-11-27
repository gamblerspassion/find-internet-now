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
  return Boolean(program?.featuredInSearch && (program.id !== 'xfinity' || ['OH','IN'].includes(String(state || '').toUpperCase())));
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

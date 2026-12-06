/** State AreaView consumes registry entries only for its networkRollup.
 * Keep complete records for every listed operator, including hidden/disclosed rows.
 * Never alter the underlying registry, network order, prices or coverage.
 */
export function projectStateRegistry(overview,registry){
 const ids=new Set((overview?.networkRollup||[]).map(row=>row.providerId));
 return Object.fromEntries(Object.entries(registry).filter(([id])=>ids.has(id)));
}

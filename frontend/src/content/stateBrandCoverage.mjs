/** Exact unique ZIP identities, not max(operator counts) or a sum of them.
 * Source: national provider-to-ZIP index, intersected with the state overview's
 * ZIP identities. The resulting count is reported network reach, not service. */
export function stateBrandZipCounts(stateOverview, consumerBrands, providerIndex) {
  const stateZips=new Set((stateOverview?.zips||[]).map(row=>String(row.zip).padStart(5,'0')));
  const entries=Object.entries(consumerBrands||{}).map(([id,brand])=>{
    const unique=new Set();
    for(const operator of brand.operator_ids||[])
      for(const zip of providerIndex?.providers?.[operator]?.zips||[]) {
        if(stateZips.has(String(zip).padStart(5,'0')))unique.add(String(zip).padStart(5,'0'));
      }
    return [id,unique.size];
  });
  return Object.fromEntries(entries);
}

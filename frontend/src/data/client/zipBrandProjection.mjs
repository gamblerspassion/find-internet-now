/** The ZIP UI uses brand names and the local operator -> brand join only.
 * Keep every brand name (including explicit search context), preserve iteration
 * order and every matching operator, omit unrelated national operator IDs.
 * The national registry and research remain unchanged. */
export function projectZipConsumerBrands(brands={},networks=[]){
 const ids=new Set(networks.map(n=>n.providerId));
 return Object.fromEntries(Object.entries(brands||{}).map(([id,brand])=>[id,{...brand,operator_ids:(brand.operator_ids||[]).filter(op=>ids.has(op))}]));
}

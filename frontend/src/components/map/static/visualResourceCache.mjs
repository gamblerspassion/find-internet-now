/** Bounded browser-session cache for public vector imagery. Pending work is shared;
 * rejected requests are never retained. A stale page cannot alter another map's frame. */
export function createVisualResourceCache({maxEntries=32,maxWeight=16*1024*1024,ttlMs=10*60*1000,now=Date.now}={}) {
 const ready=new Map(),pending=new Map();let weight=0;
 const forget=key=>{const old=ready.get(key);if(old){weight-=old.weight;ready.delete(key);}};
 function get(key,load){
  const hit=ready.get(key);if(hit){if(hit.expires>now()){ready.delete(key);ready.set(key,hit);return Promise.resolve(hit.value);}forget(key);}
  if(pending.has(key))return pending.get(key);
  const promise=Promise.resolve().then(load).then(({value,weight:cost=1})=>{
   if(pending.get(key)===promise&&Number.isFinite(cost)&&cost>=0&&cost<=maxWeight){
    forget(key);ready.set(key,{value,weight:cost,expires:now()+ttlMs});weight+=cost;
    while(ready.size>maxEntries||weight>maxWeight)forget(ready.keys().next().value);
   }
   return value;
  }).finally(()=>{if(pending.get(key)===promise)pending.delete(key);});
  pending.set(key,promise);return promise;
 }
 return {get,clear(){ready.clear();pending.clear();weight=0;},stats:()=>({entries:ready.size,pending:pending.size,weight})};
}

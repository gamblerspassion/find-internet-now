/** Browser consumer of the versioned public map/shopping record. Never exposes private program data. */
export class SignalMarketClient {
 constructor(base='/signal/data/signal/markets/',{fetchImpl=globalThis.fetch,cacheSize=12}={}){
  this.base=base.endsWith('/')?base:base+'/'; this.fetchImpl=fetchImpl;
  this.cacheSize=cacheSize; this.cache=new Map();this.pending=new Map();
 }
 async loadZip(value){
  const zip=String(value??'').trim(); if(!/^\d{5}$/.test(zip))return null;
  const prefix=zip.slice(0,3);
  if(this.cache.has(prefix))return this.cache.get(prefix).markets[zip]??null;
  if(!this.pending.has(prefix))this.pending.set(prefix,(async()=>{
   const response=await this.fetchImpl(this.base+prefix+'.json');
   if(!response.ok)throw Error('SIGNAL public shard '+prefix+': HTTP '+response.status);
   const payload=await response.json();
   if(payload.schema!=='signal-map-shopping-v1'||payload.prefix!==prefix)throw Error('Bad SIGNAL shard schema');
   this.cache.set(prefix,payload);
   while(this.cache.size>this.cacheSize)this.cache.delete(this.cache.keys().next().value);
   return payload;
  })());
  try {return (await this.pending.get(prefix)).markets[zip]??null}
  finally {this.pending.delete(prefix)}
 }
 async prefetch(value){try{return Boolean(await this.loadZip(value))}catch{return false}}
}

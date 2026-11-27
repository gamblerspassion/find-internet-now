/** Countrywide ZIP research context. Same contract for every ZIP; no pilot special cases. */
export class SignalContextClient {
  constructor(base,{fetchImpl=globalThis.fetch,cacheSize=20}={}){
    if(!base||!fetchImpl)throw new Error('Context asset URL and fetch required');
    this.base=base.replace(/\/$/,'')+'/';this.fetchImpl=fetchImpl;this.cache=new Map();this.pending=new Map();this.cacheSize=cacheSize;
  }
  async getZip(raw){
    const zip=String(raw||'').trim();if(!/^\d{5}$/.test(zip))throw new Error('Enter a five-digit ZIP code');
    const prefix=zip.slice(0,3);let data=this.cache.get(prefix);
    if(!data){
      if(!this.pending.has(prefix)){
        const job=(async()=>{const res=await this.fetchImpl(this.base+'context/by-prefix/'+prefix+'.json');
          if(!res.ok)throw Error('Context service HTTP '+res.status);
          const item=await res.json();
          if(item.schema!=='signal-public-market-context-v1'||item.prefix!==prefix||!item.markets)throw Error('Context schema mismatch');
          this.cache.set(prefix,item);while(this.cache.size>this.cacheSize)this.cache.delete(this.cache.keys().next().value);return item;
        })();this.pending.set(prefix,job);
      }
      try{data=await this.pending.get(prefix)}finally{this.pending.delete(prefix)}
    } else {this.cache.delete(prefix);this.cache.set(prefix,data)}
    return data?.markets?.[zip]||null;
  }
}

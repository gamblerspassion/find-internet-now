/** Coordinate provenance: existing city map position only; never a ZIP polygon. */
export class SignalCameraClient {
  constructor(base, {fetchImpl=globalThis.fetch, cacheSize=24}={}) {
    if(!base || !fetchImpl) throw Error('Camera asset URL and fetch required');
    this.base=base.replace(/\/$/,'')+'/';this.fetchImpl=fetchImpl;
    this.cache=new Map();this.pending=new Map();this.cacheSize=cacheSize;
  }
  async getZip(value) {
    const zip=String(value??'').trim();
    if(!/^\d{5}$/.test(zip)) throw Error('Enter five digits');
    const prefix=zip.slice(0,3);
    if(this.cache.has(prefix)) {
      const value=this.cache.get(prefix);this.cache.delete(prefix);this.cache.set(prefix,value);
      return value?.centers?.[zip]||null;
    }
    if(!this.pending.has(prefix)) {
      const p=(async()=>{
        const response=await this.fetchImpl(this.base+'camera/by-prefix/'+prefix+'.json');
        if(response.status===404) return null;
        if(!response.ok) throw Error('Camera directory request failed');
        const obj=await response.json();
        if(obj.schema!=='signal-location-camera-v1'||obj.prefix!==prefix||!obj.centers) throw Error('Camera schema error');
        this.cache.set(prefix,obj);
        while(this.cache.size>this.cacheSize)this.cache.delete(this.cache.keys().next().value);
        return obj;
      })();this.pending.set(prefix,p);
    }
    try{const payload=await this.pending.get(prefix);return payload?.centers?.[zip]||null;}
    finally{this.pending.delete(prefix)}
  }
}

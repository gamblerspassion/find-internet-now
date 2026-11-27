/** SIGNAL v1 national static market reader.
 * Usage: new SignalMarketClient('/signal/releases/<id>/').getZip('10001')
 * All ZIPs use same API; no hard-coded pilot markets.
 * No satellite/style/control reinitialization occurs on market selection.
 */
export class SignalMarketClient {
  constructor(base, { fetchImpl=globalThis.fetch, cacheSize=15 }={}) {
    if (!base || !fetchImpl) throw new Error('base URL and fetch are required');
    this.base=base.endsWith('/')?base:base+'/';
    this.fetchImpl=fetchImpl;
    this.cacheSize=cacheSize;
    this.cache=new Map();
    this.pending=new Map();
  }
  static normalizeZip(value){
    const zip=String(value ?? '').trim();
    if (!/^\d{5}$/.test(zip)) throw new Error('Enter a five-digit ZIP code');
    return zip;
  }
  async _load(prefix) {
    if (this.cache.has(prefix)) {
      const payload=this.cache.get(prefix);
      this.cache.delete(prefix);this.cache.set(prefix,payload);
      return payload;
    }
    if (this.pending.has(prefix)) return this.pending.get(prefix);
    const job=(async()=>{
      const res=await this.fetchImpl(this.base+`markets/by-prefix/${prefix}.json`);
      if (!res.ok){if(res.status===404)return null;throw new Error(`SIGNAL market shard unavailable: ${prefix} (${res.status})`)}
      const payload=await res.json();
      if (payload.schema!=='signal-market-delivery-v1' || payload.prefix!==prefix || !payload.markets)
        throw new Error('Invalid SIGNAL market shard');
      this.cache.set(prefix,payload);
      while(this.cache.size>this.cacheSize)this.cache.delete(this.cache.keys().next().value);
      return payload;
    })();
    this.pending.set(prefix,job);
    try{return await job}finally{this.pending.delete(prefix)}
  }
  async getZip(value) {
    const zip=SignalMarketClient.normalizeZip(value);
    const payload=await this._load(zip.slice(0,3));
    if (!payload || !payload.markets[zip]) return null;
    return structuredClone(payload.markets[zip]);
  }
  async prefetchZip(zip) {try{await this._load(SignalMarketClient.normalizeZip(zip).slice(0,3))}catch{return false}return true}
}

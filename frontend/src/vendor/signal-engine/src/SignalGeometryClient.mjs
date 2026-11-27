/** Official geometry retrieval only. Absent boundary is never synthesized. */
export class SignalGeometryClient {
  constructor(base, {fetchImpl = globalThis.fetch, cacheSize = 24} = {}) {
    if (!base || !fetchImpl) throw new Error('Geometry CDN base and fetch required');
    this.base = base.replace(/\/$/, '') + '/';
    this.fetchImpl = fetchImpl;
    this.cache = new Map();
    this.pending = new Map();
    this.cacheSize = cacheSize;
  }
  static zip(value) {
    const zip = String(value ?? '').trim();
    if (!/^\d{5}$/.test(zip)) throw new Error('Invalid five-digit ZIP');
    return zip;
  }
  async byZip(value) {
    const zip = SignalGeometryClient.zip(value);
    const prefix = zip.slice(0, 3);
    if (this.cache.has(prefix)) return this.cache.get(prefix)?.geometries?.[zip] ?? null;
    if (this.pending.has(prefix)) return (await this.pending.get(prefix))?.geometries?.[zip] ?? null;
    const job = (async () => {
      const response = await this.fetchImpl(this.base + 'boundaries/by-prefix/' + prefix + '.json');
      if (response.status === 404) { this.#retain(prefix, null); return null; }
      if (!response.ok) throw new Error(`Boundary fetch failed: HTTP ${response.status}`);
      const data = await response.json();
      if (data.schema !== 'signal-zcta-boundary-v1' || data.prefix !== prefix || !data.geometries || typeof data.geometries !== 'object')
        throw new Error('Invalid official geometry shard');
      this.#retain(prefix, data);
      return data;
    })();
    this.pending.set(prefix, job);
    try { return (await job)?.geometries?.[zip] ?? null; }
    finally { this.pending.delete(prefix); }
  }
  #retain(prefix, data) {
    this.cache.delete(prefix);
    this.cache.set(prefix, data);
    while (this.cache.size > this.cacheSize) this.cache.delete(this.cache.keys().next().value);
  }
  static feature(zip, polygon) {
    if (!polygon || !['Polygon','MultiPolygon'].includes(polygon.type) || !Array.isArray(polygon.coordinates)) return null;
    return {type:'Feature',properties:{zcta:zip,source:'official_census_zcta'},geometry:{type:polygon.type,coordinates:polygon.coordinates}};
  }
}

/**
 * Transport + cache for the static data layer (Cloudflare R2, CDN or lightweight API).
 * The prerenderer swaps the fetcher for a filesystem reader via setJsonFetcher().
 */
export class DataNotFoundError extends Error {
  constructor(public url: string) {
    super(`Not found: ${url}`);
  }
}

export type JsonFetcher = (url: string) => Promise<any>;

async function decodeResponse(res: Response, url: string): Promise<any> {
  const isGz = /\.gz($|\?)/.test(url);
  const type = res.headers.get("content-type") || "";
  if (isGz && !type.includes("json") && typeof (globalThis as any).DecompressionStream !== "undefined" && res.body) {
    const stream = res.body.pipeThrough(new (globalThis as any).DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }
  return res.json();
}

const browserFetcher: JsonFetcher = async (url) => {
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try {
  const res = await fetch(url, { headers: { Accept: "application/json" },signal:controller.signal });
  if (res.status === 404) throw new DataNotFoundError(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/html")) throw new Error(`Unexpected HTML data response for ${url}`);
  return await decodeResponse(res, url);
  } finally {clearTimeout(timer);}
};

let fetcher: JsonFetcher = browserFetcher;
// The national dataset spans 918 ZIP groups. A server instance must not keep
// every ZIP group indefinitely after thousands of independent page requests.
const MAX_CACHED_JSON = 96;
const inflight = new Map<string, Promise<any>>();

export function setJsonFetcher(f: JsonFetcher) {
  fetcher = f;
  inflight.clear();
}

/** De-duplicated, memoized JSON fetch. Failed requests are evicted so they can be retried. */
export function getJson<T = any>(url: string): Promise<T> {
  const hit = inflight.get(url);
  if (hit) {
    // LRU: actively used groups stay warm, cold groups are evicted.
    inflight.delete(url);
    inflight.set(url, hit);
    return hit;
  }
  const p = Promise.resolve().then(()=>fetcher(url)).catch((e) => {
    if (inflight.get(url) === p) inflight.delete(url);
    throw e;
  });
  inflight.set(url, p);
  if (inflight.size > MAX_CACHED_JSON) inflight.delete(inflight.keys().next().value!);
  return p;
}

export async function getJsonOrNull<T = any>(url: string): Promise<T | null> {
  try {
    return await getJson<T>(url);
  } catch (e) {
    if (e instanceof DataNotFoundError) return null;
    throw e;
  }
}

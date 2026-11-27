/** Map-click navigation has a controlled migration switch. Until the revised
 * canonical city release and server-side redirects are live, ZIP clicks keep
 * using the existing /zip URL. This never drops a visitor on an unready page.
 */
const cache = new Map();
async function json(url) {
  if (!cache.has(url)) cache.set(url, fetch(url).then(r => r.ok ? r.json() : null).catch(() => null));
  return cache.get(url);
}
export async function cityFirstZipMapDestination(input) {
  const zip = String(input || '');
  const fallback = `/zip/${zip}`;
  if (!/^\d{5}$/.test(zip)) return '/find';
  const release = await json('/data/seo/city-first-map-navigation-release.json');
  if (release?.schema !== 'fin-city-first-map-navigation-release-v1' || release.enabled !== true) return fallback;
  const asset=await json(`/data/seo/city-first-zip-destinations/${zip.slice(0,3)}.json`);
  if (asset?.schema !== 'fin-city-first-zip-destinations-v1') return fallback;
  const url=asset.destinations?.[zip];
  return /^\/internet\/[a-z]{2}\/[a-z0-9-]+$/.test(url || '') ? `${url}?zip=${zip}` : fallback;
}

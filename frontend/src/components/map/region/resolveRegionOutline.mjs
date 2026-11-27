/** Census place identifiers are from the original, official ZCTA–place join.
 * The selected polygon is drawn from the existing 2025 SIGNAL vector tiles.
 * A missing/ambiguous place is NEVER replaced with a guessed municipal border.
 */
const pending = new Map();
function source(path) {
  // These tiny route-ID shards ship with the site even when large PMTiles
  // and camera assets are served from a separate regional CDN.
  const base = (process.env.REACT_APP_REGION_ASSETS_BASE || "/signal/assets/region-ids").replace(/\/+$/, "");
  const url = `${base}/${path}`;
  if (!pending.has(url)) {
    const task = fetch(url)
      .then((response) => response.ok ? response.json() : null)
      .catch(() => null);
    pending.set(url, task);
  }
  return pending.get(url);
}

export function slugForRegion(value = "") {
  return String(value).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function resolveRegionOutline({ state, city, citySlug, officialOnly = false } = {}) {
  const code = String(state || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return null;
  if (!city) {
    const data = await source("states.json");
    const geoid = data?.schema === "fin-census-state-outline-id-v1" ? data.fips?.[code] : null;
    return /^\d{2}$/.test(geoid || "")
      ? { kind: "state", geoid, state: code } : null;
  }
  const slug = citySlug || slugForRegion(city);
  const data = await source(`cities/${code}.json`);
  const geoid = data?.schema === "fin-census-place-outline-id-v1" && data.state === code
    ? data.cities?.[slug] : null;
  if (/^\d{7}$/.test(geoid || "") && geoid.slice(0,2) === (await source("states.json"))?.fips?.[code]) {
    return { kind: "place", geoid, city, state: code };
  }
  // On main city/suburb maps we must never draw a ZIP polygon as a municipal outline.
  if (officialOnly) return null;
  // Small number of current SEO city labels have no unique Census place match
  // (e.g. independent cities, townships, newly incorporated towns). Use actual
  // ZIP tabulation geometries as a source-backed fallback for the outline.
  const fallback = await source(`zip-context/${code}.json`);
  const feature = fallback?.schema === "fin-city-associated-zcta-context-v1" && fallback.state === code
    ? fallback.cities?.[slug] : null;
  if (feature?.type === "Feature" && feature.properties?.not_municipal_boundary === true &&
      ["Polygon", "MultiPolygon"].includes(feature.geometry?.type)) {
    return { kind: "zip-context", feature, city, state: code };
  }
  const zipList = await source(`city-zcta-ids/${code}.json`);
  const zips = zipList?.schema === "fin-city-source-zcta-list-v1" && zipList.state === code
    ? zipList.cities?.[slug] : null;
  if (Array.isArray(zips) && zips.length > 0 &&
      zips.every(z => /^\d{5}$/.test(z))) {
    return { kind: "zcta-list", zips, city, state: code };
  }
  return null;
}

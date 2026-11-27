/** Official-first local-area map outline resolver.
 * Never turns historical ZIP associations or a parent-city polygon into a
 * neighborhood outline. A known separate municipality may use its actual
 * Census PLACE polygon from the site's 2025 tile archive.
 */
const cache = new Map();
const validSlug = (x) => /^[a-z0-9-]+$/.test(String(x || ''));
const validState = (x) => /^[A-Z]{2}$/.test(String(x || ''));
const validGeoid = (x) => /^\d{7}$/.test(String(x || ''));
const areaBase = (process.env.REACT_APP_REGION_ASSETS_BASE || '/signal/assets/region-ids').replace(/\/+$/,'');
async function getJson(path) {
  const url = areaBase+'/'+path;
  if (!cache.has(url)) {
    const task=fetch(url).then(r=>{if(!r.ok)throw Error(`Local geometry response: ${r.status}`);return r.json();}).catch(()=>{cache.delete(url);return null;});
    cache.set(url,task);
    if(cache.size>256)cache.delete(cache.keys().next().value);
  }
  return cache.get(url);
}
function polygon(feature) {
  return feature?.type==='Feature' && ['Polygon','MultiPolygon'].includes(feature?.geometry?.type);
}
export function resolveOfficialLocalAreaFromSources(area, officialIndex, geojson = null) {
  const state=String(area?.state || '').toUpperCase(),parent=area?.parentCitySlug,slug=area?.slug;
  if (!validState(state)||!validSlug(parent)||!validSlug(slug))return null;
  const name=String(area?.name||'').trim();
  if (officialIndex?.schema === 'fin-official-area-geometry-index-v1' && officialIndex?.state === state) {
    const row=officialIndex?.areas?.[parent]?.[slug];
    if (row?.authority && ['CDND_CITY_DEFINED','MUNICIPAL_GIS_OFFICIAL','CDND_ASSOCIATION_BOUNDARY','CDND_HOA_BOUNDARY'].includes(row.authority)
        && ['VERIFIED_OFFICIAL_POLYGON','VERIFIED_SOURCE_POLYGON_WITH_LIMITED_SCOPE'].includes(row?.status) && polygon(geojson)
        && geojson.properties?.source_authority===row.authority
        && geojson.properties?.area_slug===slug && geojson.properties?.parent_city_slug===parent
        && geojson.properties?.state===state) {
      return {kind:'neighborhood',feature:geojson,name,state,authority:row.authority,source_url:row.source_url||'',bounds:Array.isArray(row.bounds)&&row.bounds.length===4&&row.bounds.every(Number.isFinite)?row.bounds:null};
    }
  }
  if (officialIndex?.schema === 'fin-official-area-geometry-index-v1' && officialIndex?.state===state) {
    const row=officialIndex?.censusPlaces?.[parent]?.[slug];
    if (row?.status==='CENSUS_PLACE_ID_EXISTS_IN_2025_TILES' && validGeoid(row.geoid)) {
      return {kind:'place',geoid:row.geoid,city:name,state,authority:'US_CENSUS_2025_PLACE_PM_TILES'};
    }
  }
  return null;
}
export async function resolveLocalAreaOutline(area) {
  const st=String(area?.state||'').toUpperCase(),parent=area?.parentCitySlug,slug=area?.slug;
  if(!validState(st)||!validSlug(parent)||!validSlug(slug))return null;
  const index=await getJson(`official-areas/${st}.json`);
  if (!index)return null;
  const row=index?.areas?.[parent]?.[slug];
  let feature=null;
  if (['VERIFIED_OFFICIAL_POLYGON','VERIFIED_SOURCE_POLYGON_WITH_LIMITED_SCOPE'].includes(row?.status) && row?.authority && ['CDND_CITY_DEFINED','MUNICIPAL_GIS_OFFICIAL','CDND_ASSOCIATION_BOUNDARY','CDND_HOA_BOUNDARY'].includes(row.authority)) {
    const geometryDocument=await getJson(row.map_asset || `official-area-geo/${st}/${parent}/${slug}.geojson`);
    // City-wide Harvard files contain several independently named polygons.
    // Select only the requested area's exact slug; never use a neighboring polygon.
    feature=geometryDocument?.type==='FeatureCollection'
      ? geometryDocument.features?.find(item => item?.properties?.area_slug===slug
          && item?.properties?.parent_city_slug===parent && item?.properties?.state===st) || null
      : geometryDocument;
  }
  return resolveOfficialLocalAreaFromSources(area,index,feature);
}

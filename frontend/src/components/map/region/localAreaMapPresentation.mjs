/** A camera hint is not a boundary or evidence of availability. Only use validated source points. */
const valid=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90;
export function localAreaCamera(area,parentCenter){
 const i=area?.phase1Identity||{};
 const center=[i.verifiedCensusPlaceCenter,i.verifiedNeighborhoodMapCenter,i.verifiedAssociationMapCenter].find(valid);
 if(center)return {center,zoom:12};
 const p=area?.legacyGeoNamePoint;
 if((i.safeOriginalPointCamera===true||i.confirmedLocationCityUrl)&&p&&p.lon!=null&&p.lat!=null&&String(p.lon).trim()&&String(p.lat).trim()){
  const point=[Number(p.lon),Number(p.lat)];if(valid(point))return {center:point,zoom:12};
 }
 return null;
}

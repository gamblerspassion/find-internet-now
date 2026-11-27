/** V19 imagery contract, extracted from the actual 7 MB Internet4ALL SIGNAL V19 HTML.
 * A standard MapLibre GL style-spec v8 raster style so the real V19 Esri photography and labels
 * render on the SAME persistent map as the national FCC/Census overlays.
 * No Mapbox dependency: Esri imagery tiles and optional Esri static preview.
 */
export const V19_ESRI_IMAGERY='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
export const V19_ESRI_LABELS='https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
export const V19_ESRI_EXPORT='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export';
export const V19_STYLE_ID='signal-v19-esri-night-v1';
export function createV19SatelliteStyle(){
 return {version:8,name:'Internet 4 All / SIGNAL V19 Night Satellite',
  sources:{
   imagery:{type:'raster',tiles:[V19_ESRI_IMAGERY],tileSize:256,maxzoom:19,attribution:'Satellite imagery © Esri and its licensors'},
   labels:{type:'raster',tiles:[V19_ESRI_LABELS],tileSize:256,maxzoom:19,attribution:'Labels © Esri and its licensors'},
   tint_world:{type:'geojson',data:{type:'Feature',geometry:{type:'Polygon',coordinates:[[[-179,-85],[179,-85],[179,85],[-179,85],[-179,-85]]]},properties:{}}}},
  layers:[
   {id:'signal-v19-dark-background',type:'background',paint:{'background-color':'#0b1634','background-opacity':1}},
   {id:'signal-v19-imagery',type:'raster',source:'imagery',paint:{'raster-brightness-max':.40,'raster-saturation':-.81,'raster-contrast':.45,'raster-fade-duration':425}},
   {id:'signal-v19-site-tint',type:'fill',source:'tint_world',paint:{'fill-color':'#073b38','fill-opacity':.26}},
   {id:'signal-v19-labels',type:'raster',source:'labels',paint:{'raster-opacity':.46,'raster-fade-duration':325}}
  ]};
}
export function isV19Style(style){return style==='v19-night'||style===V19_STYLE_ID||Boolean(style&&typeof style==='object'&&style.name==='Internet 4 All / SIGNAL V19 Night Satellite')}
export function resolveSignalStyle(style){return isV19Style(style)?createV19SatelliteStyle():style}
const latToY=lat=>(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2;
const yToLat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
/** Same Esri imagery source used by the live style. Initial *still only*; never
 * paste this still above the live canvas while a flight is in progress.
 */
export function v19EsriColdPreview(center,zoom,width,height){
 if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||!Number.isFinite(zoom)||!Number.isFinite(width)||!Number.isFinite(height))return null;
 const z=Math.max(1,Math.min(18,zoom));const n=Math.pow(2,z);const lat=Math.max(-80,Math.min(80,center[1]));
 const worldPx=256*n,halfX=Math.min(width,1280)/(2*worldPx),halfY=Math.min(height,800)/(2*worldPx);
 const x=(center[0]+180)/360,y=latToY(lat);const minLon=(x-halfX)*360-180,maxLon=(x+halfX)*360-180;
 const top=yToLat(Math.max(0,y-halfY)),bottom=yToLat(Math.min(1,y+halfY));
 const params=new URLSearchParams({bbox:[minLon,bottom,maxLon,top].map(v=>v.toFixed(6)).join(','),bboxSR:'4326',imageSR:'3857',size:`${Math.round(Math.min(1280,Math.max(320,width)) )},${Math.round(Math.min(800,Math.max(240,height)))}`,format:'jpg',f:'image'});
 return `${V19_ESRI_EXPORT}?${params.toString()}`;
}

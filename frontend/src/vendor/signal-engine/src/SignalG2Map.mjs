import {SignalFlightDirector,planSignalFlight,distanceKm} from './SignalFlightDirector.mjs';
import {resolveSignalStyle,isV19Style,v19EsriColdPreview} from './SignalV19SatelliteStyle.mjs';
import {SignalProviderZones,networkChoices,zipAggregateZone,verifiedCellZone} from './SignalProviderZones.mjs';
import {nightCoveragePaint,wirelessIdsForZip,verifiedWirelessFilter,NIGHT_NETWORK_COLORS} from './SignalNightCoverage.mjs';
/** SIGNAL G2 map: one renderer, genuine Census geometry, CDN-streamed PMTiles, no white transitions.
 * MapLibre GL JS 5.6.2 + Protomaps PMTiles protocol; range-capable HTTP needed.
 * All fields are configuration-driven; no ZIP special cases.
 */
const emptyFC=()=>({type:'FeatureCollection',features:[]});
const t=()=>globalThis.performance?.now?.()??Date.now();
const validBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3]&&b[2]-b[0]<180;
export class SignalG2Map {
 constructor({maplibregl,container,preview,tiles={},style='v19-night',ImageCtor=globalThis.Image,onMetric=()=>{},onZipClick=()=>{},onStateClick=()=>{}}){
  this.maplibregl=maplibregl;this.container=container;this.preview=preview;
  this.tiles=tiles;this.styleInput=style;this.style=resolveSignalStyle(style);this.ImageCtor=ImageCtor;this.onMetric=onMetric;this.onZipClick=onZipClick;this.onStateClick=onStateClick;
  this.map=null;this.initPromise=null;this.ready=false;this.epoch=0;this.boundary=null;this.layerMode='off';this.layerAvailability={};this.previewReady=false;
  this.prewarmKeys=new Set();this.lastLocation={center:[-98,38.5],zoom:3.25};this.staticView=null;this.previewCache=new Map();this.transitionPhase='idle';this.flight=null;this.zones=null;this.providerSelection=null;this.reducedMotion=false;this.wirelessCells=[];this.wirelessZip=null;
 }
 static distanceKm(a,b){if(!a||!b)return Infinity;const toRad=Math.PI/180, d1=(b[1]-a[1])*toRad,d2=(b[0]-a[0])*toRad;
  const q=Math.sin(d1/2)**2+Math.cos(a[1]*toRad)*Math.cos(b[1]*toRad)*Math.sin(d2/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(q)));
 }
 getMap(){return this.map}
 staticPreview(center,zoom=3.2){
  if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite))return null;
  const w=Math.min(1280,Math.max(500,Math.round((this.container?.clientWidth||900)*Math.min(2,globalThis.devicePixelRatio||1))));
  const h=Math.min(800,Math.max(320,Math.round((this.container?.clientHeight||550)*Math.min(2,globalThis.devicePixelRatio||1))));
  // Match the Esri imagery already used by the actual V19 MapLibre prototype.
  return isV19Style(this.styleInput)?v19EsriColdPreview(center,zoom,w,h):null;
 }
 async primePreview(center,zoom,{visible=false,timeout=1250,epoch=this.epoch}={}){
  const url=this.staticPreview(center,zoom);if(!url||!this.ImageCtor)return false;
  let pending=this.previewCache.get(url);
  if(!pending){
   pending=new Promise(resolve=>{
    const img=new this.ImageCtor();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=url;
   });
   this.previewCache.set(url,pending);
   if(this.previewCache.size>12)this.previewCache.delete(this.previewCache.keys().next().value);
  }
  let timer;
  const loaded=await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeout)})]);
  clearTimeout(timer);
  // The initial national preview must never replace a newer ZIP's image.
  if(loaded&&visible&&epoch===this.epoch&&!this.ready&&this.preview){
   this.preview.style.backgroundImage=`linear-gradient(180deg,rgba(4,13,18,.17),rgba(3,10,16,.22)),url("${url}")`;
   this.preview.classList.add('signal-preview-visible');this.previewReady=true;
  }
  return loaded;
 }
 async initialize(){
  if(this.initPromise)return this.initPromise;
  this.initPromise=(async()=>{
   if(!this.maplibregl?.Map)throw Error('MapLibre renderer unavailable');
   // Unlike Mapbox GL, MapLibre requires explicit PMTiles protocol registration.
   // Register once globally before any vector source is added.
   if(!globalThis.__SIGNAL_PMTILES_PROTOCOL){
    if(this.maplibregl.addProtocol&&globalThis.pmtiles?.Protocol){
     const protocol=new globalThis.pmtiles.Protocol();
     this.maplibregl.addProtocol('pmtiles',protocol.tile);
     globalThis.__SIGNAL_PMTILES_PROTOCOL=protocol;
    }else this.onMetric({kind:'pmtiles_unavailable',message:'PMTiles protocol not available; satellite and ZIP lookup remain usable'});
   }
   const start=t();this.primePreview(this.lastLocation.center,3.25,{visible:true,epoch:this.epoch}).catch(()=>{});
   const map=new this.maplibregl.Map({container:this.container,style:this.style,center:this.lastLocation.center,zoom:this.lastLocation.zoom,pitch:18,projection:'globe',bearing:0,renderWorldCopies:false,cooperativeGestures:false,attributionControl:true,fadeDuration:0,antialias:false,maxPitch:65});
   this.map=map;this.flight=new SignalFlightDirector(map,{onMetric:this.onMetric});this.zones=new SignalProviderZones(map,{onMetric:this.onMetric});
   map.on('error',e=>this.onMetric({kind:'map_error',message:String(e?.error?.message||'map resource')}));
   map.on('load',()=>{try{this.#install();this.#tuneRasterContinuity();}catch(e){this.onMetric({kind:'layer_error',message:String(e.message)})}});
   const maybeReveal=()=>{
    if(!this.map||!map.isStyleLoaded?.()||!(map.areTilesLoaded?.()??map.loaded?.()))return;
    if(!this.ready){this.ready=true;this.container.classList.add('signal-map-ready');this.onMetric({kind:'interactive_ready_ms',value:Math.round(t()-start)});}
    // A healthy live canvas must never be obscured by a destination still image.
    if(this.transitionPhase!=='flying'){this.transitionPhase='idle';this.preview?.classList.remove('signal-preview-visible');}
   };
   map.on('idle',maybeReveal);
   await new Promise(resolve=>{let done=false;const finish=()=>{if(!done){done=true;resolve()}};map.once('load',finish);setTimeout(finish,4200)});
   return this;
  })();return this.initPromise;
 }
 #install(){const map=this.map;if(!map)return;
  if(!map.getLayer('signal-night-underlay')&&!map.getLayer('signal-v19-dark-background')){
    const before=map.getStyle?.()?.layers?.[0]?.id;
    try{map.addLayer({id:'signal-night-underlay',type:'background',paint:{'background-color':'#0b1634','background-opacity':1}},before)}catch(e){this.onMetric({kind:'underlay_error',message:String(e.message)})}
  }
  if(!map.getSource('signal-selected'))map.addSource('signal-selected',{type:'geojson',data:emptyFC()});
  // Census-derived national shade: US land remains bright; outside is dark.
  // Load asynchronously; never block geography/search/shopping while it resolves.
  if(!this._usMaskRequested){this._usMaskRequested=true;
   fetch((globalThis.SIGNAL_G2_CONFIG?.assetsBase||'/signal/assets/')+'usa-outside-mask.geojson')
    .then(r=>r.ok?r.json():Promise.reject(Error('USA mask unavailable')))
    .then(mask=>{if(this.map!==map||!map.getSource('signal-selected'))return;
      map.addSource('signal-us-outside-mask',{type:'geojson',data:mask});
      map.addLayer({id:'signal-us-outside-dim',type:'fill',source:'signal-us-outside-mask',
       paint:{'fill-color':'#02070e','fill-opacity':.82,'fill-antialias':true}},'signal-selected-fill');})
    .catch(err=>this.onMetric({kind:'us_mask_unavailable',message:String(err.message)}));
  }

  const layers=[
   {id:'signal-selected-fill',type:'fill',source:'signal-selected',paint:{'fill-color':'#46ebc3','fill-opacity':.09}},
   {id:'signal-selected-glow',type:'line',source:'signal-selected',paint:{'line-color':'#04faca','line-width':9,'line-blur':5,'line-opacity':.68}},
   {id:'signal-selected-edge',type:'line',source:'signal-selected',paint:{'line-color':'#acffeb','line-width':2.6,'line-opacity':1}}
  ];
  for(const layer of layers)if(!map.getLayer(layer.id))map.addLayer(layer);
  // A national view needs ONLY the state border + H3 r4. Defer larger archives
  // until the visible camera reaches a scale that can actually use them.
  if(!this._boundVisibleOverlays){
   this._boundVisibleOverlays=true;
   map.on('moveend',()=>this.#installVisible());
   map.on('zoomend',()=>this.#installVisible());
  }
  this.#installVisible();
  if(!this._zoneZoomBound){this._zoneZoomBound=true;map.on('zoomend',()=>this.zones?.render());}
  this.zones?.install();
  this.#installWirelessOverlay();
  this.#bindGeographicSelection();
  this.#applySelected();
 }
 #installVisible(){
  const map=this.map;
  if(!map?.getSource?.('signal-selected'))return;
  const zoom=map.getZoom?.()??this.lastLocation.zoom;
  const rules=[
   ['state','state',0],['h3_r4','h3_r4',0],
   ['county','county',4.5],['h3_r6','h3_r6',5.6],
   ['place','place',7.5],['zcta','zcta',7.5],['h3_r8','h3_r8',9.6]
  ];
  let added=false;
  for(const [key,sourceLayer,threshold] of rules){
   if(!this.tiles[key]||zoom<threshold)continue;
   if(this.layerMode==='off'&&key.startsWith('h3_')&&!(key==='h3_r8'&&this.zones?.mode==='h3_tile_ids'))continue;
   if(map.getSource('signal-'+key))continue;
   try{this.#installOverlay(key,sourceLayer);added=true;this.layerAvailability[key]=true;}
   catch(e){this.layerAvailability[key]=false;this.onMetric({kind:'overlay_error',key,message:String(e.message)})}
  }
  if(added){this.#applyMode();this.zones?.installH3();this.zones?.render();this.#installWirelessOverlay();this.#keepSelectedOnTop();}
 }
 #installOverlay(key,sourceLayer){
   const map=this.map;
   map.addSource('signal-'+key,{type:'vector',url:'pmtiles://'+this.tiles[key],attribution:'US Census / FCC Broadband Data Collection'});
   const isState=key==='state';
   if(isState){map.addLayer({id:'signal-state-hit',source:'signal-'+key,'source-layer':sourceLayer,type:'fill',maxzoom:7.7,paint:{'fill-color':'#ffffff','fill-opacity':0.001}});map.addLayer({id:'signal-state-borders',source:'signal-'+key,'source-layer':sourceLayer,type:'line',paint:{'line-color':'#a8fff0','line-opacity':['interpolate',['linear'],['zoom'],2,.34,7,.18],'line-width':['interpolate',['linear'],['zoom'],2,.75,7,1.15]},minzoom:2,maxzoom:8});}
   else if(['county','place','zcta'].includes(key)){
    const min=key==='county'?5:key==='place'?8:8;
    const max=key==='county'?10:16;
    map.addLayer({id:'signal-'+key+'-context',source:'signal-'+key,'source-layer':sourceLayer,type:'line',minzoom:min,maxzoom:max,paint:{'line-color':key==='zcta'?'#79cbd0':'#8babbb','line-opacity':key==='zcta'?.43:.2,'line-width':key==='zcta'?.85:.7}},'signal-selected-fill');
    if(key==='zcta')map.addLayer({id:'signal-zcta-hit',source:'signal-zcta','source-layer':'zcta',type:'fill',minzoom:7.7,paint:{'fill-color':'#ffffff','fill-opacity':0.001}},'signal-selected-fill');
   }else{
    const maxzoom=key==='h3_r4'?6.1:key==='h3_r6'?(this.tiles.h3_r8?10.1:16):16;
    const minzoom=key==='h3_r4'?2:key==='h3_r6'?5.9:9.9;
    // Native vector fill in the original satellite map, not a canvas image.
    // No cell borders or diffuse blur; color is selected from actual FCC metrics.
    map.addLayer({id:'signal-'+key+'-fill',source:'signal-'+key,'source-layer':sourceLayer,type:'fill',minzoom,maxzoom,paint:nightCoveragePaint()},'signal-selected-fill');
   }
 }
 /** Identify real geographic features from the national PMTiles, never guessed coordinates.
  * Clicks are offered as a convenience; ZIP search remains the keyboard-accessible path.
  */
 #hitFeature(point){
  const map=this.map;
  if(!map?.queryRenderedFeatures)return null;
  const layers=['signal-zcta-hit','signal-state-hit'].filter(id=>map.getLayer?.(id));
  if(!layers.length)return null;
  let feats=[];
  try{feats=map.queryRenderedFeatures(point,{layers})||[]}
  catch(e){this.onMetric({kind:'map_hit_error',message:String(e.message)});return null}
  for(const feature of feats){
   const id=String(feature?.properties?.geoid??feature?.properties?.GEOID??feature?.id??'');
   if(feature.layer?.id==='signal-zcta-hit'&&/^\d{5}$/.test(id))return {kind:'zip',id};
   if(feature.layer?.id==='signal-state-hit'&&/^\d{2}$/.test(id))return {kind:'state',id};
  }
  return null;
 }
 #bindGeographicSelection(){
  if(this._geoEventsBound||!this.map?.on)return;
  this._geoEventsBound=true;
  this.map.on('click',e=>{
   const hit=this.#hitFeature(e.point);
   if(!hit)return;
   const fn=hit.kind==='zip'?this.onZipClick:this.onStateClick;
   try{Promise.resolve(fn(hit.id)).catch(err=>this.onMetric({kind:'map_selection_error',message:String(err)}));}
   catch(err){this.onMetric({kind:'map_selection_error',message:String(err)})}
  });
  this.map.on('mousemove',e=>{
   const el=this.map?.getCanvas?.();if(!el?.style)return;
   el.style.cursor=this.#hitFeature(e.point)?'pointer':'';
  });
 }
 #applySelected(){const src=this.map?.getSource('signal-selected');if(src?.setData)src.setData(this.boundary?{type:'FeatureCollection',features:[this.boundary]}:emptyFC());}
 setBoundary(geo){
  const g=geo?.type==='Feature'?geo:(geo&&['Polygon','MultiPolygon'].includes(geo.type)?{type:'Feature',properties:{},geometry:geo}:null);
  this.boundary=g;this.#applySelected();
 }
 setLayerMode(mode){if(!['night','fiber','cable','broadband','off'].includes(mode))throw Error('Invalid map lens');this.layerMode=mode;this.#installVisible();this.#applyMode()}
 #applyMode(){if(!this.map)return;
  for(const key of ['h3_r4','h3_r6','h3_r8']){
   const id='signal-'+key+'-fill';if(!this.map.getLayer(id))continue;
   try{
    if(this.layerMode==='night'){
     const paint=nightCoveragePaint();
     for(const [p,v] of Object.entries(paint))this.map.setPaintProperty(id,p,v);
    }else{
     const metric=this.layerMode==='cable'?'cable_pct':this.layerMode==='broadband'?'served_bsl':'fiber_pct';
     // Lens colors stay within the same semantic palette as the source-backed provider cards.
     const ramp=this.layerMode==='fiber'?['#092b2c','#087c67','#0CAD81','#61e4c3']
       :this.layerMode==='cable'?['#0a2636','#126b87','#0891B2','#79d8e8']
       :['#0a2636','#136b77','#0da5aa','#95e5db'];
     this.map.setPaintProperty(id,'fill-color',['interpolate',['linear'],['coalesce',['get',metric],0],0,ramp[0],30,ramp[1],70,ramp[2],100,ramp[3]]);
     this.map.setPaintProperty(id,'fill-opacity',this.layerMode==='fiber'||this.layerMode==='cable'?['case',['>', ['coalesce',['get',metric],0],0],.4,0]:.4);
    }
    this.map.setLayoutProperty(id,'visibility',this.layerMode==='off'?'none':'visible');
   }catch(e){this.onMetric({kind:'paint_error',message:String(e.message)})}
  }
  // Selecting a ZIP shouldn't dominate the luminous coverage with green outlines.
  if(this.map.getLayer?.('signal-selected-fill')){
   this.map.setPaintProperty('signal-selected-fill','fill-opacity',this.layerMode==='night'?0:.07);
   this.map.setPaintProperty('signal-selected-glow','line-opacity',this.layerMode==='night'?.10:.65);
   this.map.setPaintProperty('signal-selected-edge','line-opacity',this.layerMode==='night'?.22:.95);
  }
  this.#installWirelessOverlay();
 }
 /** Fixed-wireless technology appears green only where Layer6 reporter H3 IDs exist.
  * It is a separate optional source-native layer above the two-tech r8 base.
  * Source/raster remains aligned during the existing V19 globe flight.
  */
 #installWirelessOverlay(){
  const map=this.map;
  if(!map?.getSource?.('signal-h3_r8'))return false;
  const id='signal-network-wireless';
  try{
   if(!map.getLayer?.(id))map.addLayer({id,type:'fill',source:'signal-h3_r8',
    'source-layer':'h3_r8',minzoom:10,maxzoom:17,
    filter:verifiedWirelessFilter(this.wirelessCells),
    paint:{'fill-color':NIGHT_NETWORK_COLORS.wireless,'fill-opacity':.55,'fill-antialias':false}},
    map.getLayer('signal-selected-fill')?'signal-selected-fill':undefined);
   map.setFilter?.(id,verifiedWirelessFilter(this.wirelessCells));
   map.setLayoutProperty?.(id,'visibility',this.layerMode==='night'&&this.wirelessCells.length?'visible':'none');
   return true;
  }catch(e){this.onMetric({kind:'wireless_overlay_error',message:String(e.message)});return false}
 }
 setMarketTechnologyCells({zip,shard}={}){
  this.wirelessZip=zip||null;
  this.wirelessCells=zip&&shard?wirelessIdsForZip(shard,zip):[];
  this.#installVisible();this.#installWirelessOverlay();
  this.onMetric({kind:'network_night_cells',zip:zip||null,wirelessCells:this.wirelessCells.length});
  return this.wirelessCells.length;
 }
 /** Camera continuity: always fly on long moves, don't hide the live canvas beneath a destination still. */
 #tuneRasterContinuity(){
  const map=this.map; if(!map?.getStyle)return;
  for(const layer of map.getStyle().layers||[]){
   if(layer.type!=='raster')continue;
   try{map.setPaintProperty(layer.id,'raster-fade-duration',380)}
   catch(e){this.onMetric({kind:'raster_fade_error',message:String(e.message)})}
  }
 }
 #keepSelectedOnTop(){
  const map=this.map;if(!map?.moveLayer)return;
  for(const id of ['signal-selected-fill','signal-selected-glow','signal-selected-edge'])if(map.getLayer?.(id))try{map.moveLayer(id)}catch{}
 }
 showProviderCoverage({market,networkId,verifiedCells=null}={}){
  const network=networkChoices(market).find(x=>x.id===networkId);
  const zone=network&&((verifiedCells&&verifiedCellZone({market,network,payload:verifiedCells,boundary:this.boundary}))||zipAggregateZone({market,network,boundary:this.boundary}));
  const legend=this.zones?.show(zone)||'';this.#installVisible();this.providerSelection={zip:market?.zip||null,networkId:networkId||null,mode:zone?.type||'none'};
  this.#keepSelectedOnTop();return {shown:Boolean(zone),mode:zone?.type||'none',legend};
 }
 clearProviderCoverage(){this.providerSelection=null;this.zones?.clear()}
 /** MapLibre does not implement the Mapbox preloadOnly camera option.
  * Do not move the visible map or initiate a fake prewarm.
  * Future optimization: prefetch static preview and destination shards.
  * Previously: ask Mapbox to queue future imagery along the flight trajectory, WITHOUT moving
  * the currently visible satellite view or blocking the data panel. Never a gate.
  * Triggered only on a complete 5-digit ZIP, never one request per keystroke.
  */
 prewarmDestination({zip}={}){
  // Explicitly unsupported by MapLibre: must NEVER initiate a visible camera flight.
  this.onMetric({kind:'destination_prewarm_skipped',zip:String(zip||'')});
  return false;
 }
 async focus({center,bounds=null,zoom=10,boundary=null,preferInstant=false,purpose='zip'}={}){
  const epoch=++this.epoch;
  if(!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite))return;
  // Clear prior market's overlay immediately; destination is never mistaken for a prior ZIP.
  this.clearProviderCoverage();this.wirelessCells=[];this.wirelessZip=null;this.#installWirelessOverlay();this.setBoundary(boundary);
  this.lastLocation={center,zoom};
  if(!this.map)return;
  this.preview?.classList.remove('signal-preview-visible');
  this.transitionPhase='flying';
  const width=this.container?.clientWidth||700;
  if(!this.flight)this.flight=new SignalFlightDirector(this.map,{onMetric:this.onMetric});
  if(!this.zones)this.zones=new SignalProviderZones(this.map,{onMetric:this.onMetric});
  const result=this.flight.start({center,bounds,zoom,purpose,instant:preferInstant,width});
  this.onMetric({kind:'flight_start',epoch,distanceKm:result.plan.distanceKm,durationMs:result.plan.duration,mode:result.plan.mode,exactBoundary:result.plan.hasOfficialBounds});
  // Visible canvas remains in place during a MapLibre camera flight.
  if(result.plan.duration===0)this.transitionPhase='idle';
  else this.map.once?.('moveend',()=>{if(epoch!==this.epoch)return;this.transitionPhase='idle';this.#keepSelectedOnTop();});
  return result;
 }
 home(){return this.focus({center:[-98,38.5],zoom:3.25,boundary:null,purpose:'home'})}
 destroy(){this.flight?.cancel();this.map?.remove?.();this.map=null;this.initPromise=null;this.ready=false;this.zones=null}
}

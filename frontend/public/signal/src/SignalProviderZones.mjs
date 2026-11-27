/** Genuine market-network evidence only. No synthetic circles and no false retail eligibility.
 * Phase A: ZIP-aggregate research rendered as a low-opacity geography wash, explicitly
 * labelled NOT a household-precise footprint. Phase B: accepts source-verified H3 polygon
 * FeatureCollection when the provider-H3 offline tile compiler delivers it.
 */
const empty=()=>({type:'FeatureCollection',features:[]});
const validPoly=g=>Boolean(g&&['Polygon','MultiPolygon'].includes(g.type)&&Array.isArray(g.coordinates));
const validFeature=f=>f?.type==='Feature'&&validPoly(f.geometry);
import {NIGHT_NETWORK_COLORS,technologyForCode} from './SignalNightCoverage.mjs';
const text=v=>String(v??'').trim();
function loadH3Library(){
 if(globalThis.h3?.cellToBoundary)return Promise.resolve(globalThis.h3);
 if(globalThis.__SIGNAL_H3_LOADING)return globalThis.__SIGNAL_H3_LOADING;
 globalThis.__SIGNAL_H3_LOADING=new Promise((resolve,reject)=>{
  if(typeof document==='undefined')return reject(Error('H3 browser library requires document'));
  const script=document.createElement('script');
  script.src='https://unpkg.com/h3-js@4.3.0/dist/h3-js.umd.js';script.async=true;
  script.onload=()=>globalThis.h3?.cellToBoundary?resolve(globalThis.h3):reject(Error('H3 geometry unavailable'));
  script.onerror=()=>reject(Error('H3 geometry library offline'));
  document.head.appendChild(script);
 });return globalThis.__SIGNAL_H3_LOADING;
}

const pct=v=>Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=100?Number(v):null;
export function networkChoices(market){
 if(!Array.isArray(market?.networks))return [];
 const rows=new Map();
 for(const n of market.networks){
  if(!Array.isArray(n)||n.length<8)continue;
  const [provider,frn,technology,medium,reportedBsls,servedBsls,cells,percent]=n;
  if(!text(provider)||!/^[0-9]{10}$/.test(text(frn)))continue;
  // Literal FCC reporter+FRN+technology is an identity. Never silently merge brand aliases.
  const id=[text(provider).replaceAll('%','%25').replaceAll('|','%7C'),text(frn),text(technology)].join('|');
  const p=pct(percent);
  if(p===null)continue;
  rows.set(id,{id,provider:text(provider),frn:text(frn),technology:text(technology),medium:text(medium),reportedBsls:Number(reportedBsls),servedBsls:Number(servedBsls),cells:Number(cells),percent:p});
 }
 return [...rows.values()].sort((a,b)=>b.percent-a.percent||a.provider.localeCompare(b.provider));
}
export function zipAggregateZone({market,network,boundary}){
 if(!network||!validFeature(boundary)||!market||!/^\d{5}$/.test(text(market.zip)))return null;
 if(networkChoices(market).find(n=>n.id===network.id)===undefined)return null;
 // Source-only numeric statistic; never turn it into a fabricated entire-ZIP fill.
 // A whole-ZIP fill is visually misleading. Show research data in the legend,
 // but NEVER paint an entire ZIP as though it were the network's footprint.
 return {type:'zip_stat_only',data:empty(),legend:`${network.provider} · ${network.medium.replaceAll('_',' ')} · ${network.percent.toFixed(1)}% estimated network reach in this ZIP; not address qualification.`};
}
export function verifiedCellZone({market,network,payload,boundary=null}){
 if(!network||!payload||payload.schema!=='signal-provider-h3-cells-v1'||payload.zip!==market?.zip)return null;
 if(payload.frn!==network.frn||payload.technology!==network.technology||payload.reporter!==network.provider)return null;
 if(!payload.source_snapshot_id||!payload.source_sha256||!payload.reporting_period)return null;
 const ids=payload.cells;
 if(!Array.isArray(ids)||!ids.length||ids.length>2500||ids.some(h=>typeof h!=='string'||!/^[0-9a-f]{15}$/.test(h)))return null;
 if(new Set(ids).size!==ids.length)return null;
 return {type:'h3_tile_ids',cells:ids,data:empty(),technologyKind:technologyForCode(network.technology)==='other'?network.medium:technologyForCode(network.technology),legend:`${network.provider} · ${network.medium.replaceAll('_',' ')} · ${ids.length.toLocaleString('en-US')} mapped coverage cells · ${network.percent.toFixed(1)}% estimated ZIP reach; not address qualification.`,reportingPeriod:payload.reporting_period};

}
export class SignalProviderZones {
 constructor(map,{onMetric=()=>{}}={}){this.map=map;this.onMetric=onMetric;this.selection=null;this.mode='none';this.inlineEpoch=0;}
 install(){const m=this.map;if(!m||!m.getSource)return;
  if(!m.getSource('signal-provider-zone'))m.addSource('signal-provider-zone',{type:'geojson',data:empty()});
  if(!m.getLayer('signal-provider-zone-fill'))m.addLayer({id:'signal-provider-zone-fill',type:'fill',source:'signal-provider-zone',paint:{'fill-color':'#65edd2','fill-opacity':.08}},m.getLayer('signal-selected-fill')?'signal-selected-fill':undefined);
  if(!m.getLayer('signal-provider-zone-edge'))m.addLayer({id:'signal-provider-zone-edge',type:'line',source:'signal-provider-zone',paint:{'line-color':'#91ffe3','line-opacity':.52,'line-width':1.5,'line-dasharray':[2,2]}},m.getLayer('signal-selected-fill')?'signal-selected-fill':undefined);
  this.installH3();this.render();
 }
 installH3(){const m=this.map;if(!m?.getSource?.('signal-h3_r8'))return false;
  if(!m.getLayer('signal-provider-h3-zone'))m.addLayer({id:'signal-provider-h3-zone',type:'fill',source:'signal-h3_r8','source-layer':'h3_r8',minzoom:10,maxzoom:17,filter:['==',['get','h3'],'__no_network_selected__'],paint:{'fill-color':NIGHT_NETWORK_COLORS.fiber,'fill-opacity':.62,'fill-antialias':false}},m.getLayer('signal-selected-fill')?'signal-selected-fill':undefined);
  return true;
 }
 render(){const m=this.map;if(!m?.getSource)return;
  const src=m.getSource('signal-provider-zone');if(!src?.setData)return;
  src.setData(this.selection?.data??empty());
  const actual=this.selection?.type==='h3_tile_ids';
  this.installH3();
  const h3Id='signal-provider-h3-zone';
  const hasH3=Boolean(actual&&m.getLayer?.(h3Id));
  if(m.getLayer?.(h3Id)){
   if(hasH3){const kind=this.selection.technologyKind||'fiber';m.setPaintProperty?.(h3Id,'fill-color',NIGHT_NETWORK_COLORS[kind]||NIGHT_NETWORK_COLORS.fiber);}
   m.setFilter?.(h3Id,hasH3?['match',['get','h3'],this.selection.cells,true,false]:['==',['get','h3'],'__no_network_selected__']);
   m.setLayoutProperty?.(h3Id,'visibility',hasH3?'visible':'none');
  }
  // No invented ZIP-wide polygon, even as a fallback or while tiles are loading.
  if(m.getLayer?.('signal-provider-zone-fill')){
   m.setPaintProperty?.('signal-provider-zone-fill','fill-opacity',0);
   m.setPaintProperty?.('signal-provider-zone-edge','line-opacity',0);
  }
  if(actual&&!hasH3)this.renderInlineCells(this.selection);
  else if(!actual)this.clearInlineCells();
  this.renderStatus={hasRealCellIds:actual,hasDetailedLayer:hasH3,detailZoom:(m.getZoom?.()??0)>=10,actualFootprintLayerEnabled:hasH3&&(m.getZoom?.()??0)>=10};
  this.onMetric({kind:'provider_zone_render',...this.renderStatus});
 }
 async renderInlineCells(selection){
  // On-demand real FCC r8 H3 cell boundaries; no synthetic ZIP fill, no full national r8 download.
  if(!selection?.cells?.length)return;
  const epoch=++this.inlineEpoch;
  try{
   const h3=await loadH3Library();if(epoch!==this.inlineEpoch||this.selection!==selection)return;
   const features=[];
   for(const id of selection.cells){
    if(!h3.isValidCell?.(id))continue;
    let ring=h3.cellToBoundary(id,true); if(!Array.isArray(ring)||ring.length<3)continue;
    ring=ring.map(pt=>[pt[0],pt[1]]);
    if(ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])ring.push(ring[0]);
    features.push({type:'Feature',properties:{h3:id},geometry:{type:'Polygon',coordinates:[ring]}});
   }
   if(epoch!==this.inlineEpoch||this.selection!==selection)return;
   const map=this.map, id='signal-inline-real-h3';
   if(!map.getSource?.(id))map.addSource(id,{type:'geojson',data:empty()});
   map.getSource(id)?.setData({type:'FeatureCollection',features});
   if(!map.getLayer?.(id+'-fill'))map.addLayer({id:id+'-fill',type:'fill',source:id,
     paint:{'fill-color':NIGHT_NETWORK_COLORS[selection.technologyKind]||NIGHT_NETWORK_COLORS.fiber,
            'fill-opacity':.61,'fill-antialias':false}},map.getLayer('signal-selected-fill')?'signal-selected-fill':undefined);
   else map.setPaintProperty?.(id+'-fill','fill-color',NIGHT_NETWORK_COLORS[selection.technologyKind]||NIGHT_NETWORK_COLORS.fiber);
   this.onMetric({kind:'inline_source_h3_rendered',cells:features.length,zip:selection.zip||null});
  }catch(err){this.onMetric({kind:'inline_h3_unavailable',message:String(err?.message||err)});}
 }
 clearInlineCells(){this.inlineEpoch++;this.map?.getSource?.('signal-inline-real-h3')?.setData(empty());}
 show(zone){this.selection=zone||null;this.mode=zone?.type||'none';this.render();this.onMetric({kind:'provider_zone_change',mode:this.mode,hasData:Boolean(zone)});return zone?.legend||'';}
 clear(){return this.show(null)}
}

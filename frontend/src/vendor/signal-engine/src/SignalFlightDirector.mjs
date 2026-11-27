/** Phase 2 / G3: a single reusable camera director for Internet 4 All.
 * Never recreates a MapLibre map, changes the base style, or waits for shopping data.
 * No Mapbox-specific preloadOnly camera API; one flight per selection.
 */
const finitePoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=85;
const finiteBounds=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3]&&b[2]-b[0]<180;
export const distanceKm=(a,b)=>{if(!finitePoint(a)||!finitePoint(b))return Infinity;const r=Math.PI/180;const dlat=(b[1]-a[1])*r,dlng=(b[0]-a[0])*r;const q=Math.sin(dlat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dlng/2)**2;return 12742*Math.asin(Math.min(1,Math.sqrt(q)))};
export const reducedMotion=()=>Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const centerOfBounds=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
const viewPadding=w=>Math.min(76,Math.max(20,Math.round((w||700)*.075)));

export function planSignalFlight(map,{center,bounds=null,zoom=10,purpose='zip',instant=false,width=700,reducedMotionPref=reducedMotion()}={}){
 if(!finitePoint(center))throw Error('Invalid flight destination');
 const prevCenter=map?.getCenter?.();
 const start=prevCenter&&Number.isFinite(prevCenter.lng)&&Number.isFinite(prevCenter.lat)?[prevCenter.lng,prevCenter.lat]:center;
 const dist=distanceKm(start,center);
 const pad=viewPadding(width);
 const box=finiteBounds(bounds)?[[bounds[0],bounds[1]],[bounds[2],bounds[3]]]:null;
 let calculated=null;
 if(box&&typeof map?.cameraForBounds==='function'){
  try{calculated=map.cameraForBounds(box,{padding:pad,maxZoom:13.1});}catch{ /* fallback to supplied coordinates */ }
 }
 const destination=calculated?.center ? [calculated.center.lng??calculated.center[0],calculated.center.lat??calculated.center[1]] : box?centerOfBounds(bounds):center;
 if(!finitePoint(destination))throw Error('Invalid calculated destination');
 const targetZoom=clamp(Number.isFinite(calculated?.zoom)?calculated.zoom:zoom,2,14);
 // Neighbor moves should feel immediate; long paths should still FLY instead of teleporting.
 const veryNear=dist<15,neighbor=dist<75,regional=dist<350;
 const duration=instant||reducedMotionPref?0:veryNear?480:neighbor?720:regional?1080:dist<1600?1600:2100;
 const targetPitch=purpose==='home'?16:purpose==='state'?26:purpose==='city'?40:targetZoom>=10?48:36;
 const existingBearing=map?.getBearing?.()??0;
 const bearing=purpose==='home'?0:purpose==='state'?0:purpose==='city'?-7:dist>350?-12:clamp(existingBearing,-14,14);
 const options={center:destination,zoom:targetZoom,pitch:targetPitch,bearing,duration,essential:false};
 const mode=duration===0?'jump':veryNear?'ease':'fly';
 if(mode==='fly'){options.curve=dist>1000?1.55:1.36;options.maxDuration=2400;}
 if(mode==='ease')options.easing=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
 return {distanceKm:Math.round(dist),duration,mode,options,endpoint:destination,hasOfficialBounds:Boolean(box),targetZoom,purpose};
}

export class SignalFlightDirector {
 constructor(map,{onMetric=()=>{},setTimeoutFn=setTimeout}={}){this.map=map;this.onMetric=onMetric;this.seq=0;this.setTimeoutFn=setTimeoutFn;this.current=null;}
 start(opts){
  const epoch=++this.seq, plan=planSignalFlight(this.map,opts);
  this.map?.stop?.();
  const t0=globalThis.performance?.now?.()??Date.now();
  const finish=()=>{if(epoch!==this.seq)return;this.current=null;this.onMetric({kind:'flight_complete',durationMs:Math.round((globalThis.performance?.now?.()??Date.now())-t0),plannedMs:plan.duration,distanceKm:plan.distanceKm,mode:plan.mode});};
  if(plan.mode==='jump'){
   if(this.map?.jumpTo)this.map.jumpTo({...plan.options,duration:undefined});
   else this.map?.easeTo?.(plan.options);
   finish();return {epoch,plan};
  }
  // The map remains visible and interactive while it downloads better imagery.
  // MapLibre has no preloadOnly flight. Do not trigger a duplicate flight.
  if(typeof this.map?.once==='function')this.map.once('moveend',finish);
  this.current={epoch,plan};
  try{
   if(plan.mode==='ease')this.map.easeTo(plan.options);
   else if(typeof this.map.flyTo==='function')this.map.flyTo(plan.options);
   else if(opts.bounds&&this.map.fitBounds)this.map.fitBounds([[opts.bounds[0],opts.bounds[1]],[opts.bounds[2],opts.bounds[3]]],{duration:plan.duration,maxZoom:13.1});
   else this.map.easeTo(plan.options);
  }catch(e){if(epoch===this.seq){this.current=null;throw e}}
  return {epoch,plan};
 }
 cancel(){++this.seq;this.current=null;this.map?.stop?.();}
}

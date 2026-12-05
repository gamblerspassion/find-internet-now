import { useEffect, useRef, useState } from 'react';
import { loadOutline, mapIdentity } from './outlineCatalog.mjs';
import { outlineFrame } from './outlineFrame.mjs';
import { createVisualRenderer, warmVisualSource } from './visualRenderer.mjs';
import './staticShoppingMap.css';

/** A location-specific visual only. No iframe, WebGL, mapping library, input controls or map clicks.
 * Roads/labels are the approved Phase 2 lightweight Canvas 2D implementation.
 * Data failures never affect the provider results. A keyed surface prevents stale imagery. */
export function StaticShoppingMap({zip,state,citySlug,areaSlug,addressPin=null,displayName,testId='static-shopping-map'}){
 const identity=mapIdentity({zip,state,citySlug,areaSlug});
 const pinKey=addressPin?.center?.join(',')||'';
 return <StaticSurface key={`${identity||'invalid'}:${pinKey}`} identity={identity} zip={zip} addressPin={addressPin} displayName={displayName} testId={testId}/>;
}
function StaticSurface({identity,zip,addressPin,displayName,testId}){
 const root=useRef(null),canvas=useRef(null);
 const [nearViewport,setNearViewport]=useState(false);
 const [size,setSize]=useState(null),[loaded,setLoaded]=useState(null),[frame,setFrame]=useState(null),[status,setStatus]=useState('loading');
 const [failedTiles,setFailedTiles]=useState(0),[roads,setRoads]=useState('loading');
 useEffect(()=>{const el=root.current;if(!el)return;const r=el.getBoundingClientRect();if(r.width>0&&r.height>0&&r.bottom>=-180&&r.top<=window.innerHeight+180){setNearViewport(true);return;}if(typeof IntersectionObserver!=='function'){setNearViewport(true);return;}const ob=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setNearViewport(true);ob.disconnect();}},{rootMargin:'180px'});ob.observe(el);return()=>ob.disconnect();},[]);
 useEffect(()=>{if(!nearViewport)return;let active=true;if(!identity){setStatus('unavailable');return;}// Metadata can arrive alongside geography; never block the satellite or provider results on it.
 warmVisualSource().catch(()=>{});let timer,attempt=0,generation=0;
 const load=()=>{if(!active)return;attempt++;const current=generation;loadOutline(identity).then(d=>{if(active&&current===generation)setLoaded(d);}).catch(()=>{if(!active||current!==generation)return;if(attempt<3){timer=setTimeout(load,attempt*1000);}else setStatus('unavailable');});};
 const recover=()=>{if(active){clearTimeout(timer);generation++;attempt=0;setStatus('loading');load();}};load();window.addEventListener('online',recover);return()=>{active=false;clearTimeout(timer);window.removeEventListener('online',recover);};},[identity,nearViewport]);
 useEffect(()=>{const el=root.current;if(!el)return;let timer;const readSize=()=>{const r=el.getBoundingClientRect();if(r.width>0&&r.height>0){const w=Math.max(160,Math.min(1100,Math.round(r.width))),h=Math.max(120,Math.min(1000,Math.round(r.height)));setSize(v=>v?.width===w&&v?.height===h?v:{width:w,height:h});}};const measure=()=>{clearTimeout(timer);timer=setTimeout(readSize,65);};readSize();const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;observer?.observe(el);window.addEventListener('resize',measure);return()=>{observer?.disconnect();window.removeEventListener('resize',measure);clearTimeout(timer);};},[]);
 const addressPoint=addressPin?.center;
 const addressLng=addressPoint?.[0],addressLat=addressPoint?.[1];
 useEffect(()=>{if(!loaded||!size)return;try{const address=addressLng!==undefined&&addressLat!==undefined?{zip,point:[addressLng,addressLat],verified:true}:null;const f=outlineFrame(loaded.record,loaded.geometry,{...size,zip:/^\d{5}$/.test(zip||'')?zip:null,address});setFrame(f);setStatus('ready');setFailedTiles(0);setRoads('loading');}catch{setFrame(null);setStatus('unavailable');}},[loaded,size,zip,addressLng,addressLat]); // Recompute only when actual coordinates change
 useEffect(()=>{if(!frame||!canvas.current)return;let active=true;const {width:w,height:h}=frame;const c=canvas.current;const ratio=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(w*ratio);c.height=Math.round(h*ratio);const ctx=c.getContext('2d');if(!ctx)return;ctx.setTransform(ratio,0,0,ratio,0,0);const renderer=createVisualRenderer(w,h);renderer.paint(ctx,frame);renderer.vectors(frame).then(v=>{if(!active)return;renderer.paint(ctx,frame,v.tiles);setRoads(v.complete?'ready':'partial');}).catch(()=>{if(active)setRoads('unavailable');});return()=>{active=false;};},[frame]);
 const label=frame?.name||displayName||identity?.split(':').at(-1)||'Selected location';
 return <div ref={root} className="fin-map-surface fin-static-shopping-map" data-testid={testId} data-map-geometry={frame?'outline':status} data-map-roads={roads} role="img" aria-label={`Satellite view of ${label}${frame?`, ${frame.kind}`:''}`}>
  {frame&&<><div className="fin-static-raster" key={`${frame.width}:${frame.height}:${frame.center.join(',')}`} aria-hidden="true">{frame.tiles.map((t,i)=><img key={`${t.z}/${t.x}/${t.y}/${i}`} src={t.url} alt="" decoding="async" loading="eager" draggable={false} onError={e=>{if(e.currentTarget.dataset.failed)return;e.currentTarget.dataset.failed='1';e.currentTarget.style.visibility='hidden';setFailedTiles(n=>n+1);}} style={{left:`${100*t.left/frame.width}%`,top:`${100*t.top/frame.height}%`,width:`${100*(t.size+.4)/frame.width}%`,height:`${100*(t.size+.4)/frame.height}%`}}/>)}</div><canvas ref={canvas} className="fin-static-overlay" aria-hidden="true"/><span className="fin-static-attribution">Imagery © Esri, Vantor, Earthstar Geographics · © OpenStreetMap contributors</span></>}
  {!frame&&<div className="fin-static-map-message"><strong>{label}</strong><span>{status==='unavailable'?'Local map unavailable':'Loading local map…'}</span></div>}
  {frame&&failedTiles>0&&<span className="fin-static-map-warning">{failedTiles>=frame.tiles.length?'Satellite imagery unavailable':'Some imagery unavailable'}</span>}
 </div>;
}

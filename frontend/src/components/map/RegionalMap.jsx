import { MapPin, MapPinOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getRouteGeographicFrame } from "./region/routeGeographicFrame.mjs";
import { MapCanvas } from "./MapCanvas";
import { ResidentialZipMap } from "./ResidentialZipMap";
import { MapControls } from "./MapOverlays";
import { MapAttribution } from "./SignalLensPanel";

/** Every regional page uses the same route-bound frame and outline. A missing
 * boundary is explicitly a point/context/unavailable state, never a national
 * or parent-city outline mislabeled as the requested place. */
export function RegionalMap({ camera = null, focus, area = null, pins = [], onPinClick, onZipClick, testId = "regional-map" }) {
  const ref = useRef(null);
  const [resolved,setResolved]=useState(null);
  const [attempt,setAttempt]=useState(0);
  const regionKey=area ? ["local",area.state,area.parentCitySlug,area.slug].join("|") : [focus?.state||"",focus?.city||"",focus?.citySlug||""].join("|");
  const zip=focus?.zip||"";
  useEffect(()=>{
    let current=true;
    getRouteGeographicFrame(focus,area).then(value=>{if(current)setResolved({key:regionKey,...value});}).catch(()=>{if(current)setResolved({key:regionKey,kind:'unavailable'});});
    return()=>{current=false;};
    // Route identity is the dependency, not an object recreated by React.
  },[regionKey,attempt]); // eslint-disable-line react-hooks/exhaustive-deps
  const data=resolved?.key===regionKey?resolved:null;
  const label=zip?`ZIP ${zip} — ${[focus?.city,focus?.state].filter(Boolean).join(', ')}`:area?.name?[area.name,area.state].filter(Boolean).join(', '):[focus?.city,focus?.state].filter(Boolean).join(', ');
  if(/^\d{5}$/.test(zip))return <div className="fin-map-surface relative h-full min-h-0 w-full overflow-hidden" data-testid={`${testId}-shell`} data-map-geometry="zip-selection"><ResidentialZipMap key={zip} zip={zip} city={focus?.city} state={focus?.state} fallbackCenter={pins.find(p=>p.id===zip)?.center||focus?.camera?.center}/></div>;
  if(!data||data.kind==='unavailable')return <div className="fin-regional-map-empty" data-testid={`${testId}-shell`} data-map-geometry={data?'unavailable':'loading'} role="status">
    <MapPinOff size={28} aria-hidden="true"/><strong>{data?'Local boundary unavailable':`Locating ${label}…`}</strong><span>{data?`We do not have a verified geographic view for ${label}. Explore provider options or search an exact ZIP.`:'Loading source-backed geographic data.'}</span>{data&&<button type="button" className="fin-map-retry" onClick={()=>{setResolved(null);setAttempt(n=>n+1)}}>Retry map</button>}
  </div>;
  const activeCamera=data.camera||camera||null;
  const activeRegion=zip?null:data.region;
  const localCenter=data.localityPoint||activeCamera?.center;
  const localPin=Array.isArray(localCenter)&&localCenter.length===2&&localCenter.every(Number.isFinite)?[{id:'locality-point',center:localCenter,label:area?.name||focus?.city||label,sublabel:data.kind==='point'||data.kind==='zcta-list'?'Approximate area location':'Geographic area reference'}]:[];
  const activePins=[...localPin,...pins.filter(p=>p.id!=='locality-point')];
  return <div className="fin-map-surface relative h-full min-h-0 w-full overflow-hidden bg-[var(--fin-map-bg)]" data-testid={`${testId}-shell`} data-map-geometry={zip?'zip-selection':data.kind}>
    <MapCanvas key={`${regionKey}|${zip}`} ref={ref} camera={activeCamera} focus={zip?focus:undefined} region={activeRegion} pins={activePins} recoveryLabel={label} onPinClick={p=>{if(p.id!=='locality-point')onPinClick?.(p);}} onZipClick={onZipClick} basemap="satellite" lens="night" testId={testId} />
    <div className="fin-map-location-pill" title={label}><MapPin size={16} aria-hidden="true"/><span>{label}</span></div>
    {!zip&&<div className="fin-map-boundary-label">{data.label}</div>}
    <div className="fin-map-control-stack pointer-events-auto absolute right-2 top-2 z-10 sm:right-3 sm:top-3">
      <MapControls mapRef={ref} onRecenter={()=>{if(zip)ref.current?.focusMarket?.({...focus,camera:activeCamera});else if(activeCamera)ref.current?.flyTo(activeCamera);}} scope={testId}/>
    </div>
    <MapAttribution basemap="satellite"/>
  </div>;
}

import { useCallback, useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
/** ZIP widget is the authoritative ZIP satellite renderer. Street coordinates stay in memory. */
export function ResidentialZipMap({ zip, city = "", state = "", fallbackCenter = null, addressPin = null }) {
  const frame = useRef(null);
  const [attempt,setAttempt]=useState(0);
  const [status,setStatus]=useState("loading");
  const key=`${zip}:${attempt}`;
  const [initialSrc] = useState(() => `/zip-map/map-widget.html?zip=${encodeURIComponent(zip)}`);
  const previous=useRef(null);
  const live=useRef({zip,addressPin}); live.current={zip,addressPin};
  const sync=useCallback(()=>{try{const w=frame.current?.contentWindow; if(w?.FIN_MAP_WIDGET){w.FIN_MAP_WIDGET.setZip(live.current.zip,live.current.addressPin);return true;}}catch{} return false;},[]);
  useEffect(()=>{
    setStatus("loading");
    const onMessage=e=>{if(e.origin!==window.location.origin||e.source!==frame.current?.contentWindow||e.data?.type!=="FIN_ZIP_MAP_STATE"||e.data.zip!==zip)return;
      if(["ready","degraded","error"].includes(e.data.status))setStatus(e.data.status);};
    window.addEventListener("message",onMessage);
    if(previous.current!==key){previous.current=key;if(!sync()&&frame.current)frame.current.src=`/zip-map/map-widget.html?zip=${encodeURIComponent(zip)}`;}
    const timer=setTimeout(()=>setStatus(v=>v==="loading"?"error":v),22000);
    return()=>{clearTimeout(timer);window.removeEventListener("message",onMessage);};
  },[key,zip,sync]); // route identity and retry reset watchdog
  useEffect(()=>{try{frame.current?.contentWindow?.FIN_MAP_WIDGET?.setAddressPin(addressPin);}catch{}},[addressPin]);
  const hasPoint=Array.isArray(addressPin?.center||fallbackCenter)&&(addressPin?.center||fallbackCenter).length===2&&(addressPin?.center||fallbackCenter).every(Number.isFinite);
  return <div className="fin-zip-frame" style={{position:"relative",width:"100%",height:"100%",background:"#0b202a"}}>
    <iframe key={attempt} ref={frame} src={attempt?`/zip-map/map-widget.html?zip=${encodeURIComponent(zip)}`:initialSrc}
      onLoad={()=>{sync();}} onError={()=>setStatus("error")} title={`Satellite map of ZIP ${zip}${city ? `, ${city}` : ""}${state ? `, ${state}` : ""}`}
      aria-label={`Geographic ZIP map ${zip}`} loading="eager" data-testid="residential-zip-map"
      style={{display:"block",width:"100%",height:"100%",border:0,background:"#0b202a"}} />
    {status==="error"&&<div className="fin-map-recovery" role="status">
      {hasPoint&&<MapPin size={38} aria-hidden="true"/>}<strong>{addressPin?"Approximate street location":`ZIP ${zip}`}</strong>
      <span>Map imagery unavailable. Internet options are still available.</span><button type="button" onClick={()=>{setStatus("loading");setAttempt(n=>n+1);}}>Retry map</button>
    </div>}
  </div>;
}

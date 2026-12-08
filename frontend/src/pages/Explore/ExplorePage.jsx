import {priorityCityLinks} from '@/content/marketClusterLinks.mjs';
import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import "../NationalShopping.css";
import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, MapPinned } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { MapCanvas } from "@/components/map/MapCanvas";
import { MapControls } from "@/components/map/MapOverlays";
import { SignalLensPanel, MapAttribution } from "@/components/map/SignalLensPanel";
import { LocationSearch } from "@/components/search/LocationSearch";
import { MapHeroLocationSearch } from "@/components/search/MapHeroLocationSearch";
import { DemoBadge } from "@/components/layout/Primitives";
import { US_STATES } from "@/config/states";
import { mapTheme } from "@/config/mapTheme";
import { Seo } from "@/seo/Seo";
import { readAddressMapPin, clearAddressMapPin } from "@/data/client/addressMapPin.mjs";
import { getRouteGeographicFrame } from "@/components/map/region/routeGeographicFrame.mjs";

/** Full-screen geographic explorer: search moves the camera; pins open market pages. */
function InteractiveCoverage({ mode = "explore" }) {
  const res = useResource(loaders.explore());
  const [params] = useSearchParams();
  const mapRef = useRef(null);
  const [focus, setFocus] = useState(null);
  const [target, setTarget] = useState(null);
  const [localFrame,setLocalFrame]=useState(null);
  const [notice,setNotice]=useState("");
  const focusEpoch=useRef(0);
  const [basemap, setBasemap] = useState("satellite");
  const [lens, setLens] = useState("off");
  const [engine, setEngine] = useState(null);
  const [lensStatus,setLensStatus]=useState(null);
  const zips = useMemo(() => res.data?.lookup?.zips || [], [res.data]);
  // Vector ZIP boundaries remain clickable; avoid thousands of national DOM markers.
  const pins = useMemo(() => [], []);
  const onSelect = async (s) => {
    const epoch=++focusEpoch.current;setNotice("");setLocalFrame(null);
    const z = s.zip ? zips.find((x) => x.zip === s.zip) : null;
    const addressSelected=s.kind === "address" || s.addressSearch === true;
    if(!addressSelected)clearAddressMapPin();
    const street=addressSelected&&s.zip?readAddressMapPin(s.zip):null;
    const center = s.center || z?.center;
    setFocus(s.zip ? { zip: s.zip, label: z ? `${z.area_label}, ${z.state}` : s.label, href: s.href, addressSearch: s.kind === "address" || s.addressSearch === true } : { label: s.label, href: s.href });
    if(street){setTarget(null);setLocalFrame({camera:{center:street.center,zoom:13},region:s.zip?{kind:"zcta-list",zips:[s.zip],state:z?.state||s.state,city:z?.city}:null,localityPoint:street.center,label:street.label});setNotice("Approximate street location · confirm service at your address");return;}
    const path=String(s.href||'').split('?')[0].split('/');
    if(s.kind==='city'||s.kind==='state'||s.kind==='area'){
      const st=(s.state||path[2]||'').toUpperCase(),slug=path[3];
      const area=s.kind==='area'?{state:st,parentCitySlug:slug,slug:path.at(-1),name:s.label}:null;
      setTarget(null);
      try{const f=await getRouteGeographicFrame({state:st,city:s.kind==='city'?s.label:undefined,citySlug:s.kind==='city'?slug:undefined},area);if(epoch!==focusEpoch.current)return;if(f.camera){setLocalFrame(f);setNotice(f.label);}else setNotice('Verified local map unavailable. Open the location to explore providers.');}catch{if(epoch===focusEpoch.current)setNotice('Local map data could not load. Open the location to explore providers.');}
      return;
    }
    setTarget({zip:s.zip,state:s.state,camera:center?{center,zoom:11}:undefined});
  };
  const selectedCenter=localFrame?.localityPoint||localFrame?.camera?.center||target?.camera?.center;
  const selectedPins=useMemo(()=>Array.isArray(selectedCenter)&&selectedCenter.length===2&&selectedCenter.every(Number.isFinite)?[{id:'locality-point',center:selectedCenter,label:localFrame?.label==='Approximate street location'?'Approximate street':focus?.zip||focus?.label||'Selected location',sublabel:'Geographic reference'}]:[],[selectedCenter,focus?.zip,focus?.label,localFrame?.label]);
  const shownPins=useMemo(()=>selectedPins.length?[...selectedPins,...pins.filter(p=>p.id!==focus?.zip)]:pins,[selectedPins,pins,focus?.zip]);
  const title = mode === "explore" ? "SIGNAL Coverage Explorer" : "Find Internet";
  return (
    <>
      <section className="relative h-[calc(100vh-64px)] min-h-[560px]" data-testid={`${mode}-page`}>
        <MapCanvas ref={mapRef} camera={localFrame?.camera||mapTheme.initialCamera} region={localFrame?.region||null} focus={target} basemap={basemap} lens={lens} onEngine={setEngine} onLensStatus={setLensStatus} onZipClick={zip=>onSelect({kind:"zip",zip,label:zip,href:`/zip/${zip}`})} onStateSelection={state=>onSelect({kind:"state",state,label:state,href:`/internet/${state.toLowerCase()}`})} pins={shownPins} activePinId={selectedPins.length?"locality-point":focus?.zip} recoveryLabel={focus?.label||""} onPinClick={(p) => p.id!=="locality-point"&&onSelect({ kind: "zip", zip: p.id, center: p.center, href: `/zip/${p.id}`, label: p.id })} testId={`${mode}-map`} />
        <div className="absolute inset-x-3 top-3 z-10 sm:left-6 sm:right-auto sm:top-6 sm:w-[390px]">
          <div className="rounded-xl border border-line bg-white p-3 shadow-float">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-extrabold">{title}</h2>{res.data?.lookup?._fixture && <DemoBadge />}<MapHeroLocationSearch testId={`${mode}-change-location`} closeKey={focus}><LocationSearch variant="compact" placeholder="City, neighborhood, ZIP or address" buttonLabel="Search" onSelect={onSelect} testPrefix={`${mode}-search`} defaultValue={params.get("q") || ""} /></MapHeroLocationSearch></div>
            {notice&&<p className="mt-2 text-xs text-slate" role="status">{notice}</p>}
            {focus && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-md bg-ice p-3" data-testid={`${mode}-focus`}>
                <div><p className="font-mono text-[10px] font-bold uppercase tracking-wider text-electric">Selected</p><p className="font-semibold text-ink">{focus.zip ? `${focus.zip} · ` : ""}{focus.label}</p></div>
                <Link to={focus.href} state={focus.addressSearch ? {addressSearch:true, geographicLookupZip:focus.zip} : null} className="fin-btn-primary fin-btn-sm" data-testid={`${mode}-open-market`}>View options <ArrowRight className="h-4 w-4" /></Link>
              </div>
            )}
          </div>
        </div>
        <div className="absolute bottom-10 right-4 z-10 flex flex-col items-end gap-2 sm:bottom-auto sm:top-6">
          <MapControls mapRef={mapRef} onRecenter={() => { ++focusEpoch.current;setTarget(null);setLocalFrame(null);setFocus(null);clearAddressMapPin();setNotice("");mapRef.current?.home(); }} scope={`${mode}-map`} />
          <div><SignalLensPanel lens={lens} onLens={setLens} basemap={basemap} onBasemap={setBasemap} status={engine} lensStatus={lensStatus} onRetry={()=>mapRef.current?.retryLens()} scope={`${mode}-map`} defaultOpen={false} /></div>
        </div>
        <MapAttribution basemap={basemap} />
      </section>
    </>
  );
}


export default function ExplorePage({mode="find"}) {
  const [params] = useSearchParams();
  const [showMap,setShowMap] = useState(false);
  const coverage=mode==="explore";
  return <>
    <Seo title={coverage?"Explore Internet Coverage by Location":"Internet Providers by Address or ZIP Code | Check Availability"} description={coverage?"Explore reported internet network coverage by city and ZIP code.":"Find internet providers for your address or ZIP code, compare local WiFi plans and request service."} path={`/${mode}`} />
    <section className="fin-national-hero fin-discovery-hero bg-ink text-white py-8 sm:py-12"><div className="fin-container max-w-4xl">
      <p className="text-sm font-semibold text-electric">{coverage?"Local internet coverage":"Find your next internet plan"}</p>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl" style={{color:'#fff'}}>{coverage?"Explore internet coverage":"Find internet providers by address or ZIP code"}</h1>
      <div className="mt-4 rounded-xl bg-white p-3 text-ink sm:p-5"><LocationSearch variant="hero" defaultValue={params.get('q')||''} buttonLabel="Find Internet" testPrefix={`${mode}-search`} /></div>
      {!coverage&&<p className="mt-4 text-sm text-slate-200">Compare plans near you. Confirm service at your address before ordering.</p>}<div className="mt-5 flex flex-wrap gap-5"><Link className="font-semibold text-white underline underline-offset-4" to="/providers">Browse providers</Link><Link className="font-semibold text-white underline underline-offset-4" to="/compare">Compare providers</Link></div>
    </div></section>
    <section className="fin-container fin-state-directory py-8 sm:py-12"><h2 className="fin-h2">Browse internet by state</h2><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Object.entries(US_STATES).filter(([code])=>code!=='AS').sort((a,b)=>String(a[1]).localeCompare(String(b[1]))).map(([code,name])=><Link key={code} to={`/internet/${code.toLowerCase()}`} className="fin-state-directory-link rounded-lg border border-line bg-white px-3 py-2 font-semibold text-ink hover:border-electric">{name}</Link>)}</div>
    {coverage&&<div className="fin-coverage-note"><h2>Interactive coverage map</h2><p>Explore reported network coverage on the map, or choose a state above for local providers and plans.</p><button type="button" onClick={()=>setShowMap(v=>!v)} className="fin-btn-secondary mt-8" aria-expanded={showMap}><MapPinned size={18} aria-hidden="true"/> {showMap?'Close interactive map':'Open interactive map'}</button></div>}</section>
    {coverage&&priorityCityLinks(canonicalNavigation.has).length>0&&<section className="fin-container pb-8 sm:pb-12" data-testid="priority-city-links"><h2 className="fin-h2">Explore internet plans in popular cities</h2><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{priorityCityLinks(canonicalNavigation.has).map(x=><Link key={x.to} to={x.to} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-ink hover:border-electric">{x.label} →</Link>)}</div></section>}
    {coverage&&showMap&&<InteractiveCoverage mode="explore"/>}
  </>;
}

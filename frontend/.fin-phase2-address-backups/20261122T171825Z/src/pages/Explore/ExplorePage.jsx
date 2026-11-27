import { useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { MapCanvas } from "@/components/map/MapCanvas";
import { MapControls } from "@/components/map/MapOverlays";
import { SignalLensPanel, MapAttribution } from "@/components/map/SignalLensPanel";
import { LocationSearch } from "@/components/search/LocationSearch";
import { DemoBadge } from "@/components/layout/Primitives";
import { mapTheme } from "@/config/mapTheme";
import { Seo } from "@/seo/Seo";

/** Full-screen geographic explorer: search moves the camera; pins open market pages. */
export default function ExplorePage({ mode = "find" }) {
  const res = useResource(loaders.explore());
  const [params] = useSearchParams();
  const mapRef = useRef(null);
  const [focus, setFocus] = useState(null);
  const [target, setTarget] = useState(null);
  const [basemap, setBasemap] = useState("light");
  const [lens, setLens] = useState("auto");
  const [engine, setEngine] = useState(null);
  const zips = useMemo(() => res.data?.lookup?.zips || [], [res.data]);
  const pins = useMemo(() => zips.filter((z) => z.center).map((z) => ({ id: z.zip, center: z.center, label: z.zip, sublabel: `${z.area_label}, ${z.state}` })), [zips]);
  const onSelect = (s) => {
    const z = s.zip ? zips.find((x) => x.zip === s.zip) : zips.find((x) => `${x.city}, ${x.state}` === s.label);
    const center = s.center || z?.center;
    setFocus(z ? { zip: z.zip, label: `${z.area_label}, ${z.state}`, href: s.href } : { label: s.label, href: s.href });
    const city = s.kind === "city" ? s.label.split(",")[0] : undefined;
    setTarget({ zip: s.kind === "zip" || s.kind === "address" ? s.zip : undefined, state: s.state, city, camera: center ? { center, zoom: s.kind === "state" ? 6 : s.kind === "city" ? 10 : 11, pitch: 30 } : undefined });
  };
  const title = mode === "explore" ? "Explore Coverage" : "Find Internet";
  return (
    <>
      <Seo title={`${title} — Interactive Internet Map`} description="Search any address, ZIP, city or state and explore reported internet networks on an interactive map." path={`/${mode}`} />
      <section className="relative h-[calc(100vh-64px)] min-h-[560px]" data-testid={`${mode}-page`}>
        <MapCanvas ref={mapRef} camera={mapTheme.initialCamera} focus={target} basemap={basemap} lens={lens} onEngine={setEngine} pins={pins} activePinId={focus?.zip} onPinClick={(p) => onSelect({ kind: "zip", zip: p.id, center: p.center, href: `/zip/${p.id}`, label: p.id })} testId={`${mode}-map`} />
        <div className="absolute inset-x-3 top-3 z-10 sm:left-6 sm:right-auto sm:top-6 sm:w-[480px]">
          <div className="rounded-xl border-2 border-ink bg-white p-4 shadow-float sm:p-5">
            <div className="mb-3 flex items-center justify-between"><h1 className="font-display text-2xl font-extrabold">{title}</h1>{res.data?.lookup?._fixture && <DemoBadge />}</div>
            <LocationSearch variant="compact" buttonLabel="Go" onSelect={onSelect} testPrefix={`${mode}-search`} defaultValue={params.get("q") || ""} />
            {focus && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-md bg-ice p-3" data-testid={`${mode}-focus`}>
                <div><p className="font-mono text-[10px] font-bold uppercase tracking-wider text-electric">Selected</p><p className="font-semibold text-ink">{focus.zip ? `${focus.zip} · ` : ""}{focus.label}</p></div>
                <Link to={focus.href} className="fin-btn-primary fin-btn-sm" data-testid={`${mode}-open-market`}>View options <ArrowRight className="h-4 w-4" /></Link>
              </div>
            )}
          </div>
        </div>
        <div className="absolute bottom-10 right-4 z-10 flex flex-col items-end gap-2 sm:bottom-auto sm:top-6">
          <MapControls mapRef={mapRef} onRecenter={() => { setTarget(null); mapRef.current?.home(); }} scope={`${mode}-map`} />
          <div className="hidden sm:block"><SignalLensPanel lens={lens} onLens={setLens} basemap={basemap} onBasemap={setBasemap} status={engine} scope={`${mode}-map`} defaultOpen={mode === "explore"} /></div>
        </div>
        <MapAttribution basemap={basemap} />
      </section>
    </>
  );
}

import { useState } from "react";
import { Globe2, Satellite, Map as MapIcon, Radio, ChevronDown } from "lucide-react";

/**
 * FIN-styled control surface for the SIGNAL engine's own features:
 * geographic lens (SignalNightCoverage modes), basemap (light vector vs SIGNAL V19 satellite),
 * USA home flight and current-view readout — mirroring the original SignalMapHero.
 */
export const LENSES = [
  ["auto", "Auto"],
  ["night", "Combined networks"],
  ["fiber", "Fiber"],
  ["cable", "Cable"],
  ["fixed_wireless", "Wireless / 5G"],
  ["satellite", "Satellite"],
  ["dsl", "DSL / copper"],
  ["broadband", "Broadband"],
  ["off", "Base only"],
];

export function SignalLensPanel({ lens, onLens, basemap, onBasemap, status, lensStatus, onRetry, scope = "map", defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const swatches={fiber:"#0CAD81",cable:"#0891B2",fixed_wireless:"#7C3AED",satellite:"#94A3B8",dsl:"#EA580C"};
  const aggregate=Object.hasOwn(swatches,lens)&&["fixed_wireless","satellite","dsl"].includes(lens);
  const current = LENSES.find(([v]) => v === lens)?.[1];
  return (
    <div className="fin-map-glass w-[230px] max-w-[calc(100vw-32px)] rounded-lg p-2.5" data-testid={`${scope}-signal-panel`}>
      <p className="flex items-center gap-1.5 px-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f3fcfb]">
        <span className="fin-live" aria-hidden="true" /> Coverage explorer
      </p>
      <div className="mt-2 grid grid-cols-2 rounded-md border border-white/30 p-0.5" role="radiogroup" aria-label="Basemap">
        {[["light", "Map", MapIcon], ["satellite", "Satellite", Satellite]].map(([v, l, Icon]) => (
          <button key={v} type="button" role="radio" aria-checked={basemap === v} onClick={() => onBasemap(v)} className={`flex h-8 items-center justify-center gap-1.5 rounded text-[13px] font-semibold ${basemap === v ? "bg-electric text-white" : "text-[#f3fcfb] hover:bg-white/15"}`} data-testid={`${scope}-basemap-${v}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {l}
          </button>
        ))}
      </div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="mt-2 flex h-9 w-full items-center justify-between rounded-md border border-white/30 px-2.5 text-left hover:border-[#61e4c3]" data-testid={`${scope}-lens-toggle`}>
        <span><span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-[#bfd7da]">Geographic lens</span><span className="block text-[13px] font-semibold leading-tight text-white">{current}</span></span>
        <ChevronDown className={`h-4 w-4 text-white transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      {open && (
        <>
          <div className="mt-1.5 grid max-h-[36vh] grid-cols-1 gap-1 overflow-y-auto" role="radiogroup" aria-label="Geographic lens">
            {LENSES.map(([v, l]) => (
              <button key={v} type="button" role="radio" aria-checked={lens === v} onClick={() => onLens(v)} className={`flex min-h-[44px] items-center justify-between rounded-md border px-2 text-left text-[12px] font-semibold transition-colors ${lens === v ? "border-[#61e4c3] bg-electric text-white" : "border-white/25 text-[#f3fcfb] hover:bg-white/15"}`} data-testid={`${scope}-lens-${v}`}>
                <span className="flex min-w-0 items-center gap-1"><span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{background:swatches[v]||"transparent"}}/><span className="truncate">{l}</span></span>{lens === v && <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] leading-snug text-[#bfd7da]">{aggregate ? "FCC ZIP reporting · Dec 2025. Brighter areas indicate the strongest individual reported footprint. Wireless includes reported fixed wireless; 5G is not separately mapped." : "Reported network patterns from FCC data. Green: fiber · cyan: cable · violet: wireless in the combined satellite radar view."}</p>
          {aggregate&&lensStatus?.mode===lens&&<p role="status" className="mt-1 text-xs text-white">{lensStatus.state==="loading"?"Loading coverage…":lensStatus.state==="unavailable"?<>Coverage data unavailable. <button type="button" className="underline" onClick={onRetry}>Retry</button></>:"ZIP coverage layer configured"}</p>}
        </>
      )}
      <p title="Coverage layers appear when the existing PMTiles source is configured." className="mt-2 border-t border-white/25 px-1 pt-2 text-[11px] leading-snug text-[#bfd7da]" data-testid={`${scope}-signal-status`}>
        <Globe2 className="mr-1 inline h-3 w-3" aria-hidden="true" />
        {status?.tilesConnected ? "Coverage data configured" : "Coverage data not configured"}
      </p>
    </div>
  );
}

export function MapAttribution({ basemap }) {
  return (
    <span className="pointer-events-none absolute bottom-1 left-1/2 hidden -translate-x-1/2 rounded bg-[var(--fin-map-panel)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d5efec] md:block" data-testid="map-signal-attribution">
      MapLibre · {basemap === "satellite" ? "Imagery © Esri" : "Basemap © OpenFreeMap / OSM"} · Coverage: FCC · Boundaries: U.S. Census
    </span>
  );
}

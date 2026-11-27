import { useEffect, useState } from "react";
import { Plus, Minus, Compass, LocateFixed, Layers, GitCompare, X } from "lucide-react";
import { TECH_META } from "@/config/technologies";
import { mapTheme } from "@/config/mapTheme";
import { useSelection } from "@/hooks/useSelection";
import { fmtMbps, fmtPct } from "@/components/providers/ProviderMark";
import { ProviderAction } from "@/components/providers/ProviderAction";

const ctlBtn = "fin-map-glass-button grid h-10 w-10 place-items-center rounded-md transition-colors";

export function MapControls({ mapRef, onRecenter, scope = "map" }) {
  return (
    <div className="fin-map-glass flex flex-col gap-1 rounded-lg p-1" role="group" aria-label="Map controls" data-testid={`${scope}-controls`}>
      <button type="button" className={ctlBtn} onClick={() => mapRef.current?.zoomBy(1)} aria-label="Zoom in" data-testid={`${scope}-zoom-in`}><Plus className="h-5 w-5" /></button>
      <button type="button" className={ctlBtn} onClick={() => mapRef.current?.zoomBy(-1)} aria-label="Zoom out" data-testid={`${scope}-zoom-out`}><Minus className="h-5 w-5" /></button>
      <div className="mx-2 h-px bg-white/25" />
      <button type="button" className={ctlBtn} onClick={() => mapRef.current?.resetNorth()} aria-label="Reset bearing" data-testid={`${scope}-reset-north`}><Compass className="h-5 w-5" /></button>
      {onRecenter && <button type="button" className={ctlBtn} onClick={onRecenter} aria-label="Recenter on market" data-testid={`${scope}-recenter`}><LocateFixed className="h-5 w-5" /></button>}
    </div>
  );
}

/** Legend explains exactly what is drawn — and states plainly when no coverage geometry is active. */
export function MapLegend({ layers, options, openOnDesktop = false }) {
  const { selection } = useSelection();
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!openOnDesktop || typeof window === "undefined") return;
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setExpanded(media.matches);
    sync();
    media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, [openOnDesktop]);
  const active = layers.filter((l) => l.available);
  const c = selection.compare;
  return (
    <div className="fin-map-glass w-[220px] rounded-lg p-2" data-testid="map-legend">
      <button type="button" onClick={() => setExpanded(o=>!o)} aria-expanded={expanded} className="flex w-full items-center justify-between gap-2 text-xs font-bold text-white" data-testid="map-legend-toggle"><span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5" /> Coverage legend</span><span className="text-[#61e4c3]">{expanded ? "Hide" : "Show"}</span></button>
      {expanded && <><ul className="mt-2 space-y-1.5 text-[12px] text-[#f3fcfb]">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full border-2 border-white bg-electric ring-2 ring-electric" /> Selected ZIP market</li>
        {c.enabled ? (
          <>
            <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm" style={{ background: mapTheme.compareA }} /> A · {options.find((o) => o.providerId === c.a)?.name || "Choose network"}</li>
            <li className="flex items-center gap-2"><span className="h-3 w-5 rounded-sm" style={{ background: mapTheme.compareB }} /> B · {options.find((o) => o.providerId === c.b)?.name || "Choose network"}</li>
          </>
        ) : (
          Object.entries(TECH_META).filter(([t]) => t !== "other").map(([t, m]) => (
            <li key={t} className={`flex items-center gap-2 ${selection.technologies.length && !selection.technologies.includes(t) ? "opacity-40" : ""}`}>
              <span className="h-3 w-5 rounded-sm" style={{ background: m.color }} /> {m.label} coverage
            </li>
          ))
        )}
      </ul>
      <p className="mt-2 border-t border-white/25 pt-2 text-[12px] leading-snug text-[#bfd7da]" data-testid="map-legend-layer-status">
        {active.length ? `${active.length} detailed coverage layer${active.length > 1 ? "s" : ""} active.` : "Explore ZIP-area network information on the map."}
      </p></>}
    </div>
  );
}

export function SelectedProviderCard({ option, layer, onCheck, zip = "", state = "", intent = "", compact = false }) {
  const { selectProvider } = useSelection();
  if (!option) return null;
  return (
    <div className={`fin-map-glass rounded-lg p-2.5 animate-rise ${compact ? "w-full max-w-[300px]" : "w-[235px]"}`} data-testid={compact ? "map-selected-provider-mobile" : "map-selected-provider"}>
      <div className="flex items-start justify-between gap-2">
        <div>
          {!compact && <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#61e4c3]">Selected provider</p>}
          <p className={`font-display font-bold text-white ${compact ? "text-sm" : "text-lg"}`}>{option.name}</p>
        </div>
        <button type="button" onClick={() => selectProvider(option.providerId)} className="fin-map-glass-button grid h-8 w-8 place-items-center rounded-md" aria-label="Clear provider selection" data-testid="map-selected-provider-clear"><X className="h-4 w-4" /></button>
      </div>
      {!compact && <dl className="mt-1.5 grid grid-cols-3 gap-1 text-white">
        <div><dt className="text-[10px] font-bold uppercase text-[#bfd7da]">Download</dt><dd className="fin-mono-num text-sm">{fmtMbps(option.maxDownMbps)}</dd></div>
        <div><dt className="text-[10px] font-bold uppercase text-[#bfd7da]">Up</dt><dd className="fin-mono-num text-sm">{fmtMbps(option.maxUpMbps)}</dd></div>
        <div><dt className="text-[10px] font-bold uppercase text-[#bfd7da]">Area</dt><dd className="fin-mono-num text-sm">{fmtPct(option.reportedCoveragePct)}</dd></div>
      </dl>}
      {!compact && <p className={`mt-2 rounded-md px-2.5 py-1.5 text-[12px] font-medium ${layer?.available ? "bg-[#105747] text-[#d9fff2]" : "bg-[#674019] text-[#fff0dd]"}`} data-testid="map-selected-provider-layer-status">
        {layer?.available ? `Coverage layer active${layer.sourcePeriod ? ` · ${layer.sourcePeriod}` : ""}` : "Explore this ZIP-area network"}
      </p>}
      <ProviderAction option={option} onCheck={onCheck} zip={zip} state={state} page="zip-map" intent={intent} compact
        className="fin-results-order-button mt-2"
        testId={compact ? "map-selected-provider-mobile-action" : "map-selected-provider-action"} />
    </div>
  );
}

/** Compare mode: pick network A and B, then toggle A / both / B layer views on the map. */
export function ComparePanel({ options }) {
  const { selection, setCompare } = useSelection();
  const c = selection.compare;
  if (!c.enabled) {
    return (
      <button type="button" onClick={() => setCompare({ enabled: true, a: c.a || options[0]?.providerId || null, b: c.b || options[1]?.providerId || null })} className="fin-map-glass fin-map-glass-button fin-btn h-11 rounded-lg px-4" data-testid="map-compare-toggle">
        <GitCompare className="h-4 w-4" aria-hidden="true" /> Compare mode
      </button>
    );
  }
  const sel = (key, color) => (
    <label className="flex items-center gap-2">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded font-mono text-[11px] font-bold text-white" style={{ background: color }}>{key.toUpperCase()}</span>
      <select value={c[key] || ""} onChange={(e) => setCompare({ [key]: e.target.value })} className="h-9 w-full rounded-md border-2 border-line-strong bg-white px-2 text-sm font-semibold text-ink" aria-label={`Network ${key.toUpperCase()}`} data-testid={`map-compare-select-${key}`}>
        {options.map((o) => <option key={o.providerId} value={o.providerId}>{o.name}</option>)}
      </select>
    </label>
  );
  return (
    <div className="fin-map-glass w-[300px] rounded-lg p-3 animate-rise" data-testid="map-compare-panel">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-white">Compare networks</p>
        <button type="button" onClick={() => setCompare({ enabled: false })} className="text-xs font-semibold text-[#61e4c3] underline" data-testid="map-compare-close">Exit</button>
      </div>
      <div className="space-y-2">{sel("a", mapTheme.compareA)}{sel("b", mapTheme.compareB)}</div>
      <div className="mt-3 grid grid-cols-3 rounded-md border border-white/25 p-0.5" role="radiogroup" aria-label="Layer view">
        {[["a", "A only"], ["both", "Overlay"], ["b", "B only"]].map(([v, l]) => (
          <button key={v} type="button" role="radio" aria-checked={c.view === v} onClick={() => setCompare({ view: v })} className={`h-8 rounded text-[13px] font-semibold ${c.view === v ? "bg-electric text-white" : "text-[#f3fcfb] hover:bg-white/15"}`} data-testid={`map-compare-view-${v}`}>{l}</button>
        ))}
      </div>
    </div>
  );
}

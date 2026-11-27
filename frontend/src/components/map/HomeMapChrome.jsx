import { useState } from "react";
import { ChevronDown, Layers3, LocateFixed, Minus, Plus } from "lucide-react";
import { TECH_META } from "@/config/technologies";

/** A deliberately minimal national map UI: data coverage is ON on arrival.
 * The original SIGNAL renderer and source-backed network data remain untouched.
 */
export function HomeMapChrome({ mapRef, visible, onVisibleChange }) {
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  return (
    <>
      <div className="pointer-events-auto absolute right-3 top-3 z-20 flex flex-col items-end gap-2 sm:right-5 sm:top-5" data-testid="home-map-chrome">
        <button
          type="button"
          className="fin-map-glass fin-map-glass-button flex h-10 items-center gap-2 rounded-xl px-3 text-[13px] font-semibold sm:h-11 sm:px-4"
          aria-expanded={open}
          aria-controls="home-map-layers-menu"
          onClick={() => setOpen(o => !o)}
          data-testid="home-map-layers-toggle"
        >
          <Layers3 className="h-4 w-4 text-[#61e4c3]" aria-hidden="true" /> Layers
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        {open && (
          <div id="home-map-layers-menu" className="fin-map-glass w-[205px] rounded-xl p-3 text-[12px]" data-testid="home-map-layers-menu">
            <label className="flex cursor-pointer items-center gap-2 font-semibold">
              <input type="checkbox" className="h-4 w-4 accent-[#0cad81]" checked={visible} onChange={e => onVisibleChange(e.target.checked)} data-testid="home-map-show-coverage" />
              Show network coverage
            </label>
            <button type="button" className="mt-2 text-left text-[11px] text-[#9ff5dc] underline underline-offset-2" onClick={() => setHelp(v => !v)} aria-expanded={help}>About the colors</button>
            {help && <p className="mt-2 leading-relaxed text-[#d5efec]">Map colors show fiber, cable, and fixed-wireless network reports.</p>}
          </div>
        )}
        <div className="fin-map-glass hidden flex-col rounded-xl p-1 sm:flex" role="group" aria-label="Map zoom controls" data-testid="home-map-zoom-controls">
          <button type="button" className="fin-map-glass-button grid h-9 w-9 place-items-center rounded-md" onClick={() => mapRef.current?.zoomBy(1)} aria-label="Zoom in" data-testid="home-map-zoom-in"><Plus className="h-5 w-5" /></button>
          <button type="button" className="fin-map-glass-button grid h-9 w-9 place-items-center rounded-md" onClick={() => mapRef.current?.zoomBy(-1)} aria-label="Zoom out" data-testid="home-map-zoom-out"><Minus className="h-5 w-5" /></button>
          <div className="mx-1 h-px bg-white/20" />
          <button type="button" className="fin-map-glass-button grid h-9 w-9 place-items-center rounded-md" onClick={() => mapRef.current?.home()} aria-label="Show United States" data-testid="home-map-recenter"><LocateFixed className="h-4 w-4" /></button>
        </div>
      </div>
      {visible && (
        <div className="fin-map-glass pointer-events-none absolute bottom-4 right-3 z-10 rounded-xl px-3 py-2.5 sm:bottom-6 sm:right-5 sm:px-4" aria-label="Network technology colors" data-testid="home-map-technology-legend">
          <div className="grid grid-cols-3 gap-x-3 text-[11px] font-semibold text-white sm:grid-cols-1 sm:gap-y-2 sm:text-[13px]">
            {[["fiber", "Fiber"], ["cable", "Cable"], ["fixed_wireless", "Wireless"]].map(([key, label]) => (
              <span key={key} className="flex items-center gap-1.5 sm:gap-2"><span className="h-3 w-3 shrink-0 rounded-[3px] sm:h-3.5 sm:w-3.5" style={{ backgroundColor: TECH_META[key].color }} />{label}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

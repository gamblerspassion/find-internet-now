import { useState } from "react";
import { ChevronUp, List, Map as MapIcon } from "lucide-react";

/** Mobile bottom sheet that floats provider options over the map with peek / half / full snaps. */
export function BottomSheet({ title, count, children }) {
  const [snap, setSnap] = useState("half");
  const heights = { peek: "h-[88px]", half: "h-[52%]", full: "h-[calc(100%-12px)]" };
  const next = { peek: "half", half: "full", full: "peek" };
  return (
    <>
      <div className={`absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-2xl border-t-2 border-ink bg-white shadow-float transition-[height] duration-300 ${heights[snap]}`} data-testid="mobile-bottom-sheet" data-snap={snap}>
        <button type="button" onClick={() => setSnap(next[snap])} className="flex w-full flex-col items-center gap-1.5 px-4 pb-2 pt-2.5" aria-label="Resize provider list" data-testid="mobile-bottom-sheet-handle">
          <span className="h-1.5 w-12 rounded-full bg-line-strong" />
          <span className="flex w-full items-center justify-between">
            <span className="font-display text-base font-bold text-ink">{title}</span>
            <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-electric">{count} options <ChevronUp className={`h-4 w-4 transition-transform ${snap === "full" ? "rotate-180" : ""}`} /></span>
          </span>
        </button>
        <div className="fin-scroll flex-1 overflow-y-auto px-3 pb-24">{children}</div>
      </div>
      <button type="button" onClick={() => setSnap(snap === "full" ? "peek" : "full")} className="fin-btn absolute bottom-5 left-1/2 z-30 h-12 -translate-x-1/2 rounded-full bg-ink px-5 text-white shadow-float" data-testid="mobile-map-list-toggle">
        {snap === "full" ? <><MapIcon className="h-4 w-4" /> Map</> : <><List className="h-4 w-4" /> List</>}
      </button>
    </>
  );
}

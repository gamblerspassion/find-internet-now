import { TECHNOLOGIES } from "@/types/provider";
import { TECH_META } from "@/config/technologies";
import { useSelection } from "@/hooks/useSelection";

/** Technology filter chips bound to the shared selection state (map + panel stay in sync). */
export function TechChips({ available, scope = "panel", compact = false }) {
  const { selection, toggleTech, clearTech } = useSelection();
  const techs = TECHNOLOGIES.filter((t) => !available || available.includes(t));
  const all = selection.technologies.length === 0;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by connection technology" data-testid={`${scope}-tech-filters`}>
      <button type="button" aria-pressed={all} onClick={clearTech} className={`fin-chip ${compact ? "h-8 px-3 text-[13px]" : ""} ${all ? "fin-chip-on" : "fin-chip-off"}`} data-testid={`${scope}-tech-all`}>All</button>
      {techs.map((t) => {
        const on = selection.technologies.includes(t);
        return (
          <button key={t} type="button" aria-pressed={on} onClick={() => toggleTech(t)} className={`fin-chip ${compact ? "h-8 px-3 text-[13px]" : ""} ${on ? "fin-chip-on" : "fin-chip-off"}`} data-testid={`${scope}-tech-${t}`}>
            <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: TECH_META[t].color }} aria-hidden="true" />
            {TECH_META[t].label}
          </button>
        );
      })}
    </div>
  );
}

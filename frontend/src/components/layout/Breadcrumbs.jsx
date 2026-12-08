import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items, onDark = false }) {
  return (
    <nav aria-label="Breadcrumb" data-testid="breadcrumbs">
      <ol className={`flex flex-wrap items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider ${onDark?"text-slate-200":"text-dim"}`} style={onDark?{color:"#e2e8f0"}:undefined}>
        {items.map((it, i) => (
          <li key={it.href} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
            {i === items.length - 1 ? (
              <span aria-current="page" className={onDark?"text-white":"text-ink"} style={onDark?{color:"#fff"}:undefined}>{it.label}</span>
            ) : (
              <Link to={it.href} className="hover:text-electric">{it.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

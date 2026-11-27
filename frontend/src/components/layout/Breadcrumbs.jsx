import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" data-testid="breadcrumbs">
      <ol className="flex flex-wrap items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-dim">
        {items.map((it, i) => (
          <li key={it.href} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden="true" />}
            {i === items.length - 1 ? (
              <span aria-current="page" className="text-ink">{it.label}</span>
            ) : (
              <Link to={it.href} className="hover:text-electric">{it.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

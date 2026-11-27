import { useId } from "react";
import { FlaskConical } from "lucide-react";

export function DemoBadge({ label = "Demo data", className = "" }) {
  return (
    <span
      className={`fin-tag border-flare-ink/40 bg-flare-wash text-flare-ink ${className}`}
      title="Development fixture. Values are for demonstration only and are not coverage, speed or availability claims."
      data-testid="demo-data-badge"
    >
      <FlaskConical className="h-3 w-3" aria-hidden="true" /> {label}
    </span>
  );
}

export function Section({ id, eyebrow, title, lede, children, className = "", tone = "white", aside }) {
  const fallbackId=useId();
  const headingId=`${id||fallbackId}-title`;
  const bg = tone === "mint" ? "fin-section-mint" : tone === "mist" ? "bg-mist border-y border-line" : "bg-white";
  return (
    <section id={id} aria-labelledby={headingId} className={`fin-editorial-section ${bg} py-14 sm:py-20 ${className}`} data-fin-tone={tone} data-testid={`section-${id}`}>
      <div className="fin-container">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            {eyebrow && <p className="fin-eyebrow mb-3">{eyebrow}</p>}
            <h2 id={headingId} className="fin-h2">{title}</h2>
            {lede && <p className="fin-lede mt-3">{lede}</p>}
          </div>
          {aside}
        </div>
        {children}
      </div>
    </section>
  );
}

export function EmptyState({ title, body, testId = "empty-state", icon: Icon }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-line-strong bg-white p-6" data-testid={testId}>
      <div className="flex items-start gap-3">
        {Icon && <Icon className="mt-0.5 h-5 w-5 shrink-0 text-electric" aria-hidden="true" />}
        <div>
          <p className="font-semibold text-ink">{title}</p>
          {body && <p className="mt-1 text-sm text-slate">{body}</p>}
        </div>
      </div>
    </div>
  );
}

export function Loading({ label = "Loading market data…" }) {
  return (
    <div className="fin-container py-24" role="status" data-testid="page-loading">
      <div className="h-2 w-48 overflow-hidden rounded bg-line"><div className="h-full w-1/2 animate-pulse bg-electric" /></div>
      <p className="mt-4 font-mono text-xs font-bold uppercase tracking-wider text-dim">{label}</p>
    </div>
  );
}

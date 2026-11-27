import { TECH_META, normalizeTechnology } from "@/config/technologies";
import { fmtMbps } from "@/components/providers/ProviderMark";

const fmtVal = (v, unit) => {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") return v;
  if (unit && /mbps/i.test(unit)) return `${fmtMbps(v)}${/up/i.test(unit) ? " up" : ""}`;
  return `${v.toLocaleString()}${unit === "%" ? "%" : unit ? ` ${unit}` : ""}`;
};

const colorFor = (m, i) => {
  const t = normalizeTechnology(m.label.split("·").pop());
  return t !== "other" ? TECH_META[t].color : ["#2563EB", "#0891B2", "#7C3AED", "#EA580C", "#475569"][i % 5];
};

/** Horizontal comparison bars — the workhorse visual. Pure SVG/CSS so it renders in static HTML. */
export function HBarChart({ rows, max, testId = "hbar-chart" }) {
  const nums = rows.map((r) => (typeof r.value === "number" ? r.value : 0));
  const top = max ?? Math.max(...nums, 1);
  return (
    <ul className="space-y-3" data-testid={testId}>
      {rows.map((r, i) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <span className={`break-words text-base ${r.emphasis ? "font-bold text-ink" : "font-medium text-slate"}`}>{r.label}</span>
          <span className="fin-mono-num text-sm text-ink">{fmtVal(r.value, r.unit)}</span>
          <span className="col-span-2 h-3 overflow-hidden rounded-sm bg-line/70" aria-hidden="true">
            <span className="block h-full rounded-sm" style={{ width: `${Math.max(0, Math.min(100, ((typeof r.value === "number" ? r.value : 0) / Math.max(top,1)) * 100))}%`, background: r.emphasis ? "var(--fin-flare)" : colorFor(r, i) }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Log-scale speed ladder: makes 25 Mbps and 7 Gbps readable on the same axis. */
export function SpeedLadder({ rows, testId = "speed-ladder" }) {
  const ticks = [10, 100, 1000, 10000];
  const pos = (v) => (Math.log10(Math.max(v, 1)) / 4) * 100;
  return (
    <div data-testid={testId}>
      <div className="relative ml-[38%] h-5 border-b border-ink sm:ml-[30%]" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2 font-mono text-xs font-bold text-dim" style={{ left: `${pos(t)}%` }}>{fmtMbps(t)}</span>
        ))}
      </div>
      <ul className="mt-2 space-y-2.5">
        {rows.map((r, i) => (
          <li key={r.key} className="grid grid-cols-[38%_1fr] items-center gap-3 sm:grid-cols-[30%_1fr]">
            <span className="break-words text-base font-semibold text-ink">{r.label}</span>
            <span className="relative h-7 rounded-sm bg-mist">
              {ticks.map((t) => <span key={t} className="absolute inset-y-0 w-px bg-line" style={{ left: `${pos(t)}%` }} aria-hidden="true" />)}
              {typeof r.value === "number" ? (
                <span className="absolute inset-y-1 left-0 flex items-center justify-end rounded-sm pr-2" style={{ width: `${Math.max(pos(r.value), 12)}%`, background: colorFor(r, i) }}>
                  <span className="fin-mono-num text-[11px] text-white">{fmtMbps(r.value)}</span>
                </span>
              ) : (
                <span className="absolute inset-y-0 left-2 flex items-center text-xs font-semibold text-dim">Not reported</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Market vs neighbours, expressed as a difference from the emphasised (self) row. */
export function DeltaChart({ rows, testId = "delta-chart" }) {
  const self = rows.find((r) => r.emphasis) || rows[0];
  const base = typeof self?.value === "number" ? self.value : null;
  const top = Math.max(...rows.map((r) => (typeof r.value === "number" ? r.value : 0)), 1);
  return (
    <ul className="divide-y divide-line" data-testid={testId}>
      {rows.map((r) => {
        const d = base !== null && typeof r.value === "number" && r !== self ? r.value - base : null;
        return (
          <li key={r.key} className="grid grid-cols-[minmax(0,1fr)_90px_80px] items-center gap-3 py-2.5">
            <span className="min-w-0">
              <span className={`block break-words text-base ${r === self ? "font-bold text-ink" : "font-medium text-slate"}`}>{r.label}</span>
              <span className="mt-1 block h-1.5 rounded-full bg-line"><span className="block h-full rounded-full" style={{ width: `${((typeof r.value === "number" ? r.value : 0) / top) * 100}%`, background: r === self ? "var(--fin-flare)" : "var(--fin-electric)" }} /></span>
            </span>
            <span className="fin-mono-num text-right text-sm text-ink">{fmtVal(r.value, r.unit)}</span>
            <span className={`fin-mono-num text-right text-xs ${d === null ? "text-dim" : d < 0 ? "text-flare-ink" : "text-electric-deep"}`}>
              {r === self ? "THIS ZIP" : d === null ? "—" : `${d > 0 ? "+" : ""}${Number(d.toFixed(1)).toLocaleString()}${r.unit === "%" ? " pts" : ""}`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Concentration: emphasised network vs the rest, as reach bars with a dominance strip. */
export function ShareBars({ rows, testId = "share-bars" }) {
  const lead = rows.find((r) => r.emphasis) || rows[0];
  return (
    <div data-testid={testId}>
      <div className="flex h-10 overflow-hidden rounded-md border-2 border-ink" aria-hidden="true">
        {rows.map((r, i) => (
          <span key={r.key} className="flex items-center justify-center font-mono text-[11px] font-bold text-white" style={{ flex: typeof r.value === "number" ? r.value : 1, background: r === lead ? "var(--fin-ink)" : colorFor(r, i + 1) }}>
            {typeof r.value === "number" && r.value > 12 ? `${r.value}%` : ""}
          </span>
        ))}
      </div>
      <div className="mt-4"><HBarChart rows={rows} max={100} testId={`${testId}-bars`} /></div>
    </div>
  );
}

export function StatHighlight({ rows, testId = "stat-highlight" }) {
  const [lead, ...rest] = [...rows].sort((a, b) => Number(!!b.emphasis) - Number(!!a.emphasis));
  return (
    <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-end" data-testid={testId}>
      <p className="font-display text-6xl font-extrabold leading-none tracking-tight text-electric sm:text-7xl">{fmtVal(lead?.value, lead?.unit)}</p>
      <div>
        <p className="text-sm font-semibold text-ink">{lead?.label}</p>
        {rest.map((r) => <p key={r.key} className="mt-1 text-sm text-slate"><span className="fin-mono-num text-ink">{fmtVal(r.value, r.unit)}</span> {r.label}</p>)}
      </div>
    </div>
  );
}

/** Mirrored head-to-head bars. Each row: value (A) vs compareValue (B). */
export function VersusChart({ rows, aLabel, bLabel, testId = "versus-chart" }) {
  return (
    <div data-testid={testId}>
      <div className="mb-3 grid grid-cols-2 gap-4 font-display text-base font-bold">
        <span className="text-electric">{aLabel}</span><span className="text-right text-flare-ink">{bLabel}</span>
      </div>
      <ul className="space-y-4">
        {rows.map((r) => {
          const a = typeof r.value === "number" ? r.value : 0;
          const b = typeof r.compareValue === "number" ? r.compareValue : 0;
          const top = Math.max(a, b, 1);
          return (
            <li key={r.key}>
              <p className="mb-1 text-center font-mono text-[10px] font-bold uppercase tracking-wider text-dim">{r.label}</p>
              <div className="grid grid-cols-2 gap-1">
                <div className="flex items-center justify-end gap-2"><span className="fin-mono-num text-sm text-ink">{fmtVal(r.value, r.unit)}</span><span className="h-4 rounded-l-sm bg-electric" style={{ width: `${(a / top) * 70}%` }} /></div>
                <div className="flex items-center gap-2"><span className="h-4 rounded-r-sm bg-flare" style={{ width: `${(b / top) * 70}%` }} /><span className="fin-mono-num text-sm text-ink">{fmtVal(r.compareValue, r.unit)}</span></div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AlternativesList({ rows, testId = "alternatives-list" }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-2" data-testid={testId}>
      {rows.map((r, i) => (
        <li key={r.key} className="flex items-center gap-3 rounded-md border-2 border-line bg-white p-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md font-mono text-xs font-bold text-white" style={{ background: colorFor(r, i) }}>{i + 1}</span>
          <span className="min-w-0 flex-1 text-sm font-medium text-ink">{r.label}</span>
          <span className="fin-mono-num text-sm text-ink">{fmtVal(r.value, r.unit)}</span>
        </li>
      ))}
    </ol>
  );
}

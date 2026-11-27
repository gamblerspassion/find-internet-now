import { HBarChart, SpeedLadder, DeltaChart, ShareBars, StatHighlight, VersusChart, AlternativesList } from "@/components/charts/Charts";

const TYPE_LABEL = {
  network_competition: "Network competition",
  speed_comparison: "Speed comparison",
  geographic_difference: "Geographic difference",
  alternatives: "Broadband alternatives",
  concentration: "Market concentration",
  head_to_head: "Provider head-to-head",
  highlight: "Original research highlight",
  generic: "Finding",
};

function Chart({ finding, providerNames }) {
  const rows = finding.measurements;
  if (!rows.length) return null;
  const id = `finding-${finding.id}-chart`;
  switch (finding.chartType) {
    case "speed_ladder": return <SpeedLadder rows={rows} testId={id} />;
    case "delta": return <DeltaChart rows={rows} testId={id} />;
    case "share": return <ShareBars rows={rows} testId={id} />;
    case "stat": return <StatHighlight rows={rows} testId={id} />;
    case "list": return <AlternativesList rows={rows} testId={id} />;
    case "versus": {
      const [a, b] = (finding.geoContext?.label || "").split("|");
      return <VersusChart rows={rows} aLabel={providerNames?.[a] || a || "A"} bLabel={providerNames?.[b] || b || "B"} testId={id} />;
    }
    case "bar_h": return <HBarChart rows={rows} max={rows.every((r) => r.unit === "%") ? 100 : undefined} testId={id} />;
    default: return null;
  }
}

/** Renders one structured research finding; chart is chosen from the finding's type/chart_type. */
export function FindingBlock({ finding, providerNames, featured = false }) {
  return (
    <article id={finding.id} className={`rounded-lg border-2 bg-white ${featured ? "border-ink" : "border-line"}`} data-testid={`finding-${finding.id}`} data-finding-type={finding.type}>
      <header className="border-b border-line px-5 pb-4 pt-5 sm:px-6">
        <p className="fin-eyebrow">Local internet research</p>
        {finding.question && <p className="mt-2 text-sm font-semibold text-slate">{finding.question}</p>}
        <h3 className={`mt-2 font-display font-bold leading-snug text-ink ${featured ? "text-2xl sm:text-[1.7rem]" : "text-xl"}`}>{finding.headline}</h3>
        {finding.explanation && <p className="mt-2 text-[15px] leading-relaxed text-slate">{finding.explanation}</p>}
      </header>
      <div className="px-5 py-5 sm:px-6"><Chart finding={finding} providerNames={providerNames} /></div>
      <footer className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-mist px-5 py-2.5 font-mono text-[11px] font-semibold text-slate sm:px-6">
        {finding.sourcePeriod && <span>Period · {finding.sourcePeriod}</span>}
        {finding.evidenceRefs.length > 0 && (
          <a href="#sources" className="text-electric underline">View sources</a>
        )}

      </footer>
    </article>
  );
}

export function Methodology({ text, releaseId, testId = "methodology" }) {
  return (
    <details className="group rounded-lg border-2 border-line bg-white" data-testid={testId}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-semibold text-ink" data-testid={`${testId}-toggle`}>
        Methodology & data notes <span className="font-mono text-xs text-electric group-open:hidden">EXPAND +</span><span className="hidden font-mono text-xs text-electric group-open:inline">CLOSE −</span>
      </summary>
      <div className="space-y-2 border-t border-line px-5 py-4 text-sm leading-relaxed text-slate">
        <p>{text || "Methodology text for this market is supplied by the research engine."}</p>
        <p>Reported network presence reflects provider filings matched to ZIP Code Tabulation Areas. It is not a confirmation of service at any address.</p>
        {releaseId && <p className="text-xs">Network information is dated and may have changed since publication.</p>}
      </div>
    </details>
  );
}

export function Citations({ citations }) {
  if (!citations?.length) return null;
  return (
    <ol className="space-y-2" data-testid="citations">
      {citations.map((c) => (
        <li key={c.id} id={`cite-${c.id}`} className="flex gap-3 text-sm text-slate">
          <span className="font-mono text-xs font-bold text-electric">[{c.id}]</span>
          <span>{c.url ? <a href={c.url} rel="noopener noreferrer" target="_blank" className="fin-link">{c.label}</a> : c.label}{c.period ? ` · ${c.period}` : ""}</span>
        </li>
      ))}
    </ol>
  );
}

export function FaqList({ faqs, testId = "faq-list" }) {
  if (!faqs?.length) return null;
  return (
    <div className="divide-y-2 divide-line border-y-2 border-ink" data-testid={testId}>
      {faqs.map((f, i) => (
        <details key={f.q} className="group py-1" data-testid={`${testId}-item-${i}`}>
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-left font-display text-lg font-bold text-ink">
            <h3 className="text-[17px] font-bold">{f.q}</h3>
            <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded border-2 border-ink font-mono text-sm group-open:rotate-45 transition-transform">+</span>
          </summary>
          <p className="pb-5 pr-10 text-[15px] leading-relaxed text-slate">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

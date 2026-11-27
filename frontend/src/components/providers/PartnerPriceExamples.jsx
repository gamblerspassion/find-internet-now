import { useState } from "react";
import { examplePriceSummary } from "@/data/commercial/partnerCatalog.mjs";
import { shopEvent } from "@/analytics/shopEvents.mjs";

/** Show every sourced price example on demand, with dates/qualifiers intact.
 * Research snapshots are NEVER displayed as currently orderable ZIP offers.
 */
export function PartnerPriceExamples({ program, compact = true, scope = "partner", zip = "" }) {
  const [showAll, setShowAll] = useState(false);
  const prices = (program?.priceExamples || []).filter(p => Number.isFinite(p.monthlyUsd));
  const summary = examplePriceSummary(program);
  if (!summary || prices.length === 0) return null;
  const limit = compact ? 4 : 8;
  return (
    <details className="border-t border-line px-3 py-2" data-testid={`${scope}-price-examples`} onToggle={e => {
      if (e.currentTarget.open) shopEvent("price_examples_opened", { zip, programId:program.id });
    }}>
      <summary className="cursor-pointer text-[11px] font-semibold text-electric-deep sm:text-xs">
        Plan pricing history from ${summary.from.toFixed(2)}/mo
      </summary>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" data-testid={`${scope}-dated-plan-list`}>{prices.map((p,i) => (
        <div data-fin-disclosure-item="" hidden={!showAll && i>=limit} key={`${p.name}-${p.downloadMbps}-${p.monthlyUsd}`} className="rounded-md border border-line bg-ice px-3 py-2 text-xs">
          <div className="flex items-start justify-between gap-3">
            <span className="min-w-0 font-semibold leading-snug text-ink">{p.name}</span>
            <strong className="shrink-0 text-sm text-ink">${p.monthlyUsd.toFixed(2)}/mo</strong>
          </div>
          {p.checkedOn && <p className="mt-1 text-[11px] text-slate">Recorded {p.checkedOn}</p>}
          {p.terms && <p className="mt-1 text-[11px] leading-snug text-slate">{p.terms}</p>}
          {p.marketScope && <p className="mt-1 text-[11px] leading-snug text-dim">{p.marketScope}</p>}
        </div>
      ))}</div>
      {!showAll && prices.length > limit && <button type="button" onClick={() => setShowAll(true)} className="mt-3 text-xs font-semibold text-electric-deep underline underline-offset-2" data-testid={`${scope}-show-all-historical-plans`}>See all {prices.length} recorded plan examples</button>}
    </details>
  );
}

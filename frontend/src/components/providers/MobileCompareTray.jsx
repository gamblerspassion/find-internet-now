import { ProviderAction } from "./ProviderAction";
import { fmtMbps, fmtPct } from "./ProviderMark";

/** Display the result where the second Compare button was tapped, including at 375px. */
export function MobileCompareTray({ first, second, onCheck, zip = "", state = "", intent = "", onClose }) {
  if (!first || !second || first.providerId === second.providerId) return null;
  return <section className="mt-2 rounded-xl border-2 border-electric bg-ice p-3 xl:hidden" aria-label={`${first.name} versus ${second.name}`} data-testid="mobile-provider-comparison">
    <div className="mb-2 flex items-start justify-between gap-2">
      <div><p className="text-[10px] font-bold uppercase tracking-wide text-electric-deep">Compare your choices</p><h3 className="font-display text-sm font-extrabold text-ink">Which provider fits your home?</h3></div>
      <button type="button" onClick={onClose} className="min-h-10 shrink-0 rounded border border-line bg-white px-2 text-xs font-semibold text-ink" aria-label="Close provider comparison" data-testid="mobile-comparison-close">Close</button>
    </div>
    <div className="grid grid-cols-2 gap-2" data-testid="mobile-comparison-two-columns">
      {[first, second].map(option => <div key={option.providerId} className="flex min-w-0 flex-col rounded-lg border border-line bg-white p-2" data-testid={`mobile-comparison-${option.providerId}`}>
        <h4 className="break-words font-display text-[13px] font-extrabold leading-tight text-ink">{option.name}</h4>
        <p className="mt-2 text-[11px] leading-snug text-slate">{option.technologies?.map(t => t.replaceAll("_", " ")).join(" · ") || "Internet"}</p>
        <p className="mt-2 text-[11px] text-slate">Reported reach: <strong className="text-ink">{fmtPct(option.reportedCoveragePct)}</strong></p>
        <p className="mt-1 text-[11px] text-slate">Max network speed: <strong className="text-ink">{fmtMbps(option.maxDownMbps)}</strong></p>
        <div className="mt-auto pt-3"><ProviderAction option={option} onCheck={onCheck} zip={zip} state={state} intent={intent} page="zip-mobile-compare"
          className="fin-results-order-button min-h-11 break-words text-[11px]"
          testId={`mobile-comparison-action-${option.providerId}`} compact /></div>
      </div>)}
    </div>
    <p className="mt-2 text-[11px] text-slate">Prices and plan choices can vary by address.</p>
  </section>;
}

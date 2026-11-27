import { Link } from "react-router-dom";
import { ProviderMark, TechTag, fmtMbps, fmtPct } from "@/components/providers/ProviderMark";
import { VersusChart } from "@/components/charts/Charts";
import { comparisonPath } from "@/content/comparisonSeo.mjs";

/** Search-friendly comparison table: one row per reported provider × technology. */
export function ProviderComparisonTable({ options, testId = "provider-comparison-table" }) {
  const rows = options.flatMap((o) => o.networks.map((n) => ({ o, n })));
  return (
    <div className="overflow-x-auto rounded-lg border-2 border-ink bg-white" data-testid={testId}>
      <table className="fin-table min-w-[640px]">
        <caption className="sr-only">Reported internet networks and shopping status</caption>
        <thead>
          <tr><th scope="col">Provider</th><th scope="col">Technology</th><th scope="col">Max down</th><th scope="col">Max up</th><th scope="col">Reported reach</th><th scope="col">Shop</th></tr>
        </thead>
        <tbody>
          {rows.map(({ o, n }) => (
            <tr key={`${o.providerId}-${n.technology}`} data-testid={`${testId}-row-${o.providerId}-${n.technology}`}>
              <th scope="row" className="!border-b !border-line !px-3 !py-3 !font-sans !text-sm !normal-case !tracking-normal">
                {o.consumerBrandId ? <Link to={`/providers/${o.consumerBrandId}`} className="flex items-center gap-2.5 font-semibold text-ink hover:text-electric">
                  <ProviderMark profile={o.profile} name={o.name} size="sm" /> {o.name}
                </Link> : <span className="flex items-center gap-2.5 font-semibold text-slate"><ProviderMark profile={o.profile} name={o.name} size="sm" />{/^\d{8,12}$/.test(String(o.providerId)) ? "FCC reporting operator" : o.name}<span className="text-xs font-normal">(research only)</span></span>}
              </th>
              <td><TechTag tech={n.technology} /></td>
              <td className="fin-mono-num !text-ink">{fmtMbps(n.maxDownMbps)}</td>
              <td className="fin-mono-num !text-ink">{fmtMbps(n.maxUpMbps)}</td>
              <td className="fin-mono-num !text-ink">{fmtPct(n.reportedCoveragePct)}</td>
              <td>{o.offer && o.consumerBrandId ? <span className="fin-tag border-electric bg-ice text-electric-deep">Offer listed — verify address</span> : <span className="fin-tag border-line-strong text-dim">Reported only</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Head-to-head computed only from values supplied in the market record. */
export function HeadToHead({ a, b, testId = "head-to-head" }) {
  if (!a || !b) return null;
  const rows = [
    { key: "reach", label: "Reported reach", value: a.reportedCoveragePct, compareValue: b.reportedCoveragePct, unit: "%" },
    { key: "down", label: "Max download", value: a.maxDownMbps, compareValue: b.maxDownMbps, unit: "Mbps" },
    { key: "up", label: "Max upload", value: a.maxUpMbps, compareValue: b.maxUpMbps, unit: "Mbps" },
  ];
  return (
    <div className="grid gap-6 rounded-lg border-2 border-ink bg-white p-5 sm:p-6 lg:grid-cols-[1fr_1.4fr]" data-testid={testId}>
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-center gap-3">
          <ProviderMark profile={a.profile} name={a.name} />
          <span className="font-mono text-sm font-bold text-dim">VS</span>
          <ProviderMark profile={b.profile} name={b.name} />
        </div>
        <div className="flex flex-wrap gap-2">{[...new Set([...a.technologies, ...b.technologies])].map((t) => <TechTag key={t} tech={t} />)}</div>
        <Link to={a.consumerBrandId && b.consumerBrandId ? comparisonPath(a.consumerBrandId,b.consumerBrandId) : "/compare"} className="fin-link text-sm" data-testid={`${testId}-full-link`}>Compare internet providers →</Link>
      </div>
      <VersusChart rows={rows} aLabel={a.name} bLabel={b.name} testId={`${testId}-chart`} />
    </div>
  );
}

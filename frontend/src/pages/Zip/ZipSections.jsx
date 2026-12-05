import { Link } from "react-router-dom";
import { Gauge, Microscope, BookOpen } from "lucide-react";
import { Section, EmptyState } from "@/components/layout/Primitives";
import { FindingBlock, Methodology, Citations, FaqList } from "@/components/research/Research";
import { ProviderComparisonTable, HeadToHead } from "@/components/comparison/Comparison";
import { SpeedLadder } from "@/components/charts/Charts";
import { ProviderMark,fmtMbps, fmtPct } from "@/components/providers/ProviderMark";
import { useSelection } from "@/hooks/useSelection";
import { ProviderAction } from "@/components/providers/ProviderAction";
import { marketGuidance, marketFAQs } from "@/content/marketContent";
import { ShoppingInsights } from "@/components/research/ShoppingInsights";

const RESEARCH_LABELS = {
  "fiber-vs-cable-zip-footprint-comparison": "Fiber vs. cable reporting study",
  "meaningful-wired-network-competition": "Wired network competition study",
  "broadband-differences-across-neighboring-zips": "Why neighboring ZIPs differ",
  "fixed-wireless-and-wired-internet-alternatives": "Fixed wireless and wired alternatives",
  "fifty-six-jurisdiction-reported-gigabit-speed-ceilings": "National reported speed study",
};

// Evidence-order matters: commercial prominence does not determine the factual
// comparison. This block uses ZIP-network measurements, not historical price cards.
function LocalDecisionComparison({ market, options, editorialDecision, onCheck }) {
  const { selectProvider } = useSelection();
  const meaningful = o => Boolean(o?.consumerBrandId) && o?.technologies.some(t => ["fiber","cable","dsl"].includes(t)) && (o.reportedCoveragePct ?? 0) >= 20;
  const preferred = (editorialDecision?.comparison_provider_ids || [])
    .map(id => options.find(o => o.providerId === id || o.consumerBrandId === id)).filter(meaningful);
  const wired = options.filter(meaningful)
    .sort((a,b) => (b.reportedCoveragePct ?? -1) - (a.reportedCoveragePct ?? -1));
  const selected = [...new Map([...preferred, ...wired].map(o => [o.providerId,o])).values()].slice(0,4);
  if (selected.length < 2) return <p className="text-sm text-slate">The reported data does not support two verified consumer-brand wired networks in this ZIP. See all documented networks below and check your address before choosing service.</p>;
  return <div className="overflow-x-auto rounded-lg border-2 border-ink bg-white" data-testid="zip-source-backed-comparison">
    <table className="fin-table min-w-[670px]">
      <caption className="sr-only">Selected locally reported networks compared using source evidence</caption>
      <thead><tr><th>Network</th><th>Connection</th><th>Reported coverage</th><th>Reported max speed</th><th>Next step</th></tr></thead>
      <tbody>{selected.map(o => <tr key={o.providerId}>
        <th scope="row" className="!font-semibold !normal-case"><span className="flex items-center gap-2"><ProviderMark profile={{...o.profile,id:o.consumerBrandId||o.providerId,name:o.name}} size="lg"/>{o.name}</span></th>
        <td>{o.technologies.join(" / ").replaceAll("_", " ")}</td>
        <td className="fin-mono-num">{fmtPct(o.reportedCoveragePct)}</td>
        <td className="fin-mono-num">{fmtMbps(o.maxDownMbps)}</td>
        <td><ProviderAction option={o} onCheck={id => { selectProvider(id, true); onCheck?.(id); }} zip={market.zip} state={market.state}
          page="zip-local-comparison" compact className="fin-link inline-flex min-h-10 items-center whitespace-nowrap text-sm font-semibold"
          testId={`zip-local-compare-check-${o.providerId}`} /></td>
      </tr>)}</tbody>
    </table>
    <p className="px-4 py-3 text-xs text-slate">Reported coverage can overlap. Speeds are reported maximums, not speed tests. Check your address for plans.</p>
  </div>;
}

const INTEL = ["network_competition", "concentration", "alternatives", "highlight", "generic"];

export function SectionNav({ market, options = [], blueprint, shoppingIntelligence, onCheck }) {
  const { selection } = useSelection();
  const selected = selection.providerEngaged ? options.find(o => o.providerId === selection.providerId) : null;
  const has = {
    "local-provider-compare": options.length>=2, compare: true, intelligence: true, speeds: true, sources: true, "local-details": Boolean(shoppingIntelligence?.cards?.length),
    nearby: market.borderPeers.length > 0 || market.findings.some((f) => f.type === "geographic_difference"),
    "head-to-head": market.findings.some((f) => f.type === "head_to_head"),
    guidance: market.research.buyingGuidance.length > 0 || Boolean(blueprint?.buyer_guidance_topics?.length),
    faq: market.research.faqs.length > 0 || Boolean(blueprint?.research_questions?.length),
  };
  const links = [["local-provider-compare", "Compare"], ["compare", "All providers"], ["local-details", "Local details"], ["intelligence", "More research"], ["speeds", "Speeds"], ["nearby", "Nearby"], ["head-to-head", "Head-to-head"], ["guidance", "Buying guide"], ["faq", "FAQ"], ["sources", "Sources"]].filter(([id]) => has[id]);
  return (
    <nav aria-label="On this page" className="fin-local-section-nav sticky top-16 z-30 border-b border-line bg-white" data-testid="zip-section-nav">
      <div className="fin-container flex min-w-0 items-center gap-2 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" data-testid="zip-section-nav-links">
          <span className="mr-2 hidden shrink-0 font-mono text-[11px] font-bold uppercase tracking-wider text-dim sm:inline">{market.zip}</span>
          {links.map(([id, l]) => <a key={id} href={`#${id}`} className={`shrink-0 rounded-md px-3 py-2 text-sm font-semibold text-ink hover:bg-ice `} data-testid={`zip-nav-${id}`}>{l}</a>)}
        </div>
        {selected && <ProviderAction option={selected} onCheck={onCheck} zip={market.zip} state={market.state}
          page="zip-sticky-nav" compact className="fin-btn-primary inline-flex min-h-10 max-w-[46vw] shrink-0 items-center justify-center overflow-hidden text-ellipsis whitespace-nowrap rounded-md px-2 text-[11px] font-bold sm:max-w-none sm:px-3 sm:text-xs"
          testId="zip-sticky-provider-action" />}
      </div>
    </nav>
  );
}

function SpeedSection({ market, selectedFindingIds }) {
  const { selection, setSpeedMetric } = useSelection();
  const up = selection.speedMetric === "up";
  const rows = market.speedSummary.map((s) => ({ key: s.technology, label: s.technologyLabel, value: up ? s.maxUpMbps : s.maxDownMbps, unit: "Mbps" }));
  const toggle = (
    <div className="inline-flex rounded-md border-2 border-ink p-0.5" role="radiogroup" aria-label="Speed direction">
      {[["down", "Download"], ["up", "Upload"]].map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={selection.speedMetric === v} onClick={() => setSpeedMetric(v)} className={`h-9 rounded px-4 text-sm font-semibold ${selection.speedMetric === v ? "bg-ink text-white" : "text-ink hover:bg-mist"}`} data-testid={`speed-metric-${v}`}>{l}</button>
      ))}
    </div>
  );
  const findings = market.findings.filter((f) => f.type === "speed_comparison" && !selectedFindingIds?.has(f.id)).slice(0,1);
  return (
    <Section id="speeds" eyebrow="Internet speeds" title={`Internet speeds reported in ${market.zip}`} lede="The fastest speeds providers have reported for each connection type. Plans and speeds vary by address." tone="mist" aside={rows.length ? toggle : null}>
      {rows.length ? (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-lg border-2 border-ink bg-white p-5 sm:p-6">
            <SpeedLadder rows={rows} testId="zip-speed-ladder" />
            <div className="min-w-0 max-w-full overflow-x-auto" role="region" aria-label="Speed summary by technology" tabIndex={0}><table className="fin-table mt-6">
              <caption className="sr-only">Speed summary by technology</caption>
              <thead><tr><th>Technology</th><th>Max down</th><th>Max up</th><th>Networks</th>{market.speedSummary.some(s=>s.coveragePct!=null)&&<th>Reach</th>}</tr></thead>
              <tbody>{market.speedSummary.map((s) => <tr key={s.technology}><td className="font-semibold !text-ink">{s.technologyLabel}</td><td className="fin-mono-num !text-ink">{fmtMbps(s.maxDownMbps)}</td><td className="fin-mono-num !text-ink">{fmtMbps(s.maxUpMbps)}</td><td className="fin-mono-num">{s.providerCount ?? "—"}</td>{market.speedSummary.some(s=>s.coveragePct!=null)&&<td className="fin-mono-num">{fmtPct(s.coveragePct)}</td>}</tr>)}</tbody>
            </table></div>
          </div>
          <div className="space-y-6">{findings.map((f) => <FindingBlock key={f.id} finding={f} />)}</div>
        </div>
      ) : (
        <EmptyState icon={Gauge} title="Speed summaries were not supplied for this market." body="Provider cards still show any advertised speeds reported per network." testId="zip-speed-empty" />
      )}
    </Section>
  );
}

function NearbySection({ market, selectedFindingIds }) {
  const geo = market.findings.filter((f) => f.type === "geographic_difference" && !selectedFindingIds?.has(f.id)).slice(0,1);
  // The V1.2 speed observations are per-provider and cannot supply a unique-home
  // fiber coverage percentage. Compare the same-source largest reported FCC fiber footprint instead.
  const selfFiber = market.networks.filter((n) => n.technology === "fiber" && n.reportedCoveragePct !== null)
    .reduce((max, n) => Math.max(max, n.reportedCoveragePct), -1);
  const safeSelfFiber = selfFiber < 0 ? null : selfFiber;
  if (!market.borderPeers.length && !geo.length) return null;
  return (
    <Section id="nearby" eyebrow="Nearby connections" title="How this market compares with its neighbors" lede="Internet options can change across nearby ZIP codes. Check availability at your address.">
      <div className="grid gap-6 lg:grid-cols-2">
        {geo.map((f) => <FindingBlock key={f.id} finding={f} featured />)}
        {market.borderPeers.length > 0 && (
          <div className="overflow-x-auto rounded-lg border-2 border-ink bg-white" data-testid="zip-border-peers">
            <table className="fin-table min-w-[520px]">
              <caption className="sr-only">Bordering ZIP markets</caption>
              <thead><tr><th>Bordering ZIP</th><th>Networks</th><th>Wired</th><th>Fiber reach</th><th>Fastest</th></tr></thead>
              <tbody>
                {market.borderPeers.map((p) => (
                  <tr key={p.zip}>
                    <td><Link to={`/zip/${p.zip}`} className="font-semibold text-electric hover:underline" data-testid={`peer-link-${p.zip}`}>{p.zip} · {p.areaLabel}</Link></td>
                    <td className="fin-mono-num">{p.networkCount ?? "—"}</td>
                    <td className="fin-mono-num">{p.wiredNetworkCount ?? "—"}</td>
                    <td className="fin-mono-num !text-ink">{fmtPct(p.fiberCoveragePct)}{safeSelfFiber !== null && p.fiberCoveragePct !== null && <span className={`ml-1.5 text-xs ${p.fiberCoveragePct < safeSelfFiber ? "text-flare-ink" : "text-electric-deep"}`}>({p.fiberCoveragePct - safeSelfFiber > 0 ? "+" : ""}{(p.fiberCoveragePct - safeSelfFiber).toFixed(1)})</span>}</td>
                    <td className="fin-mono-num">{fmtMbps(p.maxDownMbps)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Section>
  );
}

function HeadToHeadSection({ market, options, providerNames }) {
  const supplied = market.findings.filter((f) => f.type === "head_to_head");
  if (!supplied.length) return null;
  return (
    <Section id="head-to-head" eyebrow="Compare providers" title="The most relevant local matchup" tone="mist">
      <div className="space-y-6">
        {supplied.map((f) => <FindingBlock key={f.id} finding={f} providerNames={providerNames} featured />)}
      </div>
    </Section>
  );
}

/** Sections B–I. Each renders only when the data engine supplied relevant data. */
export function ZipSections({ market, options, providerNames, blueprint, shoppingIntelligence, editorialDecision, editorialIntro, onCheck }) {
  const selectedFindingIds = new Set((editorialDecision?.selected || []).map(s => s.finding_id));
  const chosenFindings = selectedFindingIds.size
    ? market.findings.filter(f => selectedFindingIds.has(f.id)) : market.findings;
  const leadFinding = editorialDecision?.lead_id
    ? chosenFindings.find(f => f.id === editorialDecision.lead_id) || null
    : blueprint?.lead_research
      ? chosenFindings.find((f) => f.raw?.category === blueprint.lead_research.category) || null : null;
  const intel = chosenFindings.filter((f) => INTEL.includes(f.type) && f.id !== leadFinding?.id).slice(0,3);
  const { research } = market;
  const guidance = research.buyingGuidance.length ? research.buyingGuidance : marketGuidance(blueprint, market);
  const faqs = research.faqs.length ? research.faqs : marketFAQs(blueprint, market);
  return (
    <>
      <ShoppingInsights guidance={shoppingIntelligence} />
      <Section id="intelligence" eyebrow="Local research" title={`Local internet research in ${market.areaLabel}`} lede={editorialIntro || research.summary} tone="mist">
        {leadFinding ? (
          <div className="space-y-6" data-testid="zip-meaningful-difference-lead">
            <FindingBlock finding={leadFinding} featured />
            {intel.length > 0 && <div className="grid gap-6 lg:grid-cols-2">{intel.map((f) => <FindingBlock key={f.id} finding={f} />)}</div>}
          </div>
        ) : intel.length ? (
          <div className="grid gap-6 lg:grid-cols-2">{intel.map((f, i) => <div key={f.id} className={i === 0 && intel.length % 2 ? "lg:col-span-2" : ""}><FindingBlock finding={f} featured={i === 0} /></div>)}</div>
        ) : (
          <EmptyState icon={Microscope} title="No research findings have been published for this market yet." body="Explore the provider options and nearby areas while more local data is available." testId="zip-intel-empty" />
        )}
        {editorialDecision?.research_links?.length > 0 && <nav aria-label="Related original research" className="mt-5 border-t border-line pt-3" data-testid="zip-research-bridge">
          <p className="mb-2 text-sm font-semibold text-ink">Explore the original research behind this local comparison</p>
          <ul className="flex flex-wrap gap-2">{editorialDecision.research_links.map(slug => <li key={slug}><Link className="fin-link text-sm" to={`/research/${slug}`}>{RESEARCH_LABELS[slug] || "Original broadband research"} →</Link></li>)}</ul>
        </nav>}
      </Section>
      <Section id="compare" eyebrow="Detailed comparison" title={`Compare reported networks in ${market.areaLabel}`} lede="Compare reported speeds and coverage in your ZIP area.">
        <LocalDecisionComparison market={market} options={options} editorialDecision={editorialDecision} onCheck={onCheck} />
        <details className="mt-4 rounded-lg border border-line bg-white p-4" data-testid="zip-detailed-provider-comparison">
          <summary className="cursor-pointer font-semibold text-electric-deep">Open the full local network comparison ({options.length} providers)</summary>
          <div className="mt-4">{options.length ? <ProviderComparisonTable options={options} /> : <EmptyState title="No networks were reported for this market." testId="zip-compare-empty" />}</div>
        </details>
      </Section>
      <SpeedSection market={market} selectedFindingIds={selectedFindingIds} />
      <NearbySection market={market} selectedFindingIds={selectedFindingIds} />
      <HeadToHeadSection market={market} options={options} providerNames={providerNames} />
      {guidance.length > 0 && (
        <Section id="guidance" eyebrow="Choosing your internet" title={`Shopping for internet in ${market.areaLabel}`} tone="mint">
          <ol className="grid gap-4 md:grid-cols-2">
            {guidance.map((g, i) => (
              <li key={g.title} className="rounded-xl border border-line bg-white p-5">
                <span className="fin-mono-num text-sm text-electric">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-bold">{g.title}</h3>
                <p className="mt-1.5 text-[15px] text-slate">{g.body}</p>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {faqs.length > 0 && (
        <Section id="faq" eyebrow="Common questions" title={`Questions about internet in ${market.zip}`} tone="mist">
          <div className="max-w-4xl"><FaqList faqs={faqs} testId="zip-faq" /></div>
        </Section>
      )}
      <Section id="sources" eyebrow="Sources and nearby areas" title="Sources, methodology and nearby markets">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-5">
            <Citations citations={research.citations} />
            <Methodology text={research.methodology} releaseId={market.releaseId} />
            {market.qa.warnings.length > 0 && <ul className="list-disc pl-5 text-sm text-slate" data-testid="zip-qa-warnings">{market.qa.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
          </div>
          <nav aria-label="Nearby markets" className="rounded-lg border-2 border-line p-5">
            <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-ink"><BookOpen className="h-3.5 w-3.5" /> Nearby & related</p>
            <ul className="mt-3 space-y-2 text-sm">
              {market.borderPeers.map((p) => <li key={p.zip}><Link className="fin-link" to={`/zip/${p.zip}`}>Internet in {p.zip} · {p.areaLabel}</Link></li>)}
              <li><Link className="fin-link" to={`/internet/${market.state.toLowerCase()}`}>All {market.state} markets</Link></li>
              <li><Link className="fin-link" to="/technology">Compare connection technologies</Link></li>
            </ul>
          </nav>
        </div>
      </Section>
    </>
  );
}

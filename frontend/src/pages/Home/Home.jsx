import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Layers3, MapPinned, ShieldCheck } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Section } from "@/components/layout/Primitives";
import { ProviderMark, TechTag } from "@/components/providers/ProviderMark";
import { FaqList } from "@/components/research/Research";
import { TECH_GUIDES, HOME_FAQS } from "@/content/editorial";
import { US_STATES } from "@/config/states";
import { LocationSearch } from "@/components/search/LocationSearch";
import { Seo, ld } from "@/seo/Seo";
import { HomeHero } from "./HomeHero";

function ProvidersRail({ providers }) {
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border-2 border-ink bg-line sm:grid-cols-2 lg:grid-cols-3" data-testid="home-providers">
      {providers.slice(0, 9).map((p, i) => (
        <li key={p.id} className={`bg-white ${i >= 4 ? "hidden sm:block" : ""}`}>
          <Link to={`/providers/${p.id}`} className="group flex items-center gap-3 p-4 transition-colors hover:bg-ice" data-testid={`home-provider-${p.id}`}>
            <ProviderMark profile={p} />
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] font-bold text-ink">{p.name}</span>
              <span className="mt-1 flex flex-wrap gap-1">{p.technologies.slice(0, 2).map((t) => <TechTag key={t} tech={t} />)}</span>
            </span>
            <ArrowUpRight className="h-5 w-5 text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TechMatrix() {
  return (
    <div data-testid="home-tech-matrix">
      <div className="divide-y divide-line rounded-lg border-2 border-line bg-white md:hidden" data-testid="home-tech-mobile-accordions">
        {Object.values(TECH_GUIDES).map(g => <details key={g.slug} className="group px-4 py-3">
          <summary className="flex min-h-10 cursor-pointer items-center justify-between gap-3 font-semibold text-ink"><TechTag tech={g.tech} /><span className="text-xl text-electric-deep group-open:rotate-45">+</span></summary>
          <p className="mt-2 text-sm text-slate">{g.oneLiner}</p>
          <p className="mt-2 text-sm text-slate"><strong className="text-ink">Good for:</strong> {g.strengths[0]}</p>
          <p className="mt-1 text-sm text-slate"><strong className="text-ink">Consider:</strong> {g.watch[0]}</p>
          <Link to={`/technology/${g.slug}`} className="fin-link mt-3 inline-block text-sm">Read {g.tech} guide</Link>
        </details>)}
      </div>
      <div className="hidden overflow-x-auto rounded-lg border-2 border-ink bg-white md:block">
      <table className="fin-table min-w-[760px]">
        <thead><tr><th>Technology</th><th>How it's delivered</th><th>Strengths</th><th>Watch for</th><th /></tr></thead>
        <tbody>
          {Object.values(TECH_GUIDES).map((g) => (
            <tr key={g.slug}>
              <td><TechTag tech={g.tech} /></td>
              <td className="max-w-[240px]">{g.oneLiner}</td>
              <td>{g.strengths[0]}</td>
              <td>{g.watch[0]}</td>
              <td><Link to={`/technology/${g.slug}`} className="fin-link whitespace-nowrap" data-testid={`home-tech-${g.slug}`}>Guide</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function CoverageExplainer() {
  const steps = [
    [Layers3, "Reported network", "Where a provider reports it can deliver service, from public filings.", "bg-electric"],
    [MapPinned, "ZIP market summary", "Reported reach and speeds summarized for each ZIP — a market estimate, not a promise.", "bg-cyan"],
    [ShieldCheck, "Address qualification", "The provider confirms what can be installed at one specific address.", "bg-flare"],
  ];
  return (
    <ol className="grid gap-4 md:grid-cols-3" data-testid="home-coverage-explainer">
      {steps.map(([Icon, t, b, c], i) => (
        <li key={t} className="relative overflow-hidden rounded-lg border-2 border-ink bg-white p-6">
          <span className={`absolute inset-x-0 top-0 h-1.5 ${c}`} />
          <span className="fin-mono-num text-sm text-dim">STEP {i + 1}</span>
          <Icon className="mt-3 h-7 w-7 text-ink" aria-hidden="true" />
          <h3 className="mt-3 text-xl font-bold">{t}</h3>
          <p className="mt-1.5 text-[15px] text-slate">{b}</p>
        </li>
      ))}
    </ol>
  );
}

function SpeedGuide() {
  const tiers = [["Everyday browsing & email", "Any reported technology", 18], ["HD streaming on a few screens", "Cable, fiber, fixed wireless, satellite", 42], ["Video calls & working from home", "Look at upload, not just download", 64], ["Large uploads, creators, many devices", "Fiber's symmetrical upload stands out", 92]];
  return (
    <ul className="space-y-3" data-testid="home-speed-guide">
      {tiers.map(([t, s, w]) => (
        <li key={t} className="rounded-lg border-2 border-line bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h3 className="text-base font-bold">{t}</h3><span className="text-sm text-slate">{s}</span></div>
          <div className="mt-2 h-2.5 rounded-full bg-line"><div className="h-full rounded-full" style={{ width: `${w}%`, background: "linear-gradient(90deg,#2563EB,#06B6D4)" }} /></div>
        </li>
      ))}
    </ul>
  );
}

function IntentStrip() {
  const [params] = useSearchParams();
  const selected = params.get("intent") || "";
  const intents = [
    { id:"moving",label:"Moving to a new home" },
    { id:"lower-bill",label:"Lower my internet bill" },
    { id:"disconnected",label:"Replace disconnected service" },
  ];
  return <div className="border-b border-line bg-ice" data-testid="home-shop-intents">
    <div className="fin-container flex flex-wrap items-center gap-2 py-2.5">
      <span className="mr-2 text-xs font-bold text-ink">What brings you here?</span>
      {intents.map(i => <Link key={i.id} to={`/${i.id}?intent=${i.id}`} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${selected === i.id ? "border-electric bg-electric text-white" : "border-line-strong bg-white text-ink hover:border-electric"}`} data-testid={`shop-intent-${i.id}`}>{i.label}</Link>)}
    </div>
  </div>;
}

export default function Home() {
  const res = useResource(loaders.home());
  const data = res.data || {};
  const articles = data.articles || [];
  return (
    <>
      <Seo title="Find Internet Now — Compare Internet Providers, Speeds & Coverage by Address" description="Explore local internet providers, compare speeds and coverage, and find the right connection for your address." path="/" jsonLd={[ld.website(), ld.faq(HOME_FAQS)]} />
      <HomeHero />
      <IntentStrip />
      <Section id="providers" eyebrow="01 · Internet providers" title="Explore internet providers" lede="Choose a provider or search your address to see local options." className="!py-9 sm:!py-16" aside={<Link to="/providers" className="fin-btn-secondary" data-testid="home-all-providers">All providers</Link>}>
        <ProvidersRail providers={data.providers || []} />
      </Section>
      <Section id="locations" eyebrow="02 · Find internet by location" title="Start with your state or city" className="!py-9 sm:!py-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h3 className="font-display text-2xl font-bold text-ink">Find your city</h3>
            <p className="mt-2 mb-4 text-sm leading-relaxed text-slate">Search nationwide to see local internet options. The full city directory is available through the search, not a short list of example ZIP codes.</p>
            <LocationSearch variant="compact" testPrefix="home-city-directory-search" />
          </div>
          <div>
            <details className="group sm:hidden" data-testid="home-mobile-state-directory">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between rounded-lg border border-line px-4 text-sm font-bold text-electric-deep">Browse all states <span className="text-xl group-open:rotate-45">+</span></summary>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 px-2 pb-3">
                {Object.entries(US_STATES).map(([c, n]) => <li key={c}><Link to={`/internet/${c.toLowerCase()}`} className="text-sm font-medium text-slate hover:text-electric">{n}</Link></li>)}
              </ul>
            </details>
            <div className="hidden sm:block">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">All states</h3>
              <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 md:grid-cols-4">
                {Object.entries(US_STATES).map(([c, n]) => <li key={c}><Link to={`/internet/${c.toLowerCase()}`} className="text-[15px] font-medium text-slate hover:text-electric">{n}</Link></li>)}
              </ul>
            </div>
          </div>
        </div>
      </Section>
      <Section id="technologies" eyebrow="03 · Connection types" title="Compare fiber, cable and wireless" tone="mist" className="!py-9 sm:!py-16" aside={<Link to="/technology" className="fin-btn-secondary">All technology guides</Link>}>
        <TechMatrix />
      </Section>
      <Section id="how-shopping-works" eyebrow="04 · Make sense of coverage" title="Know what is reported—and what can be ordered" className="!py-9 sm:!py-16">
        <p className="mb-4 max-w-2xl text-sm leading-relaxed text-slate">A ZIP-area network report isn't an address-level guarantee. Check your exact address before choosing a plan.</p>
        <div className="space-y-3 lg:hidden" data-testid="home-compact-learning">
          <details className="rounded-lg border border-line bg-white p-4"><summary className="min-h-10 cursor-pointer font-bold text-ink">How to pick the right speed</summary><div className="mt-3"><SpeedGuide /></div></details>
          <details className="rounded-lg border border-line bg-white p-4"><summary className="min-h-10 cursor-pointer font-bold text-ink">How reported coverage differs from availability</summary><div className="mt-3"><CoverageExplainer /></div></details>
        </div>
        <div className="hidden space-y-6 lg:block"><CoverageExplainer /><div className="grid gap-6 lg:grid-cols-2"><SpeedGuide /><p className="fin-lede">Compare reported speed ceilings, then verify the plan and connection at your address. <Link to="/technology" className="fin-link">Explore the technology guides →</Link></p></div></div>
      </Section>
      <Section id="research" eyebrow="05 · Original research" title="National broadband intelligence" tone="mist" className="!py-9 sm:!py-16" aside={<Link to="/research" className="fin-btn-secondary" data-testid="home-research-link">Research center</Link>}>
        <ul className="grid gap-4 lg:grid-cols-2" data-testid="home-articles">
          {articles.map((a, i) => (
            <li key={a.slug} className={i >= 2 ? "hidden md:block" : ""}><Link to={`/research/${a.slug}`} className="group block rounded-lg border-2 border-ink bg-white p-6 transition-shadow hover:shadow-lift" data-testid={`home-article-${a.slug}`}>
              <p className="fin-eyebrow">{a.category}</p>
              <h3 className="mt-2 text-2xl font-bold group-hover:text-electric">{a.title}</h3>
              <p className="mt-2 text-slate">{a.dek}</p>
            </Link></li>
          ))}
        </ul>
      </Section>
      <Section id="faq" eyebrow="06 · FAQ" title="Frequently asked questions" className="!py-9 sm:!py-16">
        <div className="max-w-4xl"><FaqList faqs={HOME_FAQS} testId="home-faq" /></div>
      </Section>
    </>
  );
}

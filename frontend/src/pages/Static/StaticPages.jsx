import { useParams, Link } from "react-router-dom";
import { Check, AlertCircle } from "lucide-react";
import { Section, EmptyState } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { TechTag } from "@/components/providers/ProviderMark";
import { LocationSearch } from "@/components/search/LocationSearch";
import { TECH_GUIDES, techFromSlug, INFO_PAGES } from "@/content/editorial";
import { TECH_META } from "@/config/technologies";
import { Seo } from "@/seo/Seo";

export function TechIndex() {
  return (
    <>
      <Seo title="Internet Technology Guides — Fiber vs Cable vs Wireless vs DSL vs Satellite" description="Plain-language guides to every internet connection technology." path="/technology" />
      <div className="fin-container py-12">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Technology", href: "/technology" }]} />
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Internet technology guides</h1>
        <ul className="mt-10 divide-y-2 divide-line border-y-2 border-ink" data-testid="tech-index">
          {Object.values(TECH_GUIDES).map((g) => (
            <li key={g.slug}><Link to={`/technology/${g.slug}`} className="group grid gap-3 py-6 md:grid-cols-[220px_1fr_auto] md:items-center" data-testid={`tech-index-${g.slug}`}>
              <span className="flex items-center gap-3"><span className="h-10 w-2 rounded-full" style={{ background: TECH_META[g.tech].color }} /><span className="font-display text-2xl font-bold group-hover:text-electric">{TECH_META[g.tech].label}</span></span>
              <span className="text-slate">{g.oneLiner}</span><span className="fin-link">Read guide</span>
            </Link></li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function TechGuide() {
  const { tech } = useParams();
  const g = techFromSlug(tech);
  if (!g) return <div className="fin-container py-20"><EmptyState title="Guide not found." testId="tech-not-found" /></div>;
  const shoppingGuide=g.tech==='fiber'?{to:'/fiber-internet',label:'Compare fiber internet providers and plans'}:g.tech==='fixed_wireless'?{to:'/5g-home-internet',label:'Compare 5G home internet plans'}:g.tech==='satellite'?{to:'/rural-internet',label:'Compare rural internet providers'}:null;
  return (
    <>
      <Seo title={`${g.name}: How It Works, Strengths & What to Watch For`} description={g.oneLiner} path={`/technology/${g.slug}`} />
      <header className="border-b-2 border-ink" style={{ boxShadow: `inset 0 6px 0 ${TECH_META[g.tech].color}` }}>
        <div className="fin-container py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Technology", href: "/technology" }, { label: TECH_META[g.tech].label, href: `/technology/${g.slug}` }]} />
          <div className="mt-5"><TechTag tech={g.tech} /></div>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">What is {g.name.toLowerCase()}?</h1>
          <p className="fin-lede mt-3 max-w-3xl">{g.how}</p>
        </div>
      </header>
      <Section id="tradeoffs" eyebrow="Trade-offs" title="Strengths and what to watch for">
        <div className="grid gap-6 md:grid-cols-2">
          <ul className="space-y-3 rounded-lg border-2 border-electric p-6">{g.strengths.map((s) => <li key={s} className="flex gap-3 text-ink"><Check className="mt-0.5 h-5 w-5 shrink-0 text-electric" />{s}</li>)}</ul>
          <ul className="space-y-3 rounded-lg border-2 border-flare p-6">{g.watch.map((s) => <li key={s} className="flex gap-3 text-ink"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-flare-ink" />{s}</li>)}</ul>
        </div>
        <p className="mt-6 text-lg text-ink"><strong>Best for:</strong> {g.bestFor}</p>
      </Section>
      <Section id="find" eyebrow="Local availability" title={`Is ${TECH_META[g.tech].label.toLowerCase()} reported where you live?`} tone="mist">
        <div className="max-w-2xl"><LocationSearch variant="hero" buttonLabel="See My Options" testPrefix="tech-search" />{shoppingGuide&&<Link className="fin-link mt-5 inline-flex font-bold" to={shoppingGuide.to}>{shoppingGuide.label} →</Link>}</div>
      </Section>
    </>
  );
}

export function InfoPage({ slug }) {
  const p = INFO_PAGES[slug];
  return (
    <div className="fin-container max-w-3xl py-14" data-testid={`info-${slug}`}>
      <Seo title={p.title} description={p.body[0]} path={`/${slug}`} />
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: p.title, href: `/${slug}` }]} />
      <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight">{p.title}</h1>
      <div className="mt-6 space-y-4">{p.body.map((b, i) => <p key={i} id={b.startsWith("Featured") ? "featured" : undefined} className="text-[17px] leading-relaxed text-slate">{b}</p>)}</div>
      {slug === "methodology" && <section id="advertising-disclosure" className="mt-8 space-y-3" aria-labelledby="advertising-disclosure-title">
        <h2 id="advertising-disclosure-title" className="font-display text-2xl font-extrabold">Advertising Disclosure</h2>
        <p className="text-[17px] leading-relaxed text-slate">We may earn commissions when you order through our website. Featured offers highlight commercial partner programs with configured ordering opportunities. Not every reported network is a commercial partner or appears as a featured offer.</p>
        <p className="text-[17px] leading-relaxed text-slate">Our reported network information and geographic comparisons are presented separately from featured offers. Featured placement does not change the underlying network data. Check service and plan terms at your address before ordering.</p>
      </section>}
    </div>
  );
}

export function NotFound() {
  return (
    <div className="fin-container py-24" data-testid="not-found">
      <Seo title="Page not found" description="This page does not exist." path="/404" noindex />
      <p className="fin-eyebrow">404</p>
      <h1 className="mt-2 font-display text-4xl font-extrabold">We couldn't find that page.</h1>
      <div className="mt-6 max-w-xl"><LocationSearch variant="compact" testPrefix="notfound-page-search" /></div>
    </div>
  );
}

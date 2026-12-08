import {researchShoppingLinks} from '@/content/researchShoppingLinks.mjs';
import {canonicalNavigation} from '@/seo/approvedNavigation.mjs';
import {STUDIES} from "@/content/originalBroadbandStudies.mjs";
import "../NationalShopping.css";
import "./ResearchPresentation.css";
import { NationalResearchExplorer } from "@/components/research/NationalResearchExplorer";
import { useParams, Link } from "react-router-dom";
import { Download } from "lucide-react";
import { useResource } from "@/hooks/useResource";
import { loaders } from "@/data/routeLoaders";
import { Loading, EmptyState, DemoBadge } from "@/components/layout/Primitives";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { FindingBlock, Citations, Methodology } from "@/components/research/Research";
import { Seo, ld } from "@/seo/Seo";
import { LocationSearch } from "@/components/search/LocationSearch";

export function ResearchHome() {
  const res = useResource(loaders.research());
  if (res.status === "error") return <div className="fin-container py-12"><EmptyState title="Research is temporarily unavailable."/><Link className="fin-link" to="/explore">Explore local coverage</Link><button className="fin-btn-secondary ml-4" onClick={()=>window.location.reload()}>Try again</button></div>;
  if (res.status !== "success") return <Loading />;
  const [lead, ...rest] = res.data.articles || [];
  return (
    <>
      <Seo title="Broadband Research Center" description="Original national broadband research: competition, speeds, geographic differences and connection alternatives." path="/research" />
      <div className="fin-national-hero fin-research-hero">
        <div className="fin-container py-12">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Research", href: "/research" }]} />
          <p className="fin-eyebrow mt-6">Broadband intelligence</p>
          <h1 className="mt-2 max-w-4xl font-display text-4xl font-extrabold leading-[1.03] tracking-tight sm:text-6xl">Original research on how America connects.</h1><p className="fin-research-intro">Explore broadband competition, speeds and coverage across the United States.</p><div className="fin-research-links"><Link to="/explore">Explore coverage →</Link><Link to="/methodology">Our methodology →</Link></div>
        </div>
      </div>
      <section className="fin-container py-10"><h2 className="font-display text-3xl font-bold">Latest original studies</h2><div className="fin-research-grid mt-4">{Object.entries(STUDIES).map(([p,d])=><article key={p} className="fin-research-card"><h3 className="font-display text-xl font-bold"><Link to={p}>{d.title}</Link></h3><p>{d.description}</p><Link to={p}>Explore results and download data →</Link></article>)}</div></section>
      <NationalResearchExplorer/>
      <div className="fin-container grid gap-6 py-12 lg:grid-cols-[1.3fr_1fr]">
        {!lead&&<EmptyState title="No research articles are available right now."/>}
        {lead && (
          <article className="fin-research-lead group block" data-testid={`research-lead-${lead.slug}`}>
            <div className="fin-rule mb-5" />
            <p className="fin-eyebrow">{lead.category} · {lead.published}</p>
            <h2 className="mt-3 font-display text-3xl font-bold leading-tight sm:text-4xl"><Link to={`/research/${lead.slug}`}>{lead.title}</Link></h2>
            <p className="fin-lede mt-3">{lead.dek}</p>
            {lead.findings[0] && <div className="mt-6"><FindingBlock finding={lead.findings[0]} /></div>}
            <Link className="fin-link mt-5 inline-block font-bold" to={`/research/${lead.slug}`}>Read the full study and sources →</Link>
            <div id="sources" className="mt-4"><Citations citations={lead.citations}/></div>
          </article>
        )}
        <ul className="fin-research-grid">
          {rest.map((a) => (
            <li key={a.slug}><Link to={`/research/${a.slug}`} className="fin-research-card group block" data-testid={`research-item-${a.slug}`}>
              <p className="fin-eyebrow">{a.category} · {a.published}</p>
              <h2 className="mt-1.5 font-display text-xl font-bold group-hover:text-electric">{a.title}</h2>
              <p className="mt-1 text-sm text-slate">{a.dek}</p>
            </Link></li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function ResearchArticle() {
  const { slug } = useParams();
  const res = useResource(loaders.article(slug));
  if (res.status === "error") return <div className="fin-container py-12"><EmptyState title="Research is temporarily unavailable."/><Link className="fin-link" to="/explore">Explore local coverage</Link><button className="fin-btn-secondary ml-4" onClick={()=>window.location.reload()}>Try again</button></div>;
  if (res.status !== "success") return <Loading />;
  const { article: a } = res.data;
  if (!a) return <div className="fin-container py-20"><EmptyState title="Article not found." testId="article-not-found" /></div>;
  const periods=[...new Set(a.findings.map(f=>f.sourcePeriod).filter(Boolean))];
  const crumbs=[{label:"Home",href:"/"},{label:"Research",href:"/research"},{label:a.title,href:`/research/${a.slug}`}];
  return (
    <article data-testid="research-article">
      <Seo title={a.title} description={a.dek} path={`/research/${a.slug}`} jsonLd={[ld.article(a),ld.breadcrumbs(crumbs)]} />
      <header className="fin-national-hero fin-research-hero">
        <div className="fin-container max-w-4xl py-14">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Research", href: "/research" }, { label: a.title, href: `/research/${a.slug}` }]} />
          <p className="fin-eyebrow mt-6">{a.category} · {a.published}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl">{a.title}</h1>
          <p className="fin-research-intro">{a.dek}</p>
          <p className="fin-research-byline">Find Internet Now research · Published <time dateTime={a.published||undefined}>{a.published||"Not dated"}</time>{periods.length>0&&` · Source period ${periods.join(", ")}`}</p>
          {a.isFixture && <div className="mt-4"><DemoBadge label="Demo article" /></div>}
        </div>
      </header>
      <div className="fin-container grid max-w-6xl gap-12 py-12 lg:grid-cols-[1fr_300px]">
        <div className="space-y-10 min-w-0 fin-research-article-body">
          <nav aria-label="Study sections" className="fin-research-article-nav"><strong>In this study</strong>{a.body.map((b,i)=><a key={i} href={`#study-section-${i+1}`}>{b.heading}</a>)}<a href="#sources">Sources &amp; downloads</a></nav>
          {a.body.map((b, i) => (
            <section key={b.heading} id={`study-section-${i+1}`}>
              <h2 className="font-display text-2xl font-bold">{b.heading}</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-slate">{b.text}</p>
              {a.findings[i] && <div className="mt-6"><FindingBlock finding={a.findings[i]} featured /></div>}
            </section>
          ))}
          {a.findings.slice(a.body.length).map((f) => <FindingBlock key={f.id} finding={f} />)}
          <Methodology text={a.body[0]?.text || "See the study’s dated sources and downloadable data."} />
          <div className="rounded-lg border-2 border-ink bg-mist p-5" data-testid="research-to-local-shopping">
            <h2 className="font-display text-xl font-bold">Apply this research to your area</h2>
            <p className="my-3 text-sm text-slate">National research describes reported network patterns, not a quote for your home. Search a ZIP to view its actual provider records, local comparisons, and address-check options.</p>
            <LocationSearch variant="compact" testPrefix="research-to-local" />
            <nav aria-label="Related internet shopping and research" className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="research-contextual-shopping-links">{researchShoppingLinks(`/research/${a.slug}`,canonicalNavigation.has).map(([to,label])=><Link key={to} to={to} className="fin-link text-sm font-semibold">{label} →</Link>)}</nav>
          </div>
        </div>
        <aside id="sources" className="space-y-6 min-w-0 lg:sticky lg:top-24 lg:self-start">
          {a.datasets.length > 0 && (
            <div className="rounded-lg border-2 border-ink p-5" data-testid="article-datasets">
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink">Datasets</p>
              <ul className="mt-3 space-y-2">{a.datasets.map((d) => <li key={d.url}><a href={d.url} className="fin-link inline-flex items-center gap-1.5 text-sm" download><Download className="h-3.5 w-3.5" />{d.label} ({d.format})</a></li>)}</ul>
            </div>
          )}
          <div className="rounded-lg border-2 border-line p-5"><h2 className="mb-3 font-display text-lg font-bold text-ink">Sources</h2><Citations citations={a.citations} /></div>
        <Link className="fin-link block font-bold" to="/research">Explore all broadband studies →</Link>
        </aside>
      </div>
    </article>
  );
}

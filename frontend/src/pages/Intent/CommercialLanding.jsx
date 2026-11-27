import {Link} from "react-router-dom";
import {COMMERCIAL_LANDINGS} from "@/content/commercialLandingPages.mjs";
import {PARTNER_PROGRAMS} from "@/data/commercial/partnerCatalog.mjs";
import {getProviderPlanExamples} from "@/content/providerPlans.mjs";
import {LocationSearch} from "@/components/search/LocationSearch";
import {ProviderMark,fmtMbps} from "@/components/providers/ProviderMark";
import {Seo,ld} from "@/seo/Seo";
export function CommercialLanding({slug}){
 const d=COMMERCIAL_LANDINGS[slug];
 const brands=[...new Set(PARTNER_PROGRAMS.filter(p=>p.featuredInSearch).map(p=>p.brandId))];
 const plans=brands.flatMap(id=>getProviderPlanExamples(id).filter(p=>!p.isHistoricalExample&&!p.marketSpecificPromotion&&!p.isDemo&&Number.isFinite(p.priceMonthly)&&p.priceMonthly>0).map(p=>({...p,id})));
 const eligible=plans.filter(p=>d.mode==='gig'?p.downloadMbps>=1000:d.mode==='rural'?['fixed-wireless','satellite'].includes(p.technology):true);
 const sorted=eligible.sort((a,b)=>['fast','gig'].includes(d.mode)?(b.downloadMbps||0)-(a.downloadMbps||0):a.priceMonthly-b.priceMonthly);
 const shown=[...new Map(sorted.slice().reverse().map(p=>[p.id,p])).values()].reverse();
 return <><Seo title={d.title} description={d.description} path={`/${slug}`} jsonLd={[ld.breadcrumbs([{label:'Home',href:'/'},{label:d.title,href:`/${slug}`}])]}/><section className="bg-ink text-white"><div className="fin-container py-10"><h1 className="text-white font-display text-4xl font-extrabold">{d.title}</h1><p className="mt-3 text-lg text-white">{d.description}</p><div className="mt-6 max-w-3xl rounded-xl bg-white p-4 text-ink"><LocationSearch variant="compact" buttonLabel="Check availability" testPrefix="commercial-landing-search"/></div></div></section><section className="fin-container py-10"><h2 className="font-display text-3xl font-bold">Published plan examples</h2><p className="mt-2 text-base text-slate">Prices and availability vary by address. These are examples, not a live quote.</p><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shown.map(p=><article key={p.id} className="rounded-xl border border-line p-5"><ProviderMark profile={{id:p.id,name:p.programName}} size="hero"/><h3 className="mt-2 text-lg font-bold">{p.programName}</h3><p>{p.shortName}</p><p className="text-3xl font-bold">${p.priceMonthly}<small className="text-base">/mo</small></p>{p.downloadMbps>0&&<p>Up to {fmtMbps(p.downloadMbps)}</p>}{p.terms&&<details className="mt-2"><summary>Offer terms</summary><p>{p.terms}</p></details>}{p.sourceUrl&&<a className="fin-link block mt-2" href={p.sourceUrl}>Published offer source</a>}<Link className="fin-btn-primary mt-4 inline-flex" to={`/providers/${p.id}`}>View plans</Link></article>)}</div>{!shown.length&&<p className="mt-4">Search your address to explore local options.</p>}</section><section className="bg-mist"><div className="fin-container py-10"><h2 className="font-display text-3xl font-bold">What to compare</h2><ul className="mt-4 space-y-3 list-disc pl-6">{d.tips.map(t=><li key={t}>{t}</li>)}</ul><Link className="fin-link mt-5 inline-block" to="/compare">Compare providers</Link></div></section></>;
}

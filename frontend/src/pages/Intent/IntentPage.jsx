import { COMMERCIAL_LANDINGS } from "@/content/commercialLandingPages.mjs";
import { CommercialLanding } from "./CommercialLanding";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { Seo, ld } from "@/seo/Seo";
import { LocationSearch } from "@/components/search/LocationSearch";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Section } from "@/components/layout/Primitives";

/** One honest local-shopping flow with three genuinely different buyer tasks. */
export const BUYER_INTENTS = {
  moving: {
    title: "Find internet for your new home",
    eyebrow: "Moving or relocating",
    description: "Compare internet and WiFi providers at your new address, plan installation, and decide whether to transfer or switch service.",
    prompt: "Search your destination",
    details: [
      ["Check the new location first", "Your current provider may not serve your new home. Compare the networks reported at the destination before deciding whether to transfer or switch."],
      ["Plan around moving day", "Ask your chosen provider when installation can occur, whether self-installation is an option, and what equipment you'll need."],
      ["Review your old service", "Check cancellation or transfer terms, billing dates and equipment-return instructions with the provider you are leaving."],
    ],
  },
  "lower-bill": {
    title: "How to lower your internet bill",
    eyebrow: "Reduce your internet bill",
    description: "See other providers in your area, compare connection types and choose what to investigate next.",
    prompt: "Search where you have service",
    details: [
      ["Know your current total", "Check your monthly internet charge, equipment fees, add-ons and when promotional pricing ends. Those details make comparisons meaningful."],
      ["Compare the right speeds", "Choose a plan that fits how you use the internet, rather than paying for a speed tier you don't need."],
      ["Look beyond an introductory price", "Review eligibility, regular price, installation costs and equipment terms before changing service. Confirm the price for your address."],
    ],
  },
  disconnected: {
    title: "Need internet now? Find your next connection",
    eyebrow: "Service disconnected or unavailable",
    description: "Find local internet options for a new connection, self-installation or the earliest available technician appointment.",
    prompt: "Search your location",
    details: [
      ["Check whether it's a temporary outage", "If your service stopped unexpectedly, check your provider's outage status and account details first."],
      ["Find a different network", "A second provider may offer cable, fiber, wireless or satellite internet where your previous service was unavailable. Check your exact address before relying on an alternative."],
      ["Confirm timing and requirements", "Ask about self-install kits, pickup or shipping, earliest technician appointments, and upfront charges. Compare wireless gateways when available. Same-day service is not guaranteed; eligibility and equipment determine timing."],
    ],
  },
};

export default function IntentPage({ intent }) {
  if(Object.hasOwn(COMMERCIAL_LANDINGS,intent)) return <CommercialLanding slug={intent}/>;
  const d = BUYER_INTENTS[intent];
  const crumbs = [{label:"Home",href:"/"},{label:d.eyebrow,href:`/${intent}`}];
  return <>
    <Seo title={`${d.title} — Compare local providers`} description={d.description} path={`/${intent}`} jsonLd={[ld.breadcrumbs(crumbs)]}/>
    <section className="border-b border-line bg-mist" data-testid={`intent-${intent}`}>
      <div className="fin-container grid gap-7 py-8 md:grid-cols-[1.1fr_.9fr] md:items-center md:py-12">
        <div>
          <Breadcrumbs items={crumbs}/>
          <p className="fin-eyebrow mt-5">{d.eyebrow}</p>
          <h1 className="mt-2 max-w-2xl font-display text-3xl font-extrabold leading-tight text-ink sm:text-4xl">{d.title}</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-slate">{d.description}</p>
          <p className="mt-5 text-xs font-semibold text-electric-deep">Search nationwide · ZIP, city or supported address</p>
        </div>
        <div className="rounded-xl border border-line bg-white p-4 shadow-sm sm:p-6" data-testid="intent-location-search">
          <div className="mb-3 flex items-center gap-2 font-display text-lg font-bold text-ink"><MapPin className="h-5 w-5 text-electric"/>{d.prompt}</div>
          <LocationSearch variant="compact" placeholder="Enter ZIP, city or address" buttonLabel="Compare providers" testPrefix={`intent-${intent}-search`}/>
          <p className="mt-3 text-xs leading-relaxed text-slate">Choose a location to see local provider results. Service at one address may differ from the reported area.</p>
        </div>
      </div>
    </section>
    <Section id="next-steps" eyebrow="Your next steps" title="What to check before choosing a provider" lede="Local provider results appear first. These details help you make a useful comparison without signing up for something you don't need.">
      <ol className="grid gap-3 md:grid-cols-3">{d.details.map(([title,body],i)=><li key={title} className="rounded-lg border border-line bg-white p-5"><span className="font-mono text-xs font-bold text-electric">0{i+1}</span><h3 className="mt-2 font-display text-lg font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-relaxed text-slate">{body}</p></li>)}</ol>
      <Link className="fin-link mt-6 inline-flex items-center gap-2" to="/providers">Explore provider profiles <ArrowRight className="h-4 w-4"/></Link>{intent==='lower-bill'&&<Link to="/cheap-internet" className="fin-link mt-4 block font-semibold">Compare affordable internet plans →</Link>}
    </Section>
  </>;
}

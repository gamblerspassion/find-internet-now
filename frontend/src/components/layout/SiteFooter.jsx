import { Link } from "react-router-dom";
import { Logo } from "./Logo";
import { US_STATES } from "@/config/states";

const GROUPS = [
  { title: "Internet Providers", links: [["AT&T Fiber", "/providers/att"], ["Frontier", "/providers/frontier"], ["Xfinity", "/providers/xfinity"], ["Brightspeed", "/providers/brightspeed"], ["All providers", "/providers"]] },
  { title: "Compare Providers", links: [["AT&T Fiber vs Xfinity", "/compare/att-vs-xfinity"], ["Frontier vs Brightspeed", "/compare/frontier-vs-brightspeed"], ["T-Mobile vs Verizon", "/compare/verizon-vs-tmobile"], ["Build a comparison", "/compare"]] },
  { title: "Shop Internet", links: [["Best internet providers", "/best-internet"], ["Cheap internet", "/cheap-internet"], ["Internet deals", "/internet-deals"], ["Fiber internet", "/fiber-internet"], ["Gigabit internet", "/gigabit-internet"], ["5G home internet", "/5g-home-internet"], ["Fastest internet", "/fastest-internet"], ["Rural internet", "/rural-internet"], ["No-contract internet", "/no-contract-internet"], ["Internet and mobile bundles", "/internet-mobile-bundles"], ["Internet for gaming", "/internet-for-gaming"], ["Internet for remote work", "/internet-for-remote-work"], ["Cable internet", "/cable-internet"], ["Satellite internet", "/satellite-internet"], ["Unlimited internet", "/unlimited-internet"], ["Prepaid internet", "/prepaid-internet"], ["Internet and TV bundles", "/internet-tv-bundles"]] },
  { title: "Home Internet Guides", links: [["Internet for apartments", "/internet-for-apartments"], ["Internet installation", "/internet-installation"], ["Low-income internet", "/low-income-internet"], ["Internet for streaming", "/internet-for-streaming"], ["Moving", "/moving"], ["Lower your bill", "/lower-bill"]] },
  { title: "Internet Technologies", links: [["Fiber", "/technology/fiber"], ["Cable", "/technology/cable"], ["Fixed wireless", "/technology/fixed-wireless"], ["DSL", "/technology/dsl"], ["Satellite", "/technology/satellite"]] },
  { title: "Broadband Research", links: [["Research center", "/research"], ["Speed test", "/internet-speed-test"], ["Speed calculator", "/internet-speed-calculator"], ["Cost calculator", "/internet-cost-calculator"], ["Compare plans", "/internet-plan-comparison"], ["Methodology", "/methodology"], ["How It Works", "/how-it-works"]] },
  { title: "Company", links: [["About", "/about"], ["Contact", "/contact"], ["Privacy", "/privacy"], ["Terms", "/terms"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t-2 border-ink bg-white" data-testid="site-footer">
      <div className="fin-rule" />
      <div className="fin-container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <div className="lg:col-span-1">
          <Logo />
          <p className="mt-4 text-sm text-slate">Reported network data, original research and address-level shopping in one place.</p>
        </div>
        {GROUPS.map((g) => (
          <div key={g.title}>
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">{g.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {g.links.map(([label, href]) => (
                <li key={href}><Link to={href} className="text-sm font-medium text-slate hover:text-electric">{label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line bg-mist">
        <div className="fin-container py-8">
          <details className="group sm:hidden" data-testid="footer-mobile-state-directory">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between font-mono text-xs font-bold uppercase tracking-wide text-ink">Find Internet by State <span className="text-xl text-electric group-open:rotate-45">+</span></summary>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 pb-3">
              {Object.entries(US_STATES).map(([code, name]) => <li key={code}><Link to={`/internet/${code.toLowerCase()}`} className="text-[13px] font-medium text-slate hover:text-electric">{name}</Link></li>)}
            </ul>
          </details>
          <div className="hidden sm:block">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-ink">Find Internet by State</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4 lg:grid-cols-8">
              {Object.entries(US_STATES).map(([code, name]) => <li key={code}><Link to={`/internet/${code.toLowerCase()}`} className="text-[13px] font-medium text-slate hover:text-electric">{name}</Link></li>)}
            </ul>
          </div>
          <p className="mt-5 text-xs text-dim"><a href="https://logo.dev" target="_blank" rel="noopener noreferrer" className="underline hover:text-electric">Logos provided by Logo.dev</a></p>
          <p className="mt-4 text-xs text-dim">Compare internet providers, plans and local network research by state, city or ZIP code.</p>
        </div>
      </div>
    </footer>
  );
}

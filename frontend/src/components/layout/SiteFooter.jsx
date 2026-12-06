import { Link } from "react-router-dom";
import { useEffect, useRef } from "react";
import "./SiteFooter.css";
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

// Keep every legacy navigation destination. Collapse only presentation.
const COLUMNS = [
  { title: "Shop internet", links: GROUPS[2].links.slice(0, 7), more: [...GROUPS[2].links.slice(7), ...GROUPS[3].links], moreLabel: "More shopping guides" },
  { title: "Providers & comparisons", links: [...GROUPS[0].links, ...GROUPS[1].links] },
  { title: "Tools & research", links: GROUPS[5].links, more: GROUPS[4].links, moreLabel: "Internet technologies" },
  { title: "Company", links: GROUPS[6].links.filter(([name]) => !["Privacy", "Terms"].includes(name)) },
];
function FooterLinks({ links }) {
  return <ul>{links.map(([label, href]) => <li key={href}>{href.includes("#") ? <a href={href}>{label}</a> : <Link to={href}>{label}</Link>}</li>)}</ul>;
}
function FooterColumn({ column }) {
  const ref = useRef(null);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const sync = () => { if (ref.current) ref.current.open = media.matches; };
    sync(); media.addEventListener?.("change", sync);
    return () => media.removeEventListener?.("change", sync);
  }, []);
  return <details ref={ref} className="fin-footer-group">
    <summary>{column.title}<span aria-hidden="true" className="fin-footer-plus" /></summary>
    <FooterLinks links={column.links}/>
    {column.more?.length > 0 && <details className="fin-footer-more"><summary>{column.moreLabel}<span aria-hidden="true" className="fin-footer-plus" /></summary><FooterLinks links={column.more}/></details>}
  </details>;
}
export function SiteFooter() {
  return <footer className="fin-premium-footer" data-testid="site-footer">
    <div className="fin-container fin-footer-inner">
      <div className="fin-footer-top">
        <div><Link to="/" className="fin-footer-brand" aria-label="Find Internet Now home"><Logo/></Link><p>Reported network data, original research and address-level shopping in one place.</p></div>
        <Link to="/find" className="fin-footer-cta">Find internet at your address <span aria-hidden="true">→</span></Link>
      </div>
      <nav className="fin-footer-columns" aria-label="Footer navigation">{COLUMNS.map(column => <FooterColumn key={column.title} column={column}/>)}</nav>
      <details className="fin-footer-states" data-testid="footer-mobile-state-directory">
        <summary>Find internet by state <span aria-hidden="true" className="fin-footer-plus" /></summary>
        <ul>{Object.entries(US_STATES).filter(([code])=>code!=='AS').map(([code,name]) => <li key={code}><Link to={`/internet/${code.toLowerCase()}`}>{name}</Link></li>)}</ul>
      </details>
      <div className="fin-footer-bottom"><p>Compare internet providers, plans and local network research by state, city or ZIP code.</p><div className="fin-footer-legal"><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><a href="/methodology#advertising-disclosure">Advertising Disclosure</a><a href="https://logo.dev" target="_blank" rel="noopener noreferrer">Logos provided by Logo.dev</a></div></div>
    </div>
  </footer>;
}

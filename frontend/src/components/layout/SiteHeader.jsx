import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Search } from "lucide-react";
import { Logo } from "./Logo";
import { LocationSearch } from "@/components/search/LocationSearch";

const NAV = [
  { to: "/find", label: "Find Internet" },
  { to: "/providers", label: "Internet Providers" },
  { to: "/compare", label: "Compare" },
  { to: "/explore", label: "Explore Coverage" },
  { to: "/research", label: "Research" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setSearchOpen(false); setOpen(false); }, [location.pathname]);
  const linkCls = ({ isActive }) =>
    `relative px-3 py-2 text-[15px] font-semibold transition-colors ${isActive ? "text-electric" : "text-ink hover:text-electric"}`;
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white" data-testid="site-header">
      <div className="fin-container flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="Find Internet Now home" data-testid="header-logo-link"><Logo /></Link>
        <nav aria-label="Primary" className="hidden items-center lg:flex">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={linkCls} data-testid={`nav-${n.to.slice(1)}`}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSearchOpen(v => !v)} aria-expanded={searchOpen} aria-controls="site-location-search" className="fin-btn-primary fin-btn-sm inline-flex" data-testid="header-find-internet-btn">
            <Search className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Search locations</span><span className="sm:hidden">Search</span>
          </button>
          <button type="button" className="fin-btn-ghost h-11 w-11 px-0 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)} data-testid="mobile-menu-toggle">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {searchOpen && <div id="site-location-search" className="absolute inset-x-0 top-full z-50 border-b-2 border-ink bg-white shadow-lg" data-testid="global-location-search">
        <div className="fin-container relative py-4 sm:py-5"><div className="mx-auto flex max-w-3xl items-start gap-3">
          <div className="min-w-0 flex-1"><LocationSearch variant="compact" placeholder="City, ZIP code or address" buttonLabel="Search" autoFocus testPrefix="global-search"/></div>
          <button type="button" className="fin-btn-ghost h-11 shrink-0 px-3" aria-label="Close search" onClick={() => setSearchOpen(false)}><X className="h-5 w-5"/></button>
        </div></div></div>}
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-white lg:hidden" data-testid="mobile-nav">
          <div className="fin-container flex flex-col py-2">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} onClick={() => setOpen(false)} className="border-b border-line py-4 text-lg font-semibold text-ink last:border-0" data-testid={`mobile-nav-${n.to.slice(1)}`}>{n.label}</NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

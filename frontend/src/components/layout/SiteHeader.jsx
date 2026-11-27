import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Search, ChevronDown } from "lucide-react";
import "./CommercialNav.css";
import { PRIMARY_NAV } from "@/content/primaryNavigation.mjs";
import { Logo } from "./Logo";
import { LocationSearch } from "@/components/search/LocationSearch";

export function SiteHeader() {
  const [activeMenu, setActiveMenu] = useState("");
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setSearchOpen(false); setOpen(false); setActiveMenu(""); }, [location.pathname, location.search]);
  useEffect(()=>{const close=e=>{if(e.key!=="Escape")return;if(searchOpen||open){setSearchOpen(false);setOpen(false);document.querySelector(searchOpen?'[data-testid="header-find-internet-btn"]':'[data-testid="mobile-menu-toggle"]')?.focus();}};window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close);},[searchOpen,open]);
  return (
    <header className="fin-site-header sticky top-0 z-50 border-b border-line bg-white" data-testid="site-header">
      <div className="fin-container fin-header-row flex h-16 items-center justify-between gap-4">
        <Link to="/" aria-label="Find Internet Now home" data-testid="header-logo-link"><Logo /></Link>
        <nav aria-label="Primary" className="hidden items-center lg:flex">
          {PRIMARY_NAV.map(group => <div key={group.label} className="relative fin-nav-group" onKeyDown={e=>{if(e.key==='Escape'){setActiveMenu('');e.currentTarget.querySelector('button')?.focus();}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setActiveMenu(v=>v===group.label?'':v);}}>
            <button type="button" className="flex min-h-11 items-center gap-1 px-3 py-2 text-[15px] font-semibold text-ink hover:text-electric-deep" aria-expanded={activeMenu===group.label} aria-controls={`header-menu-${group.label.toLowerCase()}`} onClick={()=>setActiveMenu(v=>v===group.label?'':group.label)}>{group.label} <ChevronDown size={16} aria-hidden="true"/></button>
            {activeMenu===group.label&&<div id={`header-menu-${group.label.toLowerCase()}`} className={`absolute left-0 top-full z-50 grid max-h-[calc(100dvh-80px)] overflow-y-auto w-64 rounded-xl border border-line bg-white p-2 shadow-lg ${group.label==='Internet'?'fin-nav-internet':''}`}>{group.links.map(n=><NavLink key={n.to} to={n.to} onClick={()=>setActiveMenu('')} className="fin-nav-item block rounded-md px-3 py-2.5 text-[15px] font-semibold text-ink hover:bg-mist focus-visible:outline focus-visible:outline-2" data-testid={`nav-${n.to.slice(1).replaceAll('/','-')}`}>{n.label}</NavLink>)}</div>}
          </div>)}
        </nav>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => {setSearchOpen(v => !v);setOpen(false);setActiveMenu("");}} aria-expanded={searchOpen} aria-controls="site-location-search" aria-label="Find Internet Near You" className="fin-btn-primary fin-btn-sm inline-flex" data-testid="header-find-internet-btn">
            <Search className="h-4 w-4" aria-hidden="true" /> <span className="hidden sm:inline">Find Internet Near You</span><span className="sm:hidden">Find Plans</span>
          </button>
          <button type="button" className="fin-btn-ghost h-11 w-11 px-0 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"} onClick={() => {setOpen(o => !o);setSearchOpen(false);}} data-testid="mobile-menu-toggle">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {searchOpen && <div id="site-location-search" className="absolute inset-x-0 top-full z-50 border-b-2 border-ink bg-white shadow-lg" data-testid="global-location-search">
        <div className="fin-container relative py-4 sm:py-5"><div className="mx-auto flex max-w-3xl items-start gap-3">
          <div className="min-w-0 flex-1"><LocationSearch variant="compact" placeholder="City, ZIP code or address" buttonLabel="See My Options" autoFocus testPrefix="global-search"/></div>
          <button type="button" className="fin-btn-ghost h-11 shrink-0 px-3" aria-label="Close search" onClick={() => setSearchOpen(false)}><X className="h-5 w-5"/></button>
        </div></div></div>}
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-line bg-white lg:hidden" data-testid="mobile-nav">
          <div className="fin-container flex flex-col py-2">
            {PRIMARY_NAV.map(group=><details key={group.label} className="border-b border-line py-2"><summary className="cursor-pointer py-2 text-base font-bold text-ink">{group.label}</summary><div className="grid gap-1 pl-3">{group.links.map(n=><NavLink key={n.to} to={n.to} onClick={()=>setOpen(false)} className="rounded-md px-3 py-2.5 text-base font-semibold text-ink hover:bg-mist" data-testid={`mobile-nav-${n.to.slice(1).replaceAll('/','-')}`}>{n.label}</NavLink>)}</div></details>)}
          </div>
        </nav>
      )}
    </header>
  );
}

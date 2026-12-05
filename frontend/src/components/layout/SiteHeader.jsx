import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X, Search, MapPin, ChevronDown, ArrowRight } from "lucide-react";
import "./CommercialNav.css";
import { GROUPED_PRIMARY_NAV } from "@/content/primaryNavigation.mjs";
import { COMMERCIAL_LANDINGS } from "@/content/commercialLandingPages.mjs";
import { US_STATES } from "@/config/states";
import { Logo } from "./Logo";
import { LocationSearch } from "@/components/search/LocationSearch";

const quickPaths=new Set(["/find","/internet-deals","/lower-bill","/moving"]);
function navId(path){return path.slice(1).replaceAll('/','-');}
function searchPresentation(path){
 const p=path.split('/').filter(Boolean);
 if(p[0]==='zip'&&p.length===2&&/^\d{5}$/.test(p[1]))return {mode:"local",label:"ZIP "+p[1]};
 if(p[0]==='internet'&&p.length>=2&&p.length<=3&&US_STATES[p[1].toUpperCase()]){
  const label=p.length===2?US_STATES[p[1].toUpperCase()]:p[2].split('-').map(s=>s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
  return {mode:"local",label};
 }
 if(!p.length||path==='/providers'||['find','explore','moving','lower-bill','disconnected'].includes(p[0])||Object.hasOwn(COMMERCIAL_LANDINGS,p[0]))return {mode:"page"};
 // Regional/provider search carries provider preference and must not be replaced by generic search.
 if((p[0]==='providers'&&p.length>1)||(p[0]==='internet'&&p.length>3)||p[0]==='local-guides')return {mode:"page"};
 return {mode:"global",label:"Find Plans"};
}
function GroupLinks({group,mobile,onChoose}){
 return group.sections.map(section=>{
  const links=section.links.filter(n=>!(mobile&&group.label==='Internet'&&quickPaths.has(n.to)));
  if(!links.length)return null;
  return <section className="fin-menu-column" key={section.title}><h3>{section.title}</h3>{links.map(n=><NavLink key={n.to} to={n.to} onClick={onChoose} className="fin-nav-item" data-testid={`${mobile?'mobile-':''}nav-${navId(n.to)}`}><span>{n.label}</span>{n.description&&<small>{n.description}</small>}</NavLink>)}</section>;
 });
}
export function SiteHeader() {
 const [activeMenu,setActiveMenu]=useState("");
 const [open,setOpen]=useState(false);
 const [mobileGroup,setMobileGroup]=useState("");
 const [searchOpen,setSearchOpen]=useState(false);
 const root=useRef(null);
 const location=useLocation();
 const presentation=searchPresentation(location.pathname);
 const closeAll=()=>{setSearchOpen(false);setOpen(false);setMobileGroup("");setActiveMenu("");};
 useEffect(closeAll,[location.pathname,location.search]);
 useEffect(()=>{
  const click=e=>{if(!root.current?.contains(e.target))closeAll();};
  const key=e=>{if(e.key!=="Escape")return;const trigger=root.current?.querySelector(searchOpen?'[data-testid="header-find-internet-btn"]':open?'[data-testid="mobile-menu-toggle"]':'nav[aria-label="Primary"] button[aria-expanded="true"]');if(trigger){closeAll();trigger.focus();}};
  document.addEventListener("pointerdown",click);window.addEventListener("keydown",key);
  return()=>{document.removeEventListener("pointerdown",click);window.removeEventListener("keydown",key);};
 },[searchOpen,open]);
 return <header ref={root} className="fin-site-header fin-grouped-header sticky top-0 z-50 border-b border-line" data-testid="site-header" data-location-mode={presentation.mode}>
  <div className="fin-container fin-header-row flex items-center justify-between">
   <Link to="/" aria-label="Find Internet Now home" data-testid="header-logo-link"><Logo/></Link>
   <nav aria-label="Primary" className="fin-grouped-desktop hidden items-center lg:flex">
    {GROUPED_PRIMARY_NAV.map(group=><div className="fin-nav-group" key={group.label} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setActiveMenu(v=>v===group.label?'':v);}}>
     <button className="fin-menu-trigger" type="button" aria-expanded={activeMenu===group.label} aria-controls={`header-menu-${group.label.toLowerCase()}`} onClick={()=>{setActiveMenu(v=>v===group.label?'':group.label);setSearchOpen(false);setOpen(false);}}>{group.label}<ChevronDown size={15} aria-hidden="true"/></button>
     {activeMenu===group.label&&<div id={`header-menu-${group.label.toLowerCase()}`} data-menu-group={group.label} className="fin-grouped-dropdown"><GroupLinks group={group} onChoose={closeAll}/></div>}
    </div>)}
   </nav>
   <div className="fin-header-actions flex items-center">
    {presentation.mode!=="page"&&<button type="button" onClick={()=>{setSearchOpen(v=>!v);setOpen(false);setMobileGroup("");setActiveMenu("");}} aria-expanded={searchOpen} aria-controls="site-location-search" aria-label={presentation.mode==="local"?`Change location — ${presentation.label}`:"Find Internet Near You"} className="fin-header-location" data-testid="header-find-internet-btn">{presentation.mode==="local"?<MapPin size={16} aria-hidden="true"/>:<Search size={16} aria-hidden="true"/>}<span>{presentation.label}</span>{presentation.mode==="local"&&<ChevronDown size={13} aria-hidden="true"/>}</button>}
    <button type="button" className="fin-btn-ghost h-11 w-11 px-0 lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open?"Close menu":"Open menu"} onClick={()=>{setOpen(v=>!v);setSearchOpen(false);setActiveMenu("");setMobileGroup("");}} data-testid="mobile-menu-toggle">{open?<X size={21}/>:<Menu size={21}/>}</button>
   </div>
  </div>
  {searchOpen&&<div id="site-location-search" className="fin-header-search-panel" data-testid="global-location-search"><div className="fin-container py-4"><div className="mx-auto flex max-w-3xl items-start gap-3"><div className="min-w-0 flex-1"><LocationSearch variant="compact" placeholder="City, ZIP code or address" buttonLabel="See My Options" autoFocus testPrefix="global-search"/></div><button type="button" className="fin-btn-ghost h-11 shrink-0 px-3" aria-label="Close search" onClick={()=>setSearchOpen(false)}><X size={20}/></button></div></div></div>}
  {open&&<nav id="mobile-nav" aria-label="Mobile" className="fin-grouped-mobile lg:hidden" data-testid="mobile-nav">
   <div className="fin-container">
    <section className="fin-mobile-quick"><h3>What are you looking for?</h3>{GROUPED_PRIMARY_NAV[0].sections[0].links.map(n=><NavLink key={n.to} to={n.to} onClick={closeAll} data-testid={`mobile-nav-${navId(n.to)}`}>{n.label}<ArrowRight size={16} aria-hidden="true"/></NavLink>)}</section>
    {GROUPED_PRIMARY_NAV.map(group=><div className="fin-mobile-menu-group" key={group.label}><button className="fin-mobile-menu-trigger" type="button" aria-expanded={mobileGroup===group.label} aria-controls={`mobile-menu-${group.label.toLowerCase()}`} onClick={()=>setMobileGroup(v=>v===group.label?'':group.label)}>{group.label}<ChevronDown size={18} aria-hidden="true"/></button>{mobileGroup===group.label&&<div className="fin-mobile-menu-links" id={`mobile-menu-${group.label.toLowerCase()}`}><GroupLinks group={group} mobile onChoose={closeAll}/></div>}</div>)}
   </div>
  </nav>}
 </header>;
}

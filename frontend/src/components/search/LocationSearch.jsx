import { customerFacingText, locationKindLabel } from "@/content/customerFacingText.mjs";
import approval from '@/seo/publication-approval.json';
import {protectZipLookup} from '@/seo/zipMigrationPolicy.mjs';
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { Search, MapPin, Building2, Map as MapIcon, Loader2, ArrowRight } from "lucide-react";
import { searchLocations } from "@/data";
import { looksLikeAddress, resolveAddressToZip, extractSearchZip, suggestStreetAddresses } from "@/data/adapters/lookupAdapter";
import { rememberAddressMapPin, clearAddressMapPin } from "@/data/client/addressMapPin.mjs";
import { rememberAddressDraft, rememberSelectedAddressDraft } from "@/data/client/addressDraft.mjs";
import { shoppingSearchDestination } from "@/content/shoppingSearchDestination.mjs";
import { cityFirstZipMapDestination } from "@/content/cityFirstMapRouting.mjs";
import { getDraftCitySuggestions } from "@/data/adapters/locationDiscoveryAdapter.mjs";
import { rankLocationSuggestions, unambiguousLocation } from "@/content/locationDiscovery.mjs";
import { createAddressSuggestionQueue, eligibleAddressPrefix } from "@/content/addressSuggestionQueue.mjs";
import { retainedSearchSuggestions } from "@/content/retainedSearchSuggestions.mjs";
import { namedAreaSearchSuggestions } from "@/data/adapters/namedAreaSearchAdapter.mjs";

const approvedZipRedirects=new Set(approval.approvedZipRedirectPaths||[]);
const ICONS = { zip: MapPin, city: Building2, state: MapIcon, address: MapPin, area: MapPin };

// Keep the same lookup sources and ranking for both typing and explicit submission.
async function collectSuggestions(q, preferredState, signal) {
  const [r, areas, cities, addresses] = await Promise.all([
    searchLocations(q), namedAreaSearchSuggestions(q).catch(()=>[]),
    getDraftCitySuggestions(q).catch(()=>[]),
    looksLikeAddress(q) ? suggestStreetAddresses(q, signal) : Promise.resolve([])
  ]);
  const local = rankLocationSuggestions(q,[...(r?.suggestions||[]),...cities,...areas],preferredState);
  const suggestions = [...addresses,...local];
  return {...r, query:q.trim(), suggestions, ...(addresses.length ? {status:"matches",message:""} : suggestions.length && r.status!=="address_needs_geocoder" ? {status:"matches",message:""} : {})};
}
const lookupError = q => ({query:q.trim(),status:"error",suggestions:[],message:"Location search is temporarily unavailable."});

/** Address / ZIP / city / state search with a structured suggestion panel. */
export function LocationSearch({ variant = "hero", placeholder = "Enter your address or ZIP code", buttonLabel = "Find Internet", onSelect, autoFocus = false, testPrefix = "search", defaultValue = "", preferredProvider = "", preferredProviderName = "", preferredState = "", preferredCenter = null }) {
  const [q, setQ] = useState(defaultValue);
  const [res, setRes] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [open, setOpen] = useState(false);
  const [panelStarted, setPanelStarted] = useState(false);
  const [lastMatches, setLastMatches] = useState([]);
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const location = useLocation();
  const listId = useId();
  const wrap = useRef(null);
  const reqId = useRef(0);
  const selectionEpoch = useRef(0);
  const typedQuery = useRef(defaultValue);
  const addressQueue = useRef(null);
  const centerKey = Array.isArray(preferredCenter) && preferredCenter.length===2 && preferredCenter.every(Number.isFinite) ? preferredCenter.join(",") : "";
  // Invalidate the latest asynchronous requests on unmount, not the epoch captured at mount.
  const invalidateRequests = useCallback(() => { ++selectionEpoch.current; ++reqId.current; }, []);
  useEffect(() => invalidateRequests, [invalidateRequests]);
  const resolvedAddress = useRef("");
  const invalidateSuggestionRequest = useCallback((id) => { if (reqId.current === id) ++reqId.current; }, []);

  // Independent address pipeline: first street letter starts immediately, then
  // intermediate responses can appear while the visitor is still typing.
  useEffect(() => {
    const proximity = centerKey ? centerKey.split(",").map(Number) : null;
    const queue = createAddressSuggestionQueue({
      request: async (query,signal) => {
        const [addresses,local] = await Promise.all([
          suggestStreetAddresses(query,signal,proximity),
          extractSearchZip(query) ? searchLocations(query).catch(()=>null) : Promise.resolve(null)
        ]);
        return [...addresses,...(local?.suggestions||[])];
      },
      onResult: (query,_latest,rows) => {
        const current = typedQuery.current.trim();
        if(!eligibleAddressPrefix(current))return;
        if(query===current){
          setRes({query,status:rows.length?"matches":"no_match",suggestions:rows});
          setActive(-1);
          if(rows.length){setLastMatches(rows);setPanelStarted(true);}
          setLoading(false);
        }else if(current.toLowerCase().startsWith(query.toLowerCase())){
          const compatible=retainedSearchSuggestions(rows,current);
          if(compatible.length){setLastMatches(compatible);setPanelStarted(true);setActive(-1);}
        }
      }
    });
    addressQueue.current=queue;
    return ()=>{queue.cancel();if(addressQueue.current===queue)addressQueue.current=null;};
  }, [centerKey, location.pathname]);

  useEffect(() => {
    const id = ++reqId.current;
    if (!q.trim()) { addressQueue.current?.cancel(); setRes(null); setLastMatches([]); setPanelStarted(false); setLoading(false); return undefined; }
    setLoading(true);
    if(eligibleAddressPrefix(q)){addressQueue.current?.enqueue(q.trim());return undefined;}
    addressQueue.current?.cancel();
    const controller=new AbortController();
    const t = setTimeout(() => {
      collectSuggestions(q,preferredState,controller.signal)
        .then(result => {if(id === reqId.current){setRes(result);setActive(-1);if(result.suggestions?.length){setLastMatches(result.suggestions);setPanelStarted(true);}}})
        .catch(() => id === reqId.current && setRes(lookupError(q)))
        .finally(() => id === reqId.current && setLoading(false));
    }, 80);
    return () => {clearTimeout(t); controller.abort(); invalidateSuggestionRequest(id);};
  }, [q,preferredState,invalidateSuggestionRequest]);

  useEffect(() => {
    const close = (e) => {if(wrap.current && !wrap.current.contains(e.target)){addressQueue.current?.cancel();setLoading(false);setOpen(false);setPanelStarted(false);setActive(-1);}};
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = async (s) => {
    const chosen = ++selectionEpoch.current;
    ++reqId.current; addressQueue.current?.cancel(); setResolving(false); setLoading(false);
    const fromAddressEntry = Boolean(resolvedAddress.current && s.zip);
    // A multi-match address suggestion must retain its original typed address.
    // The choice is ZIP-bound and held only in memory for the existing request form.
    if (resolvedAddress.current && s.zip) rememberSelectedAddressDraft(resolvedAddress.current, s);
    if (fromAddressEntry || s.kind === "address") rememberAddressMapPin(s); else clearAddressMapPin();
    resolvedAddress.current = "";
    setOpen(false);
    setPanelStarted(false); setLastMatches([]);
    setSubmitted(false);
    typedQuery.current=s.label; setQ(s.label);
    const sourceParams = new URLSearchParams(location.search);
    const intent = sourceParams.get("intent") || (["moving","lower-bill","disconnected"].includes(location.pathname.slice(1)) ? location.pathname.slice(1) : "");
    if (onSelect) onSelect(fromAddressEntry ? {...s, addressSearch:true} : s);
    else {
      // A provider-city, provider-state, or provider-profile search must retain
      // its explicit brand, even though the original route has no ?provider=.
      const brand = preferredProvider || sourceParams.get("provider");
      // ZIPs that are consolidated into cities use the same release-gated
      // canonical mapping as the map. Unchanged until migration activation.
      const resolvedHref = s.kind === "area" ? s.href : (s.kind === "address" || fromAddressEntry || brand ? s.href : (s.zip ? await cityFirstZipMapDestination(s.zip) : s.href));
      if (chosen !== selectionEpoch.current) return;
      let destination = resolvedHref === s.href
        ? shoppingSearchDestination(s.href, { providerId: brand, intent })
        : shoppingSearchDestination(resolvedHref, { providerId: brand, intent });
      shopEvent("location_search", {zip:s.zip || "",providerId:brand || "",page:location.pathname,intent});
      destination=protectZipLookup(destination,approvedZipRedirects);
      navigate(destination, {state:(s.kind === "address" || fromAddressEntry) ? {addressSearch:true, geographicLookupZip:s.zip, nearby: s.sublabel?.startsWith("Nearest ZIP") || false, searchPrecision:s.searchPrecision||"zip_research", addressEvidence:s.addressEvidence||null} : null});
    }
  };

  const selectSuggestion = async (s) => {
    if(s.autocompleteSource!=="mapbox")return choose(s);
    const id=++reqId.current;
    addressQueue.current?.cancel();setLoading(false);setResolving(true);setOpen(false);
    try{
      // A user-selected address is resolved independently; Mapbox results never
      // become FCC availability evidence or replace the existing map/geocoder.
      const result=await resolveAddressToZip(s.label);
      if(id!==reqId.current)return;
      const matched=result.status==="matches"&&result.suggestions.find(v=>v.zip===s.zip);
      resolvedAddress.current=s.label;
      return choose(matched?{...matched,label:s.label,structuredAddress:s.structuredAddress}:{
        ...s,searchPrecision:"zip_research",addressEvidence:null,sublabel:"ZIP-based lookup only"
      });
    }catch{
      if(id!==reqId.current)return;
      resolvedAddress.current=s.label;
      return choose({...s,searchPrecision:"zip_research",addressEvidence:null});
    }finally{if(id===reqId.current)setResolving(false);}
  };
  const submit = async (e) => {
    e.preventDefault();
    if (resolving || !q.trim()) return;
    setSubmitted(true);
    setOpen(true);
    const highlighted=active>=0&&displayedSuggestions[active]&&isSelectable(displayedSuggestions[active])?displayedSuggestions[active]:null;
    if(highlighted)return selectSuggestion(highlighted);
    if (looksLikeAddress(q)) {
      addressQueue.current?.cancel();
      resolvedAddress.current = "";
      const addressRequestId=++reqId.current; setLoading(false);
      setResolving(true);
      try {
        const result = await resolveAddressToZip(q);
        if(addressRequestId!==reqId.current)return;
        setRes(result); setOpen(true); setActive(-1); if(result.suggestions?.length){setLastMatches(result.suggestions);setPanelStarted(true);}
        if (result.status === "matches" && result.suggestions?.length) resolvedAddress.current = q.trim();
        // If the geocoder is unavailable, an explicitly entered ZIP can still
        // lead to that ZIP's results while retaining the visitor's address.
        if (result.status === "address_needs_geocoder" && result.suggestions?.some(s => s.zip === extractSearchZip(q))) {
          resolvedAddress.current = q.trim();
        }
        // Never silently claim a precise serviceable home or navigate on a failed geocode.
        if (result.status === "matches" && result.suggestions.length === 1) {
          rememberAddressDraft(q, result.suggestions[0].zip);
          choose(result.suggestions[0]);
        }
      } catch {
        if(addressRequestId!==reqId.current)return;
        setRes({ query:q, status:"address_needs_geocoder", suggestions:[], message:"We could not match this address. Enter your ZIP or city to browse nearby networks." });
        setOpen(true);
      } finally { if(addressRequestId===reqId.current)setResolving(false); }
      return;
    }
    // A complete ZIP can be submitted immediately, even before suggestions finish.
    const zip = extractSearchZip(q);
    const current = res?.query?.trim() === q.trim() ? res : null;
    const zipHit = current?.suggestions?.find(s => s.kind === "zip" && s.zip === zip);
    if (zipHit) return choose(zipHit);
    if (zip) return choose({ kind: "zip", label: zip, zip, href: `/zip/${zip}` });
    // A partial number may be a house number. Never silently choose its only ZIP match.
    if (/^\d{1,4}$/.test(q.trim())) return;
    // A quick Enter/click must not require a second submission just because the debounce
    // or lookup was still pending. Invalidate the typing request and resolve this query.
    let result = current;
    if (!result || loading) {
      const submitId = ++reqId.current;
      setLoading(false);
      setResolving(true);
      try {
        result = await collectSuggestions(q,preferredState);
        if(submitId !== reqId.current)return;
        setRes(result);
        if(result.suggestions?.length){setLastMatches(result.suggestions);setPanelStarted(true);}
      } catch {
        if(submitId !== reqId.current)return;
        result = lookupError(q);
        setRes(result);
      } finally {
        if(submitId === reqId.current)setResolving(false);
      }
    }
    const list = result?.suggestions || [];
    const exactState = list.find(s=>s.kind==='state' && (s.label.toLowerCase()===q.trim().toLowerCase() || s.id.toLowerCase()===('state-'+q.trim().toLowerCase())));
    if(exactState)return choose(exactState);
    const exact = unambiguousLocation(q,list);
    if (exact) return choose(exact);
    if (list.length===1) return choose(list[0]);
  };

  const onKey = (e) => {
    const selectable = displayedSuggestions.map((s,i)=>isSelectable(s)?i:-1).filter(i=>i>=0);
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive(a=>selectable.find(i=>i>a) ?? a); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(a=>[...selectable].reverse().find(i=>i<a) ?? -1); }
    else if (e.key === "Escape" && open && q.trim()) { e.preventDefault(); e.stopPropagation(); addressQueue.current?.cancel();setLoading(false);setOpen(false);setPanelStarted(false);setActive(-1); }
  };

  const hero = variant === "hero";
  // Keep the last complete result list unchanged until the next response is ready.
  // Only compatible rows are actionable during a refresh; do not filter the visible
  // list on each keypress or resize/reanimate the dropdown on partial responses.
  const pending = loading || resolving;
  const currentResult = res?.query?.trim() === q.trim() ? res : null;
  const awaitingReplacement = loading && !resolving && !currentResult;
  const displayedSuggestions = awaitingReplacement ? lastMatches : (currentResult?.suggestions || []);
  const compatible = awaitingReplacement ? new Set(retainedSearchSuggestions(displayedSuggestions,q)) : null;
  const isSelectable = s => !resolving && (!compatible || compatible.has(s));
  const suggestions = displayedSuggestions.filter(isSelectable);
  const showPanel = Boolean(open && q.trim() && (panelStarted || displayedSuggestions.length));
  const showEmpty = showPanel && !displayedSuggestions.length;

  const incompleteNumber = /^\d{1,4}$/.test(q.trim());
  const message = open && submitted && !pending && !suggestions.length && !showPanel
    ? incompleteNumber ? "Enter a complete ZIP code or street address."
      : currentResult?.status === "error" ? "Search is temporarily unavailable. Please try again."
      : "No matching location. Check your address, city or ZIP code."
    : "";
  return (
    <div ref={wrap} className="relative w-full" data-testid={`${testPrefix}-root`} data-search-ui="progressive-suggestions-v6">
      <form onSubmit={submit} role="search" className="flex w-full min-w-0 flex-col gap-2 sm:flex-row">
        <label className="relative block w-full min-w-0 flex-1">
          <span className="sr-only">Address, ZIP code, city or state</span>
          <Search className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink ${hero ? "h-5 w-5" : "h-4 w-4"}`} aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => { typedQuery.current=e.target.value; ++selectionEpoch.current; reqId.current++; setResolving(false); setSubmitted(false); resolvedAddress.current = ""; setLoading(Boolean(e.target.value.trim())); if(!e.target.value.trim()){setRes(null);setLastMatches([]);setPanelStarted(false);} setQ(e.target.value); if(e.target.value.trim() && showPanel)setPanelStarted(true); setOpen(true); setActive(-1); }}
            onFocus={() => {setOpen(true);if(suggestions.length)setPanelStarted(true);if(eligibleAddressPrefix(q)&&!currentResult){setLoading(true);addressQueue.current?.enqueue(q.trim());}}}
            onKeyDown={onKey}
            autoFocus={autoFocus}
            placeholder={placeholder}
            className={`fin-input ${hero ? "h-14 pl-12 text-[17px]" : "h-11 pl-10"}`}
            role="combobox"
            aria-expanded={Boolean(showPanel)}
            aria-controls={showPanel ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={showPanel && active>=0 && displayedSuggestions[active] && isSelectable(displayedSuggestions[active]) ? `${listId}-option-${active}` : undefined}
            autoComplete="off"
            data-testid={`${testPrefix}-input`}
          />
          {resolving && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-electric" aria-label="Searching" data-testid={`${testPrefix}-loading`} />}
        </label>
        <button type="submit" disabled={resolving} className={`fin-btn-primary w-full shrink-0 sm:w-auto ${hero ? "fin-btn-lg" : ""}`} data-testid={`${testPrefix}-submit`}>
          {resolving ? "Locating…" : buttonLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-lg border-2 border-ink bg-white shadow-float" data-testid={`${testPrefix}-panel`}>
          <ul id={listId} role="listbox" aria-busy={loading || resolving} className="h-64 max-h-[40vh] overflow-y-auto overscroll-contain py-1">
            {displayedSuggestions.map((s, i) => {
              const Icon = ICONS[s.kind] || MapPin;
              return (
                <li key={s.kind === "address" ? s.label : s.id} id={`${listId}-option-${i}`} role="option" aria-disabled={!isSelectable(s) || undefined} aria-selected={isSelectable(s) && i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={!isSelectable(s)} onClick={() => selectSuggestion(s)} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${i === active ? "bg-ice" : "hover:bg-mist"}`} data-testid={`${testPrefix}-suggestion-${s.id}`}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ink text-white"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-semibold text-ink">{customerFacingText(s.label)}</span>
                      <span className="block break-words text-sm text-slate">{customerFacingText(s.sublabel)}</span>
                    </span>
                    <span className="fin-tag border-line-strong text-dim">{locationKindLabel(s.kind)}</span>
                  </button>
                </li>
              );
            })}
            {showEmpty && !pending && <li role="presentation" className="px-4 py-3 text-sm text-slate">No matches</li>}
          </ul>
        </div>
      )}
      {message && <p role="status" className="mt-1 text-xs text-slate" data-testid={`${testPrefix}-submit-feedback`}>{message}</p>}
    </div>
  );
}

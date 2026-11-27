import { useEffect, useId, useRef, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { Search, MapPin, Building2, Map as MapIcon, Loader2, Info, ArrowRight } from "lucide-react";
import { searchLocations } from "@/data";
import { looksLikeAddress, resolveAddressToZip } from "@/data/adapters/lookupAdapter";
import { rememberAddressDraft, rememberSelectedAddressDraft } from "@/data/client/addressDraft.mjs";
import { shoppingSearchDestination } from "@/content/shoppingSearchDestination.mjs";
import { OnlineRequestDialog } from "@/components/checkout/OnlineRequestDialog";

const ICONS = { zip: MapPin, city: Building2, state: MapIcon, address: MapPin };

/** Address / ZIP / city / state search with a structured suggestion panel. */
export function LocationSearch({ variant = "hero", placeholder = "Enter your address or ZIP code", buttonLabel = "Find Internet", onSelect, autoFocus = false, testPrefix = "search", defaultValue = "", preferredProvider = "", preferredProviderName = "", preferredState = "" }) {
  const [q, setQ] = useState(defaultValue);
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [helpOpen,setHelpOpen]=useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const location = useLocation();
  const listId = useId();
  const wrap = useRef(null);
  const reqId = useRef(0);
  const resolvedAddress = useRef("");

  useEffect(() => {
    if (!q.trim()) { setRes(null); return undefined; }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(() => {
      searchLocations(q)
        .then((r) => id === reqId.current && setRes(r))
        .catch(() => id === reqId.current && setRes({ status: "error", suggestions: [], message: "Location search is temporarily unavailable." }))
        .finally(() => id === reqId.current && setLoading(false));
    }, 140);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e) => wrap.current && !wrap.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = (s) => {
    // A multi-match address suggestion must retain its original typed address.
    // The choice is ZIP-bound and held only in memory for the existing request form.
    if (resolvedAddress.current && s.zip) rememberSelectedAddressDraft(resolvedAddress.current, s);
    resolvedAddress.current = "";
    setOpen(false);
    setQ(s.kind === "zip" ? s.label : s.label);
    const sourceParams = new URLSearchParams(location.search);
    const intent = sourceParams.get("intent") || (["moving","lower-bill","disconnected"].includes(location.pathname.slice(1)) ? location.pathname.slice(1) : "");
    if (onSelect) onSelect(s);
    else {
      // A provider-city, provider-state, or provider-profile search must retain
      // its explicit brand, even though the original route has no ?provider=.
      const brand = preferredProvider || sourceParams.get("provider");
      const destination = shoppingSearchDestination(s.href, { providerId: brand, intent });
      shopEvent("location_search", {zip:s.zip || "",providerId:brand || "",page:location.pathname,intent});
      navigate(destination, {state:s.kind === "address" ? {geographicLookupZip:s.zip, nearby: s.sublabel?.startsWith("Nearest ZIP") || false, searchPrecision:s.searchPrecision||"zip_research", addressEvidence:s.addressEvidence||null} : null});
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (resolving) return;
    if (looksLikeAddress(q)) {
      resolvedAddress.current = "";
      setResolving(true);
      try {
        const result = await resolveAddressToZip(q);
        setRes(result); setOpen(true); setActive(-1);
        if (result.status === "matches" && result.suggestions?.length) resolvedAddress.current = q.trim();
        // Never silently claim a precise serviceable home or navigate on a failed geocode.
        if (result.status === "matches" && result.suggestions.length === 1) {
          rememberAddressDraft(q, result.suggestions[0].zip);
          choose(result.suggestions[0]);
        }
      } catch {
        setRes({ query:q, status:"address_needs_geocoder", suggestions:[], message:"We could not match this address. Enter your ZIP or city to browse nearby networks." });
        setOpen(true);
      } finally { setResolving(false); }
      return;
    }
    const list = res?.suggestions || [];
    if (active >= 0 && list[active]) return choose(list[active]);
    const zip = q.match(/\b(\d{5})\b/)?.[1];
    const zipHit = list.find((s) => s.kind === "zip" && s.zip === zip);
    if (zipHit) return choose(zipHit);
    if (zip) return choose({ kind: "zip", label: zip, zip, href: `/zip/${zip}` });
    if (list[0]) return choose(list[0]);
    setOpen(true);
  };

  const onKey = (e) => {
    const n = res?.suggestions?.length || 0;
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(n - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === "Escape") setOpen(false);
  };

  const requestHelp=()=>{
    const zip=q.match(/\b(\d{5})\b/)?.[1] || "";
    if (zip && looksLikeAddress(q)) rememberAddressDraft(q,zip);
    setOpen(false);
    setHelpOpen(true);
  };
  const hero = variant === "hero";
  const showPanel = open && q.trim();
  return (
    <div ref={wrap} className="relative w-full" data-testid={`${testPrefix}-root`}>
      <form onSubmit={submit} role="search" className={`flex w-full gap-2 ${hero ? "flex-col sm:flex-row" : ""}`}>
        <label className="relative flex-1">
          <span className="sr-only">Address, ZIP code, city or state</span>
          <Search className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink ${hero ? "h-5 w-5" : "h-4 w-4"}`} aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => { resolvedAddress.current = ""; setQ(e.target.value); setOpen(true); setActive(-1); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKey}
            autoFocus={autoFocus}
            placeholder={placeholder}
            className={`fin-input ${hero ? "h-14 pl-12 text-[17px]" : "h-11 pl-10"}`}
            role="combobox"
            aria-expanded={Boolean(showPanel)}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            data-testid={`${testPrefix}-input`}
          />
          {(loading || resolving) && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-electric" aria-label="Searching" data-testid={`${testPrefix}-loading`} />}
        </label>
        <button type="submit" disabled={resolving} className={`fin-btn-primary ${hero ? "fin-btn-lg" : ""}`} data-testid={`${testPrefix}-submit`}>
          {resolving ? "Locating…" : buttonLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {showPanel && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-lg border-2 border-ink bg-white shadow-float animate-rise" data-testid={`${testPrefix}-panel`}>
          {res?.message && (
            <p className="flex items-start gap-2 border-b border-line bg-flare-wash px-4 py-3 text-sm font-medium text-ink" data-testid={`${testPrefix}-status-${res.status}`}>
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-flare-ink" aria-hidden="true" /> {res.message}
            </p>
          )}
          {!res && loading && <p className="px-4 py-3 text-sm text-slate">Searching markets…</p>}
          <ul id={listId} role="listbox" className="max-h-80 overflow-auto py-1">
            {(res?.suggestions || []).map((s, i) => {
              const Icon = ICONS[s.kind];
              return (
                <li key={s.id} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${i === active ? "bg-ice" : "hover:bg-mist"}`} data-testid={`${testPrefix}-suggestion-${s.id}`}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ink text-white"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{s.label}</span>
                      <span className="block truncate text-sm text-slate">{s.sublabel}</span>
                    </span>
                    <span className="fin-tag border-line-strong text-dim">{s.kind}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!res?.suggestions?.length && !loading && !resolving && <div className="border-t border-line bg-ice p-3">
            <p className="mb-2 text-sm text-ink">Want help finding an internet plan for your address?</p>
            <button type="button" className="fin-btn-primary min-h-11 w-full" onClick={requestHelp} data-testid={`${testPrefix}-help-request`}>Help me find internet <ArrowRight className="ml-2 inline h-4 w-4" /></button>
          </div>}
        </div>
      )}
      <OnlineRequestDialog open={helpOpen} onOpenChange={setHelpOpen} zip={q.match(/\b(\d{5})\b/)?.[1] || ""} state={preferredState} providerId={preferredProvider} provider={preferredProviderName}
        intent={new URLSearchParams(location.search).get("intent") || (["moving","lower-bill","disconnected"].includes(location.pathname.slice(1)) ? location.pathname.slice(1) : "")} />
    </div>
  );
}

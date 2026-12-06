import { useEffect, useRef, useState } from "react";
import { TECH_META } from "@/config/technologies";
import { providerLogoSources } from "@/data/providers/logoDev.mjs";

export function ProviderMark({ profile, name, size = "md", loading }) {
  const label = profile?.name || name || "?";
  const initials = label.replace(/[^A-Za-z0-9& ]/g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
  const dim = size === "hero" ? "h-[60px] w-[104px] text-2xl" : size === "lg" ? "h-12 w-12 text-base" : size === "sm" ? "h-8 w-8 text-[11px]" : "h-10 w-10 text-sm";
  const images = providerLogoSources(profile, label);
  const key = images.join("|");
  // Remember failures for the current provider only: local image -> Logo.dev -> initials.
  const [failed, setFailed] = useState({ key: "", urls: [] });
  const failures = failed.key === key ? failed.urls : [];
  const src = images.find(url => !failures.includes(url));
  const imageRef=useRef(null);
  const markFailed=()=>setFailed(previous => ({key,urls:[...new Set([...(previous.key===key?previous.urls:[]),src])]}));
  // SSR images can fail before React attaches its onError handler.
  useEffect(()=>{const img=imageRef.current;if(src&&img?.complete&&img.naturalWidth===0)markFailed();},[key,src]); // eslint-disable-line react-hooks/exhaustive-deps
  if (src) return <img key={src} ref={imageRef} src={src} alt={`${label} logo`}
    className={`${dim} shrink-0 rounded-md border border-line bg-white object-contain p-0.5`}
    loading={loading || (size === "hero" ? "eager" : "lazy")} decoding="async" referrerPolicy="strict-origin-when-cross-origin"
    onError={markFailed}
    data-testid="provider-brand-logo" />;
  return (
    <span className={`${dim} grid shrink-0 place-items-center rounded-md font-mono font-bold text-white`}
      style={{ background: "#0B1634", border: `2px solid ${profile?.brandColor || "#61e4c3"}` }} aria-hidden="true" data-testid="provider-logo-fallback">
      {initials}
    </span>
  );
}

export function TechTag({ tech }) {
  const m = TECH_META[tech] || TECH_META.other;
  return (
    <span className="fin-tag border-line-strong bg-white text-ink" data-testid={`tech-tag-${tech}`}>
      <span className="h-2 w-2 rounded-full" style={{ background: m.color }} aria-hidden="true" /> {m.label}
    </span>
  );
}

export const fmtMbps = (v) => (v === null || v === undefined ? "—" : v >= 1000 ? `${(v / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} Gbps` : `${v} Mbps`);
export const fmtPct = (v) => (v === null || v === undefined ? "—" : `${Number(v).toFixed(v % 1 ? 1 : 0)}%`);

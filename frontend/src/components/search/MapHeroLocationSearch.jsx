import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { useLocation } from "react-router-dom";

/** Compact location control shared by every map-based hero. */
export function MapHeroLocationSearch({ children, id, testId, label = "Change location", closeKey }) {
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => {
    const details = ref.current;
    if (!details) return;
    const open = () => { details.open = true; details.querySelector("input")?.focus({ preventScroll: true }); };
    const hash = () => { if (id && window.location.hash === `#${id}`) open(); };
    const click = event => {
      const target = event.target instanceof Element ? event.target.closest("a") : null;
      if (id && target?.getAttribute("href") === `#${id}`) open();
      else if (!details.contains(event.target)) details.open = false;
    };
    const key = event => { if (event.key === "Escape" && details.open) { details.open = false; details.querySelector("summary")?.focus(); } };
    details.open = false;
    hash();
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    window.addEventListener("hashchange", hash);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); window.removeEventListener("hashchange", hash); };
  }, [id, location.pathname, location.search, closeKey]);
  return <details ref={ref} id={id} className="fin-city-change-location fin-map-hero-search" data-testid={testId}>
    <summary><Search size={16} aria-hidden="true"/><span>{label}</span></summary>
    <div className="fin-city-location-popover fin-map-hero-search-popover">{children}</div>
  </details>;
}

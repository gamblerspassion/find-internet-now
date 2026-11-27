import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { MapPinOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { siteConfig } from "@/config/site";
import { mapTheme } from "@/config/mapTheme";
import { getMapEngine } from "./engine/registry";

/**
 * React wrapper around the pluggable map engine (default: existing SIGNAL G2 engine).
 * Mounts client-side only and never blocks search or availability checks.
 * `focus` = {zip|state|city, camera} is routed to the engine's focusMarket (SIGNAL controller).
 */
export const MapCanvas = forwardRef(function MapCanvas(
  { camera, focus, pins = [], activePinId, boundary, layers = [], selection, basemap = "satellite", lens = "auto", onPinClick, onFeatureClick, onEngine, className = "", testId = "map-canvas" },
  ref,
) {
  const el = useRef(null);
  const ctl = useRef(null);
  const cbs = useRef({});
  const navigate = useNavigate();
  cbs.current = { onPinClick, onFeatureClick, navigate, onEngine };
  const [status, setStatus] = useState("loading");
  const [mapNotice, setMapNotice] = useState("");
  // MapLibre can fire onReady before engine.mount resolves. Never issue focus
  // until both the style and controller are ready, or national view remains stuck.
  const readySignal = useRef(false);
  const [controllerEpoch, setControllerEpoch] = useState(0);
  const lastCamera = useRef(camera);
  const currentOverlays = useRef({ layers, selection });
  currentOverlays.current = { layers, selection };

  useImperativeHandle(ref, () => ({
    zoomBy: (d) => ctl.current?.zoomBy(d),
    resetNorth: () => ctl.current?.resetNorth(),
    flyTo: (c) => { lastCamera.current = c; ctl.current?.flyTo(c); },
    home: () => (ctl.current?.home ? ctl.current.home() : ctl.current?.flyTo(mapTheme.initialCamera)),
    resize: () => ctl.current?.resize(),
    focusMarket: (where) => ctl.current?.focusMarket?.(where),
  }));

  useEffect(() => {
    let cancelled = false;
    readySignal.current = false;
    setStatus("loading");
    getMapEngine()
      .mount({
        container: el.current,
        styleUrl: siteConfig.mapStyleUrl,
        camera: lastCamera.current || camera || mapTheme.initialCamera,
        basemap,
        lens,
        onPinClick: (p) => cbs.current.onPinClick?.(p),
        onFeatureClick: (f) => cbs.current.onFeatureClick?.(f),
        onZipClick: (zip) => cbs.current.navigate(`/zip/${zip}`),
        onView: (where) => {
          if (where?.kind === "state" && /^[A-Za-z]{2}$/.test(where.state || "")) {
            cbs.current.navigate(`/internet/${where.state.toLowerCase()}`);
          }
        },
        onReady: () => {
          if (cancelled) return;
          readySignal.current = true;
          if (ctl.current) setStatus("ready");
        },
      })
      .then((c) => {
        if (cancelled) return c.destroy();
        ctl.current = c;
        setControllerEpoch(n => n + 1);
        cbs.current.onEngine?.({ tilesConnected: Boolean(c.tilesConnected), officialAssets: Boolean(c.officialAssets) });
        setStatus(readySignal.current ? "ready" : "styling");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
      ctl.current?.destroy();
      ctl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [basemap]);

  const ready = status === "ready" && controllerEpoch > 0;
  useEffect(() => {
    if (!ready || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => ctl.current?.resize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [ready]);
  const camKey = camera ? `${camera.center?.join(",")}:${camera.zoom}` : "";
  const focusKey = focus ? `${focus.zip || ""}|${focus.state || ""}|${focus.city || ""}` : "";
  useEffect(() => {
    if (!ready) return;
    let active = true;
    setMapNotice("");
    if (focus && ctl.current?.focusMarket) {
      Promise.resolve(ctl.current.focusMarket({ ...focus, camera: focus.camera || camera }))
        .then(result => {
          if (!active || result?.stale) return;
          if (result?.found === false) {
            setMapNotice("A close-up map is not available for this location. Provider options are still shown alongside.");
            return;
          }
          // The SIGNAL flight clears the previous provider overlay. Reapply
          // the currently selected network *after* the new ZIP/city finishes
          // loading so a chosen provider never vanishes during the map flight.
          const overlays = currentOverlays.current;
          if (overlays.selection) ctl.current?.setCoverageLayers?.(overlays.layers, overlays.selection);
          if (result?.scope === "state" && focus.city)
            setMapNotice("Showing the wider state area. Search a ZIP for a closer view.");
          else if (result?.scope === "state" && focus.zip)
            setMapNotice("Showing the wider area for this ZIP. Explore providers in the results.");
        }).catch((error) => {
          if (!active) return;
          console.warn("SIGNAL market focus failed", error);
          setMapNotice("The local map could not focus on this area. Provider options are still available.");
        });
    } else if (camera) ctl.current?.flyTo(camera);
    lastCamera.current = focus?.camera || camera;
    return () => { active = false; };
  }, [ready, controllerEpoch, camKey, focusKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ready) ctl.current?.setPins(pins, activePinId); }, [ready, pins, activePinId]);
  useEffect(() => { if (ready) ctl.current?.setBoundary(boundary || null); }, [ready, boundary]);
  useEffect(() => { if (ready) ctl.current?.setLens?.(lens); }, [ready, lens]);
  useEffect(() => { if (ready && selection) ctl.current?.setCoverageLayers(layers, selection); }, [ready, layers, selection]);

  return (
    <div className={`fin-map-surface relative h-full w-full overflow-hidden bg-[var(--fin-map-bg)] ${className}`} data-testid={testId} data-map-status={status} data-map-engine={getMapEngine().name} data-basemap={basemap}>
      <div className="absolute inset-0"><div ref={el} className="h-full w-full" aria-label="Interactive internet coverage map" role="region" /></div>
      {status === "loading" || status === "styling" ? (
        <div className="fin-map-skeleton absolute inset-0 pointer-events-none" aria-hidden="true" />
      ) : null}
      {mapNotice && status !== "error" && (
        <div className="pointer-events-none absolute bottom-10 left-3 right-3 z-10 mx-auto max-w-sm fin-map-glass rounded-lg px-3 py-2 text-center text-xs font-semibold" data-testid="map-wider-area-note">
          {mapNotice}
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center" data-testid="map-error">
          <div className="fin-map-glass max-w-xs rounded-lg p-5">
            <MapPinOff className="mx-auto mb-2 h-6 w-6 text-[#61e4c3]" aria-hidden="true" />
            <p className="font-semibold text-white">The map couldn't load.</p>
            <p className="mt-1 text-sm text-[#bfd7da]">Search and availability checks still work.</p>
          </div>
        </div>
      )}
    </div>
  );
});

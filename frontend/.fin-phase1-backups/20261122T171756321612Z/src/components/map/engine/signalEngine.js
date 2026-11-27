import { SignalG2Map } from "@/vendor/signal-engine/src/SignalG2Map.mjs";
import { SignalG2Controller } from "@/vendor/signal-engine/src/SignalG2Controller.mjs";
import { applyLightTheme, createCoverageSync, createPinManager, loadMapLibre, reducedMotion } from "./shared";
import { signalConfig } from "./signalConfig";
import { connectNationalRadar } from "./nationalRadarBridge";

/**
 * Adapter: the EXISTING SIGNAL G2 MapLibre 5.6.2 engine (vendor/signal-engine, unmodified)
 * exposed through the FIN MapController contract (src/types/map.ts).
 * - SignalG2Map: map, PMTiles protocol, Census/ZCTA/H3 overlays, lenses, flight director,
 *   official boundary rendering, verified H3 provider zones, ZCTA/state hit-testing.
 * - SignalG2Controller (when REACT_APP_SIGNAL_ASSETS_BASE is set): official cameras,
 *   official ZCTA boundaries, SIGNAL market + context clients for zip/state/city/home focus.
 * FIN adds only: light restyle option, pins, generic GeoJSON/PMTiles CoverageLayers, React sync.
 */
const LIGHT_SELECTED = [
  ["signal-selected-fill", "fill-color", "#0CAD81"], ["signal-selected-fill", "fill-opacity", 0.07],
  ["signal-selected-glow", "line-color", "#61E4C3"], ["signal-selected-glow", "line-opacity", 0.35],
  ["signal-selected-edge", "line-color", "#087C67"], ["signal-selected-edge", "line-opacity", 0.95],
  ["signal-night-underlay", "background-color", "#F4F7FC"],
  ["signal-us-outside-dim", "fill-color", "#E2E8F0"], ["signal-us-outside-dim", "fill-opacity", 0.55],
  ["signal-state-borders", "line-color", "#64748B"],
];

function techLens(selection) {
  const t = selection.technologies || [];
  return t.length === 1 && (t[0] === "fiber" || t[0] === "cable") ? t[0] : null;
}

export const signalEngine = {
  name: "signal-g2",
  capabilities: { lenses: ["night", "fiber", "cable", "broadband", "off"], basemaps: ["light", "satellite"] },
  async mount({ container, styleUrl, camera, basemap = "light", lens, onFeatureClick, onPinClick, onZipClick, onStateClick, onReady, onView }) {
    const { maplibregl } = await loadMapLibre();
    const cfg = signalConfig();
    const satellite = basemap === "satellite";
    // The archived SIGNAL renderer looks up the mask origin through this global.
    // Keep it synchronized with the same verified assets used by the React controller.
    globalThis.SIGNAL_G2_CONFIG = { ...(globalThis.SIGNAL_G2_CONFIG || {}), assetsBase: `${cfg.assetsBase.replace(/\/?$/, "/")}` };
    const g2 = new SignalG2Map({
      maplibregl,
      container,
      preview: null,
      tiles: cfg.tiles,
      style: satellite ? "v19-night" : (cfg.style === "v19-night" ? styleUrl : cfg.style || styleUrl),
      onZipClick: (zip) => onZipClick?.(zip),
      onStateClick: (fips) => (ctl ? ctl.stateByFips(fips) : onStateClick?.(fips)),
      onMetric: (m) => m.kind.endsWith("error") && console.warn("SIGNAL map diagnostic", m),
    });
    const ctl = cfg.assetsBase ? new SignalG2Controller({ base: cfg.assetsBase.replace(/\/?$/, "/"), map: g2, onSelection: (s) => onView?.(s) }) : null;
    if (ctl) await ctl.start(); else await g2.initialize();
    const map = g2.getMap();
    let radarController = null, radarStopped = false;
    const startRadar = () => { if (!satellite || radarController || radarStopped) return;
      connectNationalRadar(map).then(c => { if (radarStopped) c.destroy(); else radarController = c; }).catch(e => console.warn("Optional national radar unavailable", e));
    };
    const restyle = () => {
      if (satellite) return;
      LIGHT_SELECTED.forEach(([id, p, v]) => { try { if (map.getLayer(id)) map.setPaintProperty(id, p, v); } catch { /* layer variant */ } });
    };
    let done = false;
    const onLoaded = () => { if (done) return; done = true; if (!satellite) applyLightTheme(map); restyle(); startRadar(); onReady?.(); };
    if (map.isStyleLoaded()) onLoaded(); else { map.once("idle", onLoaded); map.once("styledata", () => setTimeout(onLoaded, 300)); setTimeout(onLoaded, 4000); }
    let userLens = lens && lens !== "auto" ? lens : null;
    let activeLens = satellite ? "off" : (userLens || cfg.lens);
    g2.setLayerMode(activeLens);
    restyle();
    if (camera) map.jumpTo({ center: camera.center, zoom: camera.zoom });

    let boundary = null;
    let lastSelection = null;
    const setPins = createPinManager(maplibregl, map, onPinClick);
    const syncCoverage = createCoverageSync(map, onFeatureClick);
    const whenLoaded = (fn) => (map.isStyleLoaded() ? fn() : map.once("idle", fn));
    // pins & DOM markers don't depend on style; coverage waits for style.
    const applyLens = (selection) => {
      const next = satellite ? "off" : (userLens || (selection && techLens(selection)) || cfg.lens);
      if (next !== activeLens) { activeLens = next; g2.setLayerMode(next); restyle(); }
    };
    const focusCamera = (c) => g2.focus({ center: c.center, bounds: c.bbox || null, zoom: c.zoom, boundary, purpose: c.zoom >= 9 ? "zip" : c.zoom >= 5 ? "state" : "home", preferInstant: reducedMotion() }).then(restyle);

    return {
      tilesConnected: Object.keys(cfg.tiles).length > 0,
      officialAssets: Boolean(ctl),
      flyTo: focusCamera,
      /** Market focus: SIGNAL controller (official camera + boundary) when assets exist, else camera hint. */
      async focusMarket({ zip, state, city, camera: cam }) {
        if (ctl) {
          // Search focus uses authentic SIGNAL camera and boundary assets.
          // Do not swallow focus exceptions or silently return to the national map.
          const result = await (zip ? ctl.zip(zip) : city && state ? ctl.city(city, state) : state ? ctl.state(state) : Promise.resolve(null));
          if (result?.found || result?.stale) { restyle(); return result; }
        }
        if (cam) { await focusCamera(cam); return { found:true, scope:"market_camera" }; }
        return { found:false, scope:"local_camera_unavailable" };
      },
      home: () => (ctl ? ctl.home() : g2.home()),
      setLens(mode) { userLens = mode === "auto" ? null : mode; applyLens(lastSelection); },
      fitBounds: (bbox) => g2.focus({ center: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], bounds: bbox, boundary }),
      zoomBy: (d) => map.easeTo({ zoom: map.getZoom() + d, duration: reducedMotion() ? 0 : 300 }),
      resetNorth: () => map.easeTo({ bearing: 0, pitch: 0, duration: reducedMotion() ? 0 : 400 }),
      resize: () => map.resize(),
      setPins,
      setBoundary: (b) => {
        if (ctl && !b?.geojson) return; // the SIGNAL controller supplies official boundaries itself
        boundary = b?.geojson?.features?.[0] || null;
        g2.setBoundary(boundary);
      },
      setCoverageLayers: (layers, selection) => whenLoaded(() => {
        lastSelection = selection;
        applyLens(selection);
        syncCoverage(layers, selection);
        const pid = selection.compare?.enabled ? (selection.compare.view === "b" ? selection.compare.b : selection.compare.a) : selection.providerId;
        const h3 = layers.find((l) => l.kind === "h3" && l.available && l.providerId === pid && l.signal);
        if (h3 && !satellite) {
          const requested = userLens && ["fiber", "cable"].includes(userLens)
            ? userLens : selection.technologies?.length === 1 ? selection.technologies[0] : null;
          const verified = h3.signal.alternatives || [];
          const selected = (requested && verified.find(v => v.technology === requested)) || verified[0]
            || {networkId: h3.signal.networkId, cells: h3.signal.cells};
          g2.showProviderCoverage({market: h3.signal.market, networkId: selected.networkId, verifiedCells: selected.cells});
        } else g2.clearProviderCoverage();
      }),
      destroy: () => { radarStopped = true; radarController?.destroy(); g2.destroy(); },
    };
  },
};

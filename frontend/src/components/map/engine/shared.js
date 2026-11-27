import { mapTheme } from "../../../config/mapTheme";
import { TECH_META } from "../../../config/technologies";

/** Helpers shared by every MapLibre-based engine adapter (pins, generic coverage layers, light theme). */
export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function applyLightTheme(map) {
  for (const layer of map.getStyle()?.layers || []) {
    const id = layer.id.toLowerCase();
    if (id.startsWith("signal-")) continue;
    try {
      if (layer.type === "background") map.setPaintProperty(layer.id, "background-color", mapTheme.background);
      else if (layer.type === "fill" && id.includes("water")) map.setPaintProperty(layer.id, "fill-color", mapTheme.water);
      else if (layer.type === "fill" && (id.includes("park") || id.includes("landcover") || id.includes("wood"))) map.setPaintProperty(layer.id, "fill-color", mapTheme.park);
      else if (layer.type === "symbol" && layer.layout?.["text-field"]) {
        map.setPaintProperty(layer.id, "text-color", mapTheme.label);
        map.setPaintProperty(layer.id, "text-halo-color", mapTheme.labelHalo);
        map.setPaintProperty(layer.id, "text-halo-width", 1.6);
      } else if (layer.type === "line" && id.includes("boundary")) map.setPaintProperty(layer.id, "line-color", mapTheme.boundary);
    } catch {
      /* style variant without that property */
    }
  }
}

export function createPinManager(maplibregl, map, onPinClick) {
  let markers = [];
  return (pins, activeId) => {
    markers.forEach((m) => m.remove());
    markers = pins.map((pin) => {
      const geographic = pin.id === "locality-point";
      const el = document.createElement(geographic ? "span" : "button");
      if(geographic)el.setAttribute("role","img");else el.type = "button";
      el.className = `fin-pin${pin.id === activeId ? " is-active" : ""}`;
      el.setAttribute("aria-label", `${pin.label}${pin.sublabel ? `, ${pin.sublabel}` : ""}`);
      el.setAttribute("data-testid", `map-pin-${pin.id}`);
      const dot=document.createElement("span"); dot.className="fin-pin-dot";
      const label=document.createElement("span"); label.className="fin-pin-label"; label.textContent=String(pin.label??"");
      el.append(dot,label);
      if(!geographic)el.addEventListener("click", (e) => {
        e.stopPropagation();
        onPinClick?.(pin);
      });
      return new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat(pin.center).addTo(map);
    });
  };
}

function layerColor(layer, selection) {
  const c = selection.compare;
  if (c?.enabled && layer.providerId === c.a) return mapTheme.compareA;
  if (c?.enabled && layer.providerId === c.b) return mapTheme.compareB;
  return TECH_META[layer.technology]?.color || mapTheme.marketFill;
}

export function layerVisible(layer, selection) {
  const c = selection.compare;
  if (c?.enabled) {
    if (layer.providerId === c.a) return c.view !== "b";
    if (layer.providerId === c.b) return c.view !== "a";
    return false;
  }
  if (selection.technologies?.length && !selection.technologies.includes(layer.technology)) return false;
  return !selection.providerId || selection.providerId === layer.providerId;
}

/** Renders generic CoverageLayer entries (GeoJSON URL/object, PMTiles, vector tiles). */
export function createCoverageSync(map, onFeatureClick) {
  let ids = [];
  return (layers, selection) => {
    ids.forEach((id) => {
      [`${id}-fill`, `${id}-line`].forEach((l) => map.getLayer(l) && map.removeLayer(l));
      if (map.getSource(id)) map.removeSource(id);
    });
    ids = [];
    layers.filter((l) => l.available && l.kind !== "h3").forEach((layer) => {
      const id = `fin-cov-${layer.id}`;
      const vector = layer.kind === "pmtiles" || layer.kind === "vector";
      map.addSource(id, vector
        ? { type: "vector", url: layer.kind === "pmtiles" && !layer.geometryUrl.startsWith("pmtiles://") ? `pmtiles://${layer.geometryUrl}` : layer.geometryUrl }
        : { type: "geojson", data: layer.geojson || layer.geometryUrl });
      const common = { source: id, ...(vector && layer.sourceLayer ? { "source-layer": layer.sourceLayer } : {}), ...(layer.minzoom ? { minzoom: layer.minzoom } : {}) };
      const color = layerColor(layer, selection);
      const vis = layerVisible(layer, selection) ? "visible" : "none";
      map.addLayer({ id: `${id}-fill`, type: "fill", ...common, layout: { visibility: vis }, paint: { "fill-color": color, "fill-opacity": 0.32 } });
      map.addLayer({ id: `${id}-line`, type: "line", ...common, layout: { visibility: vis }, paint: { "line-color": color, "line-width": 1 } });
      map.on("click", `${id}-fill`, (e) => {
        const f = e.features?.[0];
        onFeatureClick?.({ layerId: layer.id, featureId: f?.id != null ? String(f.id) : f?.properties?.id ?? null, providerId: layer.providerId, properties: f?.properties || {}, lngLat: [e.lngLat.lng, e.lngLat.lat] });
      });
      ids.push(id);
    });
  };
}

export async function loadMapLibre() {
  const { default: maplibregl } = await import("maplibre-gl");
  await import("maplibre-gl/dist/maplibre-gl.css");
  const pmtiles = await import("pmtiles");
  // The SIGNAL engine registers the protocol itself from globalThis.pmtiles.
  if (!globalThis.pmtiles) globalThis.pmtiles = pmtiles;
  return { maplibregl, pmtiles };
}

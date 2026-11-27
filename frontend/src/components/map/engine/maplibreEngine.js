import { mapTheme } from "@/config/mapTheme";
import { AREA_OUTLINE_STYLE } from "../region/outlineTokens.mjs";
import { createV19SatelliteStyle } from "../../../vendor/signal-engine/src/SignalV19SatelliteStyle.mjs";
import { signalConfig } from "./signalConfig";
import { applyLightTheme, createCoverageSync, createPinManager, loadMapLibre, reducedMotion } from "./shared";

/**
 * Minimal fallback engine (plain MapLibre). Used only when REACT_APP_MAP_ENGINE=basic.
 * The production engine is the existing SIGNAL G2 engine — see signalEngine.js.
 */
let protocolRegistered = false;

export const maplibreEngine = {
  name: "maplibre-basic",
  async mount({ container, styleUrl, camera, basemap = "satellite", interactive = true, onFeatureClick, onPinClick, onReady, onMapError }) {
    const { maplibregl, pmtiles } = await loadMapLibre();
    if (!protocolRegistered && !globalThis.__SIGNAL_PMTILES_PROTOCOL) {
      maplibregl.addProtocol("pmtiles", new pmtiles.Protocol().tile);
      protocolRegistered = true;
    }
    const map = new maplibregl.Map({ container, style: basemap === "satellite" ? createV19SatelliteStyle() : styleUrl, center: camera.center, zoom: camera.zoom, pitch: camera.pitch || 0, interactive, attributionControl: { compact: true } });
    map.on("error", () => onMapError?.());
    let loaded = false;
    const queue = [];
    const whenLoaded = (fn) => (loaded ? fn() : queue.push(fn));
    map.on("load", () => {
      applyLightTheme(map);
      loaded = true;
      queue.splice(0).forEach((fn) => fn());
      onReady?.();
    });
    const dur = () => (reducedMotion() ? 0 : 1600);
    const setPins = createPinManager(maplibregl, map, onPinClick);
    const syncCoverage = createCoverageSync(map, onFeatureClick);
    const cfg = signalConfig();
    const regionIds = ['fin-region-outline-fill','fin-region-outline-glow','fin-region-outline-edge'];
    const clearRegion = () => {
      for (const id of regionIds) if (map.getLayer(id)) map.removeLayer(id);
      for (const id of ['fin-basic-region-geometry','fin-basic-region-place','fin-basic-region-state','fin-basic-region-zcta'])
        if (map.getSource(id)) map.removeSource(id);
    };
    let selectedRegion = null;
    const drawRegion = () => whenLoaded(() => {
      clearRegion();
      if (!selectedRegion)return;
      const r=selectedRegion;
      let common=null;
      if (r.kind==='neighborhood' && r.feature?.type==='Feature' &&
          ['Polygon','MultiPolygon'].includes(r.feature?.geometry?.type) &&
          ['CDND_CITY_DEFINED','MUNICIPAL_GIS_OFFICIAL','CDND_ASSOCIATION_BOUNDARY','CDND_HOA_BOUNDARY'].includes(r.feature?.properties?.source_authority)) {
        const source='fin-basic-region-geometry';
        map.addSource(source,{type:'geojson',data:{type:'FeatureCollection',features:[r.feature]}});
        common={source};
      } else if (r.kind==='zcta-list' && Array.isArray(r.zips) && r.zips.length && r.zips.every(z=>/^\d{5}$/.test(z))) {
        const source='fin-basic-region-zcta';
        map.addSource(source,{type:'vector',url:`pmtiles://${cfg.tiles.zcta}`});
        common={source,'source-layer':'zcta',filter:['in',['get','geoid'],['literal',r.zips]]};
      } else if ((r.kind==='place' && /^\d{7}$/.test(r.geoid||'')) ||
                 (r.kind==='state' && /^\d{2}$/.test(r.geoid||''))) {
        const source=`fin-basic-region-${r.kind}`;
        const url=cfg.tiles[r.kind];
        if (!url)return;
        map.addSource(source,{type:'vector',url:url.startsWith('pmtiles://')?url:`pmtiles://${url}`});
        common={source,'source-layer':r.kind,filter:['==',['get','geoid'],r.geoid]};
      } else return;
      map.addLayer({id:regionIds[0],type:'fill',...common,paint:{'fill-color':AREA_OUTLINE_STYLE.darkFill,'fill-opacity':AREA_OUTLINE_STYLE.fillOpacity}});
      map.addLayer({id:regionIds[1],type:'line',...common,paint:{'line-color':AREA_OUTLINE_STYLE.mint,'line-width':AREA_OUTLINE_STYLE.glowWidth,'line-blur':AREA_OUTLINE_STYLE.glowBlur,'line-opacity':AREA_OUTLINE_STYLE.glowOpacity}});
      map.addLayer({id:regionIds[2],type:'line',...common,paint:{'line-color':AREA_OUTLINE_STYLE.mint,'line-width':AREA_OUTLINE_STYLE.edgeWidth,'line-opacity':1}});
    });
    return {
      flyTo: (c) => (c.bbox ? map.fitBounds(c.bbox, { padding: 60, duration: dur() }) : map.flyTo({ center: c.center, zoom: c.zoom, pitch: c.pitch ?? 0, duration: dur(), essential: true })),
      fitBounds: (bbox) => map.fitBounds(bbox, { padding: 60, duration: dur() }),
      zoomBy: (d) => map.easeTo({ zoom: map.getZoom() + d, duration: reducedMotion() ? 0 : 300 }),
      resetNorth: () => map.easeTo({ bearing: 0, pitch: 0, duration: reducedMotion() ? 0 : 400 }),
      resize: () => map.resize(),
      setPins,
      setRegion: (region) => { selectedRegion=region||null;drawRegion(); },
      setBoundary: (boundary) => whenLoaded(() => {
        ["fin-boundary-fill", "fin-boundary-line"].forEach((id) => map.getLayer(id) && map.removeLayer(id));
        if (map.getSource("fin-boundary")) map.removeSource("fin-boundary");
        if (!boundary?.geojson) return;
        map.addSource("fin-boundary", { type: "geojson", data: boundary.geojson });
        map.addLayer({ id: "fin-boundary-fill", type: "fill", source: "fin-boundary", paint: { "fill-color": mapTheme.marketFill, "fill-opacity": 0.06 } });
        map.addLayer({ id: "fin-boundary-line", type: "line", source: "fin-boundary", paint: { "line-color": mapTheme.marketLine, "line-width": 2.2 } });
      }),
      setCoverageLayers: (layers, selection) => whenLoaded(() => syncCoverage(layers, selection)),
      destroy: () => map.remove(),
    };
  },
};

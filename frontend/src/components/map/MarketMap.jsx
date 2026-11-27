import { useEffect, useMemo, useRef, useState } from "react";
import { MapCanvas } from "./MapCanvas";
import { MapControls, MapLegend, SelectedProviderCard, ComparePanel } from "./MapOverlays";
import { Plus, Minus } from "lucide-react";
import { MapAttribution } from "./SignalLensPanel";
import { useSelection } from "@/hooks/useSelection";
import { shopEvent } from "@/analytics/shopEvents.mjs";
import { getMapGeometry, getProviderCoverageLayer, marketCamera, onCoverageRegistryChange } from "@/data";

function useCoverageLayers(zip, options) {
  const providerIds = options.map((o) => o.providerId);
  const [layers, setLayers] = useState([]);
  const [tick, setTick] = useState(0);
  useEffect(() => onCoverageRegistryChange(() => setTick((t) => t + 1)), []);
  const key = providerIds.join(",");
  useEffect(() => {
    let alive = true;
    Promise.all(options.map((o) => getProviderCoverageLayer(o.providerId, zip, o.name))).then((l) => alive && setLayers(l)).catch(() => alive && setLayers([]));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zip, key, tick]);
  return layers;
}

/** Map-centred market view: shares one selection state with the provider panel. */
export function MarketMap({ market, options, mapRef: externalRef, onCheck, intent = "", className = "" }) {
  const internal = useRef(null);
  const mapRef = externalRef || internal;
  const { selection, selectFeature } = useSelection();
  const [boundary, setBoundary] = useState(null);
  const basemap = "satellite";
  const lens = "auto";
  const [engine, setEngine] = useState(null);
  const [mapSelectionMade, setMapSelectionMade] = useState(false);
  useEffect(() => setMapSelectionMade(false), [market.zip]);
  const layers = useCoverageLayers(market.zip, options);
  const camera = marketCamera(market);

  useEffect(() => {
    let alive = true;
    getMapGeometry(market.zip).then((b) => alive && setBoundary(b));
    return () => { alive = false; };
  }, [market.zip]);

  const pins = useMemo(() => (camera ? [{ id: market.zip, center: camera.center, label: market.zip, sublabel: market.areaLabel }] : []), [camera?.center?.join(","), market.zip]); // eslint-disable-line react-hooks/exhaustive-deps
  const active = options.find((o) => o.providerId === selection.providerId) || null;
  const activeLayer = layers.find((l) => l.providerId === selection.providerId);

  return (
    <div className={`fin-map-surface relative h-full w-full ${className}`} data-testid="market-map">
      <MapCanvas ref={mapRef} camera={camera} focus={{ zip: market.zip, state: market.state, camera }} basemap={basemap} lens={lens} onEngine={setEngine} pins={pins} activePinId={market.zip} boundary={boundary} layers={layers} selection={selection} onFeatureClick={(f) => {
        if (!f?.providerId || !options.some(o => o.providerId === f.providerId)) return;
        selectFeature(f.featureId, f.providerId);
        setMapSelectionMade(true);
        const chosen = options.find(o => o.providerId === f.providerId);
        shopEvent("map_provider_selected", { zip: market.zip, state: market.state, providerId: f.providerId, programId: chosen?.partnerProgram?.id || "", page: "zip-map", intent });
      }} />
      {/* Keep the satellite and genuine SIGNAL layers visible; no filter dashboard on the map. */}
      <div className="pointer-events-none absolute inset-x-2 top-2 flex items-start justify-between gap-2 sm:inset-x-3 sm:top-3">
        <div className="pointer-events-auto max-w-[65%] rounded-lg px-2.5 py-1.5 fin-map-glass sm:max-w-[72%]" data-testid="map-market-chip">
          <p className="font-display text-xs font-extrabold text-white sm:text-sm">{market.zip} · {market.areaLabel}{market.state ? `, ${market.state}` : ""}</p>
          <p className="mt-0.5 text-[10px] font-medium text-[#bfe7e0]">Reported ZIP coverage</p>
        </div>
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="hidden sm:block"><MapControls mapRef={mapRef} onRecenter={() => mapRef.current?.focusMarket?.({zip: market.zip, state: market.state, camera})} /></div>
          <div className="fin-map-glass flex flex-col rounded-lg p-0.5 sm:hidden" role="group" aria-label="Zoom map" data-testid="zip-mobile-map-controls">
            <button type="button" onClick={() => mapRef.current?.zoomBy(1)} className="grid h-9 w-9 place-items-center text-white" aria-label="Zoom in"><Plus className="h-5 w-5"/></button>
            <button type="button" onClick={() => mapRef.current?.zoomBy(-1)} className="grid h-9 w-9 place-items-center border-t border-white/25 text-white" aria-label="Zoom out"><Minus className="h-5 w-5"/></button>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-8 left-2 right-2 flex items-end justify-between gap-2 sm:bottom-6 sm:left-3 sm:right-3">
        <div className="pointer-events-auto"><MapLegend layers={layers} options={options} openOnDesktop /></div>
        {selection.compare.enabled && <div className="pointer-events-auto hidden xl:block"><ComparePanel options={options}/></div>}
      </div>
      {mapSelectionMade && active && !selection.compare.enabled && <div className="pointer-events-none absolute bottom-7 left-2 right-2 z-20 flex justify-end">
        <div className="pointer-events-auto w-full max-w-[300px]"><SelectedProviderCard option={active} layer={activeLayer} onCheck={onCheck} zip={market.zip} state={market.state} intent={intent} compact /></div>
      </div>}
      <MapAttribution basemap={basemap} />
      {!camera && !engine?.officialAssets && (
        <div className="absolute inset-x-6 top-1/2 mx-auto max-w-sm -translate-y-1/2 fin-map-glass rounded-lg p-4 text-center" data-testid="map-no-location">
          <p className="font-semibold text-white">Map location not supplied for this market.</p>
          <p className="mt-1 text-sm text-[#bfd7da]">Provider and research summaries remain available below.</p>
        </div>
      )}
    </div>
  );
}

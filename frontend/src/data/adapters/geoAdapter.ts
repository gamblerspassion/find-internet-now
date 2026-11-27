import { siteConfig, joinUrl } from "../../config/site";
import type { BoundaryGeometry, CoverageLayer, MapCamera } from "../../types/map";
import type { BorderPeer, MarketViewModel } from "../../types/market";
import { getJsonOrNull } from "../client/http";
import { getMarketByZip, marketData } from "./marketAdapter";
import { getSignalCoverageLayer, signalAssetsConfigured } from "./signalGeoAdapter";

/**
 * Geographic layer — kept fully separate from statistical market records so geometry
 * (ZCTA polygons, PMTiles, H3 coverage) can be replaced without touching the UI.
 */
const geoBase = () => siteConfig.geoDataBaseUrl;

export interface LayerManifestEntry {
  id: string;
  provider_id: string;
  technology: string;
  kind: CoverageLayer["kind"];
  url: string;
  source_layer?: string;
  source_period?: string;
  geo_ids?: string[];
  minzoom?: number;
}

let manifest: Promise<LayerManifestEntry[]> | null = null;
const runtimeLayers: CoverageLayer[] = [];
const listeners = new Set<() => void>();

export function getLayerManifest(): Promise<LayerManifestEntry[]> {
  if (!manifest) {
    manifest = getJsonOrNull<any>(joinUrl(geoBase(), "layers.json")).then((j) => (j?.layers as LayerManifestEntry[]) || []);
    manifest.catch(() => (manifest = null));
  }
  return manifest;
}

/** Runtime hook for the existing engine / QA to inject real layers (GeoJSON, PMTiles, H3). */
export function registerCoverageLayer(layer: CoverageLayer) {
  const i = runtimeLayers.findIndex((l) => l.id === layer.id);
  if (i >= 0) runtimeLayers[i] = layer; else runtimeLayers.push(layer);
  listeners.forEach((fn) => fn());
}
export const onCoverageRegistryChange = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export async function getMapGeometry(geoId: string): Promise<BoundaryGeometry> {
  const pattern = (process.env.REACT_APP_GEO_BOUNDARY_PATTERN as string) || "";
  const gj = pattern ? await getJsonOrNull<any>(joinUrl(geoBase(), pattern.replace("{geoId}", geoId))).catch(() => null) : null;
  return {
    geoId,
    kind: "zcta",
    geojson: gj && gj.type === "FeatureCollection" ? gj : null,
    bbox: gj?.bbox ?? null,
    center: null,
    available: Boolean(gj),
  };
}

export async function getProviderCoverageLayer(providerId: string, geoId: string, providerName = ""): Promise<CoverageLayer> {
  const runtime = runtimeLayers.find((l) => l.providerId === providerId);
  if (runtime) return runtime;
  if (signalAssetsConfigured()) {
    const sig = await getSignalCoverageLayer(providerId, providerName, geoId).catch(() => null);
    if (sig) return sig;
  }
  const entry = (await getLayerManifest()).find(
    (l) => l.provider_id === providerId && (!l.geo_ids || l.geo_ids.includes(geoId) || l.geo_ids.includes(geoId.slice(0, 3))),
  );
  if (!entry) {
    return {
      id: `${providerId}-${geoId}`,
      providerId,
      technology: "other",
      kind: "geojson",
      available: false,
      unavailableReason: "No detailed coverage geometry has been published for this provider here yet.",
    };
  }
  return {
    id: entry.id,
    providerId,
    technology: entry.technology,
    kind: entry.kind,
    geometryUrl: entry.url.startsWith("http") || entry.url.startsWith("pmtiles") ? entry.url : joinUrl(geoBase(), entry.url),
    sourceLayer: entry.source_layer,
    sourcePeriod: entry.source_period,
    minzoom: entry.minzoom,
    available: true,
  };
}

export function marketCamera(m: MarketViewModel | null): MapCamera | null {
  if (!m?.camera.center) return null;
  return { center: m.camera.center, zoom: m.camera.zoom ?? 11.5, bbox: m.camera.bbox, pitch: 32 };
}

/** Neighbor relationships come from the market record's official border peers. */
export async function getNeighboringMarkets(zip: string): Promise<BorderPeer[]> {
  return marketData(await getMarketByZip(zip))?.borderPeers ?? [];
}

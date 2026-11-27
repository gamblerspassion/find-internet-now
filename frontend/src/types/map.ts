import type { FeatureCollection } from "geojson";
import type { Technology } from "./provider";

export type LayerSourceKind = "geojson" | "pmtiles" | "vector" | "h3";

export interface CoverageLayer {
  id: string;
  providerId: string;
  technology: Technology | string;
  kind: LayerSourceKind;
  geometryUrl?: string;
  geojson?: FeatureCollection;
  sourceLayer?: string;
  sourcePeriod?: string;
  minzoom?: number;
  available: boolean;
  unavailableReason?: string;
  /** Present on kind "h3": SIGNAL market record + verified cell payload for the existing engine. */
  signal?: { market: any; networkId: string; cells: any; alternatives?: {networkId:string;technology:string;reportedReach:number|null;cells:any}[] };
}

export interface BoundaryGeometry {
  geoId: string;
  kind: "zcta" | "state" | "city" | "custom";
  geojson: FeatureCollection | null;
  bbox: [number, number, number, number] | null;
  center: [number, number] | null;
  available: boolean;
}

export interface MapCamera {
  center: [number, number];
  zoom: number;
  bbox?: [number, number, number, number] | null;
  pitch?: number;
  bearing?: number;
}

export type CompareView = "a" | "both" | "b";

export interface MapSelection {
  zip?: string;
  providerId?: string | null;
  technology?: Technology | null;
  technologies: Technology[];
  selectedFeatureId?: string | null;
  compare: { enabled: boolean; a: string | null; b: string | null; view: CompareView };
  speedMetric: "down" | "up";
}

export interface MapPin {
  id: string;
  center: [number, number];
  label: string;
  sublabel?: string;
  href?: string;
}

export interface MapFeatureEvent {
  layerId: string;
  featureId: string | null;
  providerId: string | null;
  properties: Record<string, any>;
  lngLat: [number, number];
}

export interface MapEngineOptions {
  container: HTMLElement;
  styleUrl: string;
  camera: MapCamera;
  interactive?: boolean;
  onFeatureClick?: (e: MapFeatureEvent) => void;
  onPinClick?: (pin: MapPin) => void;
  onReady?: () => void;
}

/** Contract the existing FIN MapLibre 5.6.2 engine must satisfy to plug into the UI. */
export interface MapController {
  flyTo(camera: MapCamera): void;
  fitBounds(bbox: [number, number, number, number]): void;
  zoomBy(delta: number): void;
  resetNorth(): void;
  setPins(pins: MapPin[], activeId?: string | null): void;
  setBoundary(boundary: BoundaryGeometry | null): void;
  setCoverageLayers(layers: CoverageLayer[], selection: MapSelection): void;
  resize(): void;
  destroy(): void;
}

export interface MapEngine {
  name: string;
  mount(options: MapEngineOptions): Promise<MapController>;
}

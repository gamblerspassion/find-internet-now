import type { Technology } from "./provider";
import type { SpeedSummaryRow } from "./speed";
import type { ResearchFinding, MarketResearch } from "./research";

/** Raw record exactly as it appears inside a ZIP3 market shard. Fields are loose on purpose. */
export interface SourceMarketRecord {
  zip: string;
  area_label?: string;
  state?: string;
  geo_basis?: string;
  network_data_status?: string;
  source_periods?: any[];
  hero?: Record<string, any>;
  networks?: any[];
  speed_summary?: any[];
  findings?: any[];
  official_border_peers?: any[];
  research?: Record<string, any>;
  seo?: Record<string, any>;
  qa?: Record<string, any>;
  [extra: string]: any;
}

export interface MarketShard {
  schema: "market-shard" | string;
  release_id: string;
  prefix: string;
  markets: Record<string, SourceMarketRecord>;
  [extra: string]: any;
}

export type NetworkDataStatus = "DIRECT" | "LIMITED" | "NONE" | string;

/** FCC-style reported network presence. NOT a sellable offer. */
export interface ReportedNetwork {
  providerId: string;
  providerName: string;
  technology: Technology;
  technologyLabel: string;
  maxDownMbps: number | null;
  maxUpMbps: number | null;
  reportedCoveragePct: number | null;
  locationCount: number | null;
  isWired: boolean;
  sourcePeriod: string | null;
  raw: any;
}

export interface BorderPeer {
  zip: string;
  areaLabel: string;
  state: string;
  networkCount: number | null;
  wiredNetworkCount: number | null;
  fiberCoveragePct: number | null;
  maxDownMbps: number | null;
  raw: any;
}

export interface MarketSeo {
  title: string;
  description: string;
  canonicalPath: string;
  h1: string;
}

export interface MarketCameraHint {
  center: [number, number] | null;
  bbox: [number, number, number, number] | null;
  zoom: number | null;
}

/** Normalized view model consumed by UI. `source` keeps the untouched record. */
export interface MarketViewModel {
  zip: string;
  prefix: string;
  areaLabel: string;
  state: string;
  city: string | null;
  geoBasis: string | null;
  releaseId: string;
  dataStatus: NetworkDataStatus;
  sourcePeriods: string[];
  headline: string | null;
  subhead: string | null;
  camera: MarketCameraHint;
  networks: ReportedNetwork[];
  speedSummary: SpeedSummaryRow[];
  findings: ResearchFinding[];
  borderPeers: BorderPeer[];
  research: MarketResearch;
  seo: MarketSeo;
  qa: { status: string | null; warnings: string[] };
  isFixture: boolean;
  completeness: "complete" | "partial" | "minimal";
  source: SourceMarketRecord;
}

export type LoadState<T> =
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "partial"; data: T; missing: string[] }
  | { status: "not_found"; message: string }
  | { status: "error"; message: string };

export interface LocationSuggestion {
  kind: "zip" | "city" | "state" | "address";
  id: string;
  label: string;
  sublabel: string;
  href: string;
  zip?: string;
  state?: string;
  center?: [number, number] | null;
  /** Original Internet4All FCC/H3 indexed research, never address qualification. */
  structuredAddress?: {street:string;city:string;state:string;zip:string};
  autocompleteSource?: "mapbox";
  addressEvidence?: {precision:string; providers:{name:string;technology:string;max_mbps:number|null}[]}|null;
  searchPrecision?: string;
  streetMapCenter?: [number, number] | null;
  streetMapSource?: string;
}

export interface SearchResult {
  query: string;
  status: "empty" | "matches" | "no_match" | "address_needs_geocoder";
  suggestions: LocationSuggestion[];
  message?: string;
}

export interface AreaOverview {
  kind: "state" | "city";
  state: string;
  stateName: string;
  city?: string;
  citySlug?: string;
  zips: { zip: string; areaLabel: string; city: string }[];
  cities: { city: string; slug: string; zipCount: number }[];
  markets: MarketViewModel[];
  networkRollup: {
    providerId: string;
    providerName: string;
    technologies: Technology[];
    marketCount: number;
    maxDownMbps: number | null;
  }[];
  center: [number, number] | null;
}

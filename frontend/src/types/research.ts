export type FindingType =
  | "network_competition"
  | "speed_comparison"
  | "geographic_difference"
  | "alternatives"
  | "concentration"
  | "head_to_head"
  | "highlight"
  | "generic";

export type ChartType = "bar_h" | "speed_ladder" | "delta" | "share" | "versus" | "stat" | "list" | "none";

export interface Measurement {
  key: string;
  label: string;
  value: number | string | null;
  unit: string | null;
  compareValue?: number | null;
  providerId?: string | null;
  zip?: string | null;
  emphasis?: boolean;
}

export interface ResearchFinding {
  id: string;
  type: FindingType;
  question: string | null;
  headline: string;
  explanation: string | null;
  measurements: Measurement[];
  chartType: ChartType;
  sourcePeriod: string | null;
  evidenceRefs: string[];
  geoContext: { zip?: string; state?: string; label?: string; peers?: string[] } | null;
  raw: any;
}

export interface Citation {
  id: string;
  label: string;
  url: string | null;
  period: string | null;
}

export interface MarketResearch {
  summary: string | null;
  methodology: string | null;
  citations: Citation[];
  faqs: { q: string; a: string }[];
  buyingGuidance: { title: string; body: string }[];
}

export interface ResearchArticle {
  slug: string;
  title: string;
  dek: string;
  published: string | null;
  category: string;
  body: { heading: string; text: string }[];
  findings: ResearchFinding[];
  datasets: { label: string; url: string; format: string }[];
  citations: Citation[];
  isFixture: boolean;
}

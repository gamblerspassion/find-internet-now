import type { ChartType, FindingType, Measurement, MarketResearch, ResearchFinding, Citation } from "../../types/research";
import { arr, num, str } from "../schemas/guards";

/** V1.2 source findings use category/headline_candidate/consumer_explanation and a
 * named measurements object. The older UI fixtures use type/headline/measurements[].
 * Accept both without modifying the national evidence archive. */
const DEFAULT_CHART: Record<FindingType, ChartType> = {
  network_competition: "bar_h", speed_comparison: "speed_ladder", geographic_difference: "delta",
  alternatives: "list", concentration: "bar_h", head_to_head: "versus",
  highlight: "stat", generic: "none",
};
const TYPES: FindingType[] = Object.keys(DEFAULT_CHART) as FindingType[];
const CHARTS: ChartType[] = ["bar_h", "speed_ladder", "delta", "share", "versus", "stat", "list", "none"];
const m = (key: string, label: string, value: unknown, unit: string | null = null, emphasis = false, zip: string | null = null): Measurement =>
  ({ key, label, value: num(value) ?? str(value), unit, compareValue: null, providerId: null, zip, emphasis });

function normalizeMeasurement(x: any, i: number): Measurement {
  return {
    key: str(x?.key) || `m${i}`, label: str(x?.label) || str(x?.key) || `Measure ${i + 1}`,
    value: num(x?.value) ?? str(x?.value), unit: str(x?.unit), compareValue: num(x?.compare_value),
    providerId: str(x?.provider_id), zip: str(x?.zip), emphasis: Boolean(x?.emphasis),
  };
}

function classify(category: string): FindingType {
  if (category.startsWith("CURRENT_NEIGHBOR") || category.startsWith("ADJACENT_") || category === "WITHIN_MARKET_TECH_PATCHWORK") return "geographic_difference";
  if (category.startsWith("V11_") || category === "HIGH_SPEED_QUALIFICATION_GAP" || ["DIFFERENT_REPORTED_SPEED_TIERS","FIBER_CABLE_REPORTED_SPEED_GAP","MULTIGIG_NETWORK_SOURCE_CONTEXT"].includes(category)) return "speed_comparison";
  if (["STATE_RELATIVE_FIBER_FOOTPRINT","ARCHIVED_OBSERVED_CELL_TECH_MIX"].includes(category)) return "geographic_difference";
  if (["WIRELESS_ALTERNATIVE","FEWER_WIRED_CHOICES","DSL_AND_FASTER_REPORTED_ALTERNATIVE"].includes(category)) return "alternatives";
  if (category === "WIRED_CONCENTRATION") return "concentration";
  if (category) return "network_competition";
  return "generic";
}

/** Measurement labels and units are authored by category; never turn % of H3 cells into % of homes. */
function fromV12(f: any): { rows: Measurement[]; chart: ChartType; geoContext: any } {
  const x = f.measurements || {};
  const kind = str(f.category) || "";
  if (kind.startsWith("CURRENT_NEIGHBOR") && kind.endsWith("_GAP") && x.zip_pct != null) {
    return { rows: [m("self", "This ZIP", x.zip_pct, "%", true), m("peer", `${x.neighbor_zip || "Nearby ZIP"} ${x.neighbor_city || ""}`.trim(), x.neighbor_pct, "%", false, str(x.neighbor_zip))], chart: "delta", geoContext: { zip: str(x.neighbor_zip), label: `${x.neighbor_city || "Neighboring ZIP"}` } };
  }
  if (kind === "CURRENT_NEIGHBOR_CHOICE_GAP") {
    return { rows: [m("self", "This ZIP · meaningful wired networks", x.zip_count, "networks", true), m("peer", `${x.neighbor_zip || "Nearby ZIP"} · meaningful wired networks`, x.neighbor_count, "networks", false, str(x.neighbor_zip))], chart: "delta", geoContext: { zip: str(x.neighbor_zip) } };
  }
  if (kind === "ADJACENT_FIBER_CONTRAST") {
    return { rows: [m("self", "This ZIP · leading fiber footprint", x.zip_fiber_pct, "%", true), m("peer", "Bordering ZIP average", x.neighbor_avg_pct, "%")], chart: "delta", geoContext: null };
  }
  if (kind === "V11_DOWNLOAD_COMPARISON" || kind === "V11_UPLOAD_COMPARISON") {
    const upload = kind.includes("UPLOAD");
    return { rows: [m("network-a", str(x.network_a) || "Network A", upload ? x.upload_a : x.mbps_a, "Mbps", true), m("network-b", str(x.network_b) || "Network B", upload ? x.upload_b : x.mbps_b, "Mbps")], chart: "speed_ladder", geoContext: null };
  }
  if (kind === "SMALL_WIRED_CHALLENGER") {
    return { rows: [m("leader",`${x.network_a} · reported footprint`, x.pct_a, "%", true),m("challenger",`${x.network_b} · reported footprint`,x.pct_b,"%")], chart:"bar_h",geoContext:null};
  }
  if (kind === "STATE_RELATIVE_FIBER_FOOTPRINT") {
    return { rows: [m("zip","This ZIP · largest single fiber footprint",x.zip_max_single_fiber_pct,"%",true),m("state","State ZIP-median · largest single fiber footprint",x.state_median_max_single_fiber_pct,"%")],chart:"bar_h",geoContext:null};
  }
  if (kind === "ARCHIVED_OBSERVED_CELL_TECH_MIX") {
    return { rows: [m("fiber","Archived observed cells with fiber",x.fiber_cell_pct,"%",true),m("cable","Archived observed cells with cable but no fiber",x.cable_without_fiber_cell_pct,"%")],chart:"bar_h",geoContext:null};
  }
  if (kind === "FIBER_CABLE_REPORTED_SPEED_GAP") {
    return { rows: [m("fiber",`${x.fiber_reporter} · fiber max`,x.fiber_mbps,"Mbps",true),m("cable",`${x.cable_reporter} · cable max`,x.cable_mbps,"Mbps")],chart:"speed_ladder",geoContext:null};
  }
  if (kind === "MULTIGIG_NETWORK_SOURCE_CONTEXT") {
    return { rows: [m("max",`${x.network} · advertised max`,x.max_mbps,"Mbps",true),m("tier","Locations reported at 2,000 Mbps threshold",x.reporting_locations_2000,"source locations")],chart:"stat",geoContext:null};
  }
  if (kind === "DIFFERENT_REPORTED_SPEED_TIERS") {
    return { rows: [m("gigabit","Reported at 1,000 Mbps threshold",x.mbps_1000_locations,"source locations",true),m("multi","Reported at 2,000 Mbps threshold",x.mbps_2000_locations,"source locations")],chart:"bar_h",geoContext:null};
  }
  if (kind === "DSL_AND_FASTER_REPORTED_ALTERNATIVE") {
    return { rows: [m("dsl",`${x.slow_network} · DSL max`,x.dsl_mbps,"Mbps",true),m("alternate",`${x.alternative_network} · alternative max`,x.alternative_mbps,"Mbps")],chart:"speed_ladder",geoContext:null};
  }
  if (kind === "DUAL_WIRED") {
    return { rows: [m("network-a", `${x.network_a || "Network A"} · ${x.technology_a || "wired"}`, x.pct_a, "%", true), m("network-b", `${x.network_b || "Network B"} · ${x.technology_b || "wired"}`, x.pct_b, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "FIBER_CABLE_ASYMMETRY") {
    return { rows: [m("fiber", `${x.fiber_top_brand || "Leading fiber network"} · Fiber`, x.fiber_pct, "%", true), m("cable", `${x.cable_top_brand || "Leading cable network"} · Cable`, x.cable_pct, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "WIRED_CONCENTRATION") {
    // Provider footprints overlap, so DO NOT render these numbers as a 100% stacked share chart.
    return { rows: [m("leader", `${x.brand || "Leading network"} · reported footprint`, x.top_pct, "%", true), m("runner", "Next-largest independent wired network", x.runner_up_pct, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "HIGH_SPEED_QUALIFICATION_GAP") {
    return { rows: [m("overall", `${x.brand || "Network"} · reported footprint`, x.reported_pct, "%", true), m("qualified", "Reported 100/20 Mbps capability", x.qualified_100_20_pct, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "WIRELESS_ALTERNATIVE") {
    return { rows: [m("wireless", `${x.fwa_brand || "Fixed wireless"} · reported footprint`, x.fwa_pct, "%", true), m("wired", `${x.strongest_wired_brand || "Wired network"} · reported footprint`, x.strongest_wired_pct, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "FEWER_WIRED_CHOICES") {
    return { rows: [m("wired", "Meaningful wired reporting brands", x.meaningful_wired_networks, "networks", true), m("wireless", "Leading fixed-wireless footprint", x.fwa_top_pct, "%")], chart: "bar_h", geoContext: null };
  }
  if (kind === "MULTI_FIBER_BRANDS") {
    return { rows: arr<any[]>(x.fiber_brands).map((v, i) => m(`fiber-${i}`, String(v[0]), v[1], "%", i === 0)), chart: "bar_h", geoContext: null };
  }
  if (kind === "MULTI_TECH_NETWORK") {
    return { rows: arr<any[]>(x.technologies).map((v, i) => m(`tech-${i}`, `${x.brand || "Network"} · ${v[0]}`, v[1], "%", i === 0)), chart: "bar_h", geoContext: null };
  }
  if (kind === "WITHIN_MARKET_TECH_PATCHWORK") {
    return { rows: [m("exclusive", "Observed H3 cells with only fiber or only cable", x.cells_exclusive, "cells", true), m("total", "Observed H3 cells", x.cells_observed, "cells")], chart: "bar_h", geoContext: null };
  }
  return { rows: Object.entries(x).filter(([,v]) => typeof v === "number").slice(0,4).map(([k,v]) => m(k, k.replace(/_/g," "), v)), chart: "bar_h", geoContext: null };
}

export function normalizeFinding(f: any, i = 0): ResearchFinding | null {
  const headline = str(f?.headline) || str(f?.headline_candidate);
  if (!headline) return null;
  const category = str(f?.category) || "";
  const type: FindingType = TYPES.includes(f?.type) ? f.type : classify(category);
  const isV12 = !Array.isArray(f?.measurements);
  const derived = isV12 ? fromV12(f) : null;
  const wanted = str(f?.chart_type) as ChartType;
  return {
    id: str(f?.finding_id) || str(f?.id) || `finding-${i}`,
    type, question: str(f?.question), headline,
    explanation: str(f?.explanation) || str(f?.consumer_explanation),
    measurements: derived?.rows ?? arr(f?.measurements).map(normalizeMeasurement),
    chartType: CHARTS.includes(wanted) ? wanted : derived?.chart ?? DEFAULT_CHART[type],
    sourcePeriod: str(f?.source_period), evidenceRefs: arr<string>(f?.evidence_refs).map(String),
    geoContext: f?.geo_context ?? derived?.geoContext ?? null, raw: f,
  };
}

export const normalizeFindings = (list: unknown): ResearchFinding[] =>
  arr(list).map(normalizeFinding).filter((f): f is ResearchFinding => f !== null);

export function normalizeCitations(list: unknown): Citation[] {
  return arr(list).map((c: any, i) => ({
    id: str(c?.id) || `src-${i + 1}`,
    label: str(c?.label) || "Source",
    url: str(c?.url),
    period: str(c?.period),
  }));
}

export function normalizeResearch(r: any): MarketResearch {
  return {
    summary: str(r?.summary), methodology: str(r?.methodology),
    citations: normalizeCitations(r?.sources ?? r?.citations),
    faqs: arr(r?.faqs).map((f: any) => ({ q: str(f?.q ?? f?.question) || "", a: str(f?.a ?? f?.answer) || "" })).filter((f) => f.q && f.a),
    buyingGuidance: arr(r?.buying_guidance).map((g: any) => ({ title: str(g?.title) || "", body: str(g?.body) || "" })).filter((g) => g.title),
  };
}

export async function getMarketResearch(zip: string) {
  const { getMarketByZip } = await import("./marketAdapter");
  const res = await getMarketByZip(zip);
  if (res.status !== "success" && res.status !== "partial") return res;
  return { ...res, data: { findings: res.data.findings, research: res.data.research } };
}

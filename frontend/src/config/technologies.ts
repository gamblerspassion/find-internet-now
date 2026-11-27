import type { Technology } from "../types/provider";

export const TECH_META: Record<Technology, { label: string; short: string; color: string; wired: boolean }> = {
  fiber: { label: "Fiber", short: "FIB", color: "#0CAD81", wired: true },
  cable: { label: "Cable", short: "CAB", color: "#0891B2", wired: true },
  fixed_wireless: { label: "Fixed wireless", short: "FWA", color: "#7C3AED", wired: false },
  dsl: { label: "DSL", short: "DSL", color: "#EA580C", wired: true },
  satellite: { label: "Satellite", short: "SAT", color: "#475569", wired: false },
  other: { label: "Other", short: "OTH", color: "#64748B", wired: false },
};

const FCC_CODES: Record<string, Technology> = {
  "10": "dsl", "40": "cable", "50": "fiber", "60": "satellite", "61": "satellite",
  "70": "fixed_wireless", "71": "fixed_wireless", "72": "fixed_wireless", "0": "other",
};

export function normalizeTechnology(input: unknown): Technology {
  const v = String(input ?? "").toLowerCase().trim();
  if (FCC_CODES[v]) return FCC_CODES[v];
  if (v.includes("fib")) return "fiber";
  if (v.includes("cable") || v.includes("docsis")) return "cable";
  if (v.includes("wireless") || v.includes("fwa") || v.includes("5g") || v.includes("lte")) return "fixed_wireless";
  if (v.includes("dsl") || v.includes("copper")) return "dsl";
  if (v.includes("sat") || v.includes("gso")) return "satellite";
  return "other";
}

export const techLabel = (t: Technology) => TECH_META[t]?.label ?? "Other";

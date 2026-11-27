import type { Technology } from "./provider";

export interface SpeedSummaryRow {
  technology: Technology;
  technologyLabel: string;
  maxDownMbps: number | null;
  maxUpMbps: number | null;
  providerCount: number | null;
  coveragePct: number | null;
  raw: any;
}

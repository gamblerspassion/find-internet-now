export type Technology = "fiber" | "cable" | "fixed_wireless" | "dsl" | "satellite" | "other";

export const TECHNOLOGIES: Technology[] = ["fiber", "cable", "fixed_wireless", "dsl", "satellite"];

export interface ProviderProfile {
  id: string;
  name: string;
  shortName: string;
  brandColor: string;
  logoUrl: string | null;
  website: string | null;
  technologies: Technology[];
  summary: string | null;
  marketZips: string[];
  /** Full ZIP market count from national release; marketZips is a 30-ZIP sample. */
  marketZipCount?: number;
  isFixture: boolean;
}

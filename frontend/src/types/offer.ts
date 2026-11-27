import type { Technology } from "./provider";

/** Currently sellable retail plan from the commercial feed. Separate from reported network data. */
export interface RetailPlan {
  planId: string;
  name: string | null;
  technology: Technology | null;
  downloadMbps: number | null;
  uploadMbps: number | null;
  priceMonthly: number | null;
  promoTerms: string | null;
  verifiedAt: string | null;
  isDemo: boolean;
  isHistoricalExample?: boolean;
  terms?: string | null;
  programId?: string;
}

export interface CommercialOffer {
  /** Consumer-facing name when the research catalog supplies one. */
  providerName?: string | null;
  providerId: string;
  sellable: boolean;
  featured: boolean;
  plans: RetailPlan[];
  ctaLabel: string;
  disclaimer: string | null;
  /** Approved order route (SIGNAL order bridge); "#" or null when none. */
  orderHref: string | null;
}

export interface MarketOffers {
  zip: string;
  status: "active" | "none" | "unavailable";
  offers: CommercialOffer[];
  featuredProviderId: string | null;
  isFixture: boolean;
}

export interface AddressInput {
  line1: string;
  unit?: string;
  zip: string;
  providerId?: string | null;
}

export type AvailabilityResult =
  | { status: "pending"; reason: "not_connected" | "queued"; message: string }
  | { status: "qualified"; providerId: string; plans: RetailPlan[]; reference: string | null }
  | { status: "not_qualified"; providerId: string | null; message: string }
  | { status: "error"; message: string };

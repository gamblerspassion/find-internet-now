import { getJsonOrNull } from "../client/http";
import type { CoverageLayer } from "../../types/map";
import { verifiedSignalMatches } from "../../vendor/signal-engine/src/SignalNetworkMatch.mjs";

/**
 * Only map FCC source identity tuples that are explicitly present in BOTH the
 * new-site market packet and the original SIGNAL H3 asset. No substring
 * matching: it can map an entirely different network into a provider layer.
 */
const base = () => ((process.env.REACT_APP_SIGNAL_ASSETS_BASE as string) || "/signal/assets").replace(/\/?$/, "/");
const networkBase = () => ((process.env.REACT_APP_MARKET_DATA_BASE_URL as string) || "/data").replace(/\/?$/, "/");
const canonical = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const techCategory = (v: unknown): string => {
  const raw = canonical(v);
  if (["50", "fiber"].includes(raw)) return "fiber";
  if (["40", "cable"].includes(raw)) return "cable";
  if (["10", "dsl"].includes(raw)) return "dsl";
  if (["70", "71", "72", "fixed_wireless"].includes(raw)) return "fixed_wireless";
  if (["60", "61", "satellite"].includes(raw)) return "satellite";
  return raw;
};
const encodeKey = (row: any[]) => [String(row[0]).replaceAll("%", "%25").replaceAll("|", "%7C"), row[1], row[2]].join("|");

export const signalAssetsConfigured = () => true; // The complete SIGNAL public map-assets bundle ships separately from the React code.

/**
 * Returns a network ID only when a precise providerId -> reporter/FRN/tech
 * association resolves to one unique source row, and the SIGNAL source agrees.
 * Multiple technologies under one operator are ambiguous at provider-card
 * granularity and must not show a guessed overlay.
 */
export function resolveSignalNetworkId(providerId: string, providerName: string, sourceNetworks: any[], signalNetworks: any[][]): string | null {
  const byId = sourceNetworks.filter((n: any) =>
    String(n?.operator_key ?? "") === providerId || String(n?.frn ?? "") === providerId);
  // For reporter-ID-only profile cards: allow exact reporter name ONLY when
  // there was no matching stable ID, and reject if it is not unambiguous.
  const candidates = byId.length ? byId : sourceNetworks.filter((n: any) => canonical(n?.reporter) === canonical(providerName));
  const matched = new Set<string>();
  for (const source of candidates) {
    if (!source?.reporter || !source?.frn || !source?.technology) continue;
    for (const row of signalNetworks) {
      if (!Array.isArray(row) || row.length < 3) continue;
      if (canonical(row[0]) !== canonical(source.reporter)) continue;
      if (String(row[1]) !== String(source.frn)) continue;
      if (techCategory(row[2]) !== techCategory(source.technology)) continue;
      matched.add(encodeKey(row));
    }
  }
  return matched.size === 1 ? [...matched][0] : null;
}

export async function getSignalCoverageLayer(providerId: string, providerName: string, zip: string): Promise<CoverageLayer | null> {
  if (!signalAssetsConfigured() || !/^\d{5}$/.test(zip)) return null;
  const prefix = zip.slice(0, 3);
  const [shard, cells, current] = await Promise.all([
    getJsonOrNull<any>(`${base()}markets/by-prefix/${prefix}.json`).catch(() => null),
    getJsonOrNull<any>(`${base()}provider-cells/by-prefix/${prefix}.json`).catch(() => null),
    getJsonOrNull<any>(`${networkBase()}markets/${prefix}.json`).catch(() => null),
  ]);
  const market = shard?.schema === "signal-market-delivery-v1" ? shard.markets?.[zip] : null;
  const source = current?.markets?.[zip];
  if (!market || !source) return null;
  // A single ISP card can contain several genuine service technologies.
  // Previously the exact-match guard rejected all such brands as "ambiguous",
  // leaving many familiar provider map buttons with no visible coverage.
  // Keep every verified technology as a separate option and show one at a time
  // according to the selected technology filter/lens.
  const matches = cells?.schema === "signal-provider-h3-cells-v1"
    ? verifiedSignalMatches(providerId, providerName, source.networks || [], market.networks || [], cells.markets?.[zip] || {})
    : [];
  const alternatives = matches.map((entry: any) => {
    const row = (market.networks || []).find((n: any[]) => encodeKey(n) === entry.networkId);
    return {networkId: entry.networkId, technology: entry.technology,
      reportedReach: entry.reportedReach,
      cells: {schema: cells.schema, zip, reporter: String(row?.[0]),
        frn: String(row?.[1]), technology: String(row?.[2]),
        source_snapshot_id: cells.source_snapshot_id, source_sha256: cells.source_sha256,
        reporting_period: cells.reporting_period, cells: entry.cellIds}};
  });
  const first = alternatives[0];
  return {
    id: `signal-${providerId}-${zip}`, providerId,
    technology: first?.technology || "other", kind: "h3",
    sourcePeriod: cells?.reporting_period,
    available: Boolean(first),
    unavailableReason: first ? undefined : "No matching network coverage cells are available for this provider here.",
    signal: first ? { market: {...market, zip}, networkId: first.networkId,
      cells: first.cells, alternatives } : undefined,
  };
}

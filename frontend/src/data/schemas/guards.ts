import type { MarketShard } from "../../types/market";

export const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

export const str = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));

export const arr = <T = any>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

export const isZip = (z: string) => /^\d{5}$/.test(z);

/** Restores leading zeros dropped by spreadsheets or numeric JSON keys. */
export const padZip = (z: string | number) => String(z).trim().padStart(5, "0");

/** Accepted, explicitly versioned market-shard contracts; unknown versions fail closed. */
export const ACCEPTED_MARKET_SHARD_SCHEMAS = new Set([
  "market-shard", // Legacy fixture contract.
  "signal.market-shard.v1.2", // 918 actual national market shards.
]);

export function assertShard(json: any, prefix: string): MarketShard {
  if (!/^\d{3}$/.test(prefix)) {
    throw new Error(`Invalid market shard prefix "${prefix}"`);
  }
  if (!json || typeof json !== "object" || Array.isArray(json) ||
      !json.markets || typeof json.markets !== "object" || Array.isArray(json.markets)) {
    throw new Error(`Invalid market shard for prefix ${prefix}`);
  }
  // Do not silently accept a future, undocumented data format.
  if (!ACCEPTED_MARKET_SHARD_SCHEMAS.has(json.schema)) {
    throw new Error(`Unexpected shard schema "${json.schema}" for prefix ${prefix}`);
  }
  if (json.prefix !== undefined && json.prefix !== prefix) {
    throw new Error(`Shard prefix mismatch: expected ${prefix}, received ${json.prefix}`);
  }
  for (const [zip, market] of Object.entries(json.markets)) {
    if (!/^\d{5}$/.test(zip) || !zip.startsWith(prefix) ||
        !market || typeof market !== "object" || (market as any).zip !== zip) {
      throw new Error(`Malformed or misplaced ZIP ${zip} in market shard ${prefix}`);
    }
  }
  return json as MarketShard;
}

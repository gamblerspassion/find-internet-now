/**
 * Existing national V11 all-speed sidecars, not a new collection mechanism.
 * Cloudflare R2 object path: v11/speeds/{STATE}/{ZIP3}.json.gz
 * Each item: [provider_id, reporter, FCC technology, reported locations,
 *             max advertised down, max advertised up, tier25,100,300,1000,2000].
 * These are Census ZCTA-approximation observations, not address qualification.
 */
import { siteConfig, joinUrl } from "../../config/site";
import { getJsonOrNull } from "../client/http";

const technologyByCode: Record<number, string> = {
  10: "dsl",40: "cable",50: "fiber",60: "satellite",61: "satellite",
  70: "fixed_wireless",71: "fixed_wireless",72: "fixed_wireless",
};

export function speedSidecarPath(state: string, zip: string): string {
  if (!/^[A-Z]{2}$/.test(state.toUpperCase()) || !/^\d{5}$/.test(zip)) {
    throw new Error("State or ZIP is invalid for V11 speed lookup");
  }
  return siteConfig.speedShardPattern
    .replace("{state}",state.toUpperCase())
    .replace("{prefix}",zip.slice(0,3));
}

export function normalizeV11Row(row: any[], state: string, prefix: string): any {
  if (!Array.isArray(row) || row.length !== 11) throw new Error("Invalid V11 speed record");
  const [providerId, reporter, technologyCode, locations, down, up, v25, v100, v300, v1000, v2000] = row;
  const technology = technologyByCode[Number(technologyCode)];
  if (!technology || !String(providerId) || !String(reporter)) throw new Error("Unknown V11 provider or technology");
  const nums = [locations,down,up,v25,v100,v300,v1000,v2000].map(Number);
  if (nums.some(x=>!Number.isFinite(x)||x<0)||nums.slice(3).some(x=>x>nums[0])) throw new Error("Invalid V11 speed measurement");
  return {
    provider_id: String(providerId),reporter:String(reporter),technology,fcc_technology_code:Number(technologyCode),
    reported_max_download_mbps:nums[1],reported_max_upload_mbps:nums[2],
    source_reported_locations:nums[0],
    speed_tier_reporting_locations:{"25":nums[3],"100":nums[4],"300":nums[5],"1000":nums[6],"2000":nums[7]},
    source:`V11 FCC ZIP3 speed sidecar ${state}_${prefix}.json.gz`,
    period:"FCC 2025-12 reporting; imported 2026-11",
    grain:"approximate Census 2020 ZIP area x provider x technology; provider overlap possible",
  };
}

/** Only used when a ZIP speed array is not already merged into the static market packet. */
export async function getV11SpeedForZip(zip: string, state: string): Promise<any[]> {
  if (!siteConfig.speedDataBaseUrl) return [];
  const prefix = zip.slice(0,3);
  const url = joinUrl(siteConfig.speedDataBaseUrl,speedSidecarPath(state,zip));
  const shard = await getJsonOrNull<any>(url);
  if (!shard || shard.state !== state.toUpperCase() || shard.version !== 1) return [];
  const rows = shard.markets?.[zip];
  return Array.isArray(rows) ? rows.map((row: any[])=>normalizeV11Row(row,state.toUpperCase(),prefix)) : [];
}

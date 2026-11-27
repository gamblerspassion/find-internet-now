import { siteConfig, joinUrl } from "../../config/site";
import { normalizeTechnology } from "../../config/technologies";
import type { ProviderProfile } from "../../types/provider";
import { getJson } from "../client/http";

let registry: Promise<Record<string, ProviderProfile>> | null = null;

const DISPLAY_LABELS:Record<string,string>={
  'kinetic':'Kinetic', 'metronet':'Metronet / T-Mobile Fiber',
  'viasat':'Viasat', 'att_air':'AT&T Internet Air',
  'verizon':'Verizon 5G Home Internet', '0006945950':'T-Mobile Home Internet'
};
function normalize(id: string, p: any, fixture: boolean): ProviderProfile {
  return {
    id,
    name: DISPLAY_LABELS[id] || p?.name || id,
    shortName: DISPLAY_LABELS[id] || p?.short_name || p?.name || id,
    brandColor: p?.brand_color || "#0B1634",
    logoUrl: p?.logo_url || null,
    website: p?.website || null,
    technologies: (p?.technologies || []).map(normalizeTechnology),
    summary: p?.summary || null,
    marketZips: (p?.market_zips || []).map((z: any) => String(z).padStart(5, "0")),
    marketZipCount: Number(p?.market_zip_count ?? p?.market_zips?.length ?? 0),
    isFixture: fixture,
  };
}

/** Provider identity registry. Identity only: no coverage, no offers. */
export function getProviderRegistry(): Promise<Record<string, ProviderProfile>> {
  if (!registry) {
    registry = getJson(joinUrl(siteConfig.marketDataBaseUrl, "providers/registry.json")).then((j: any) =>
      Object.fromEntries(Object.entries(j.providers || {}).map(([id, p]) => [id, normalize(id, p, Boolean(j._fixture))])));
    registry.catch(() => (registry = null));
  }
  return registry;
}

export async function getProvider(providerId: string): Promise<ProviderProfile | null> {
  return (await getProviderRegistry())[providerId] ?? null;
}

export async function listProviders(): Promise<ProviderProfile[]> {
  return Object.values(await getProviderRegistry()).sort((a, b) => a.name.localeCompare(b.name));
}

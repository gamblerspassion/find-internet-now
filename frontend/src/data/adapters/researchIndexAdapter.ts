import { siteConfig, joinUrl } from "../../config/site";
import type { ResearchArticle } from "../../types/research";
import { getJson } from "../client/http";
import { normalizeCitations, normalizeFindings } from "./researchAdapter";

function normalizeArticle(a: any, fixture: boolean): ResearchArticle {
  return {
    slug: a.slug,
    title: a.title,
    dek: a.dek || "",
    published: a.published || null,
    category: a.category || "Research",
    body: a.body || [],
    findings: normalizeFindings(a.findings),
    datasets: a.datasets || [],
    citations: normalizeCitations(a.sources),
    isFixture: fixture,
  };
}

export async function listResearchArticles(): Promise<ResearchArticle[]> {
  const j: any = await getJson(joinUrl(siteConfig.marketDataBaseUrl, "research/index.json"));
  return (j.articles || []).map((a: any) => normalizeArticle(a, Boolean(j._fixture)));
}

export async function getResearchArticle(slug: string): Promise<ResearchArticle | null> {
  return (await listResearchArticles()).find((a) => a.slug === slug) ?? null;
}

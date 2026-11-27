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
  const url = joinUrl(siteConfig.marketDataBaseUrl, "research/index.json");
  let j: any;
  try { j = await getJson(url); } catch (error) {
    if (url === "/data/research/index.json") throw error;
    j = await getJson("/data/research/index.json");
  }
  if (!Array.isArray(j.articles)) throw new Error("Invalid research index");
  return (j.articles || []).map((a: any) => normalizeArticle(a, Boolean(j._fixture)));
}

export async function getResearchArticle(slug: string): Promise<ResearchArticle | null> {
  return (await listResearchArticles()).find((a) => a.slug === slug) ?? null;
}

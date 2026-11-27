/** Route publication is driven only by the single national release manifest. */
export interface SitemapInputs { approvedPaths: string[]; releaseId: string; }
export function buildSitemapPaths({approvedPaths, releaseId}: SitemapInputs): string[] {
  if(!releaseId || !Array.isArray(approvedPaths) || !approvedPaths.length)
    throw new Error("A source-verified SEO release manifest is required.");
  const unique=new Set(approvedPaths);
  if(unique.size!==approvedPaths.length || approvedPaths.some(p=>!/^\/[a-z0-9\/-]*$/.test(p)))
    throw new Error("Invalid or duplicate approved sitemap route.");
  return [...approvedPaths];
}
export function sitemapXml(siteUrl: string, paths: string[], lastmod?: string) {
  const mod=lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p=>`<url><loc>${siteUrl}${p}</loc>${mod}</url>`).join("\n")}\n</urlset>\n`;
}

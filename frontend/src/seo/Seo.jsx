import { createContext, useContext, useEffect } from "react";
import { siteConfig } from "@/config/site";
import approval from "./publication-approval.json";
import { canonicalOrigin, makePublicationPolicy } from "./publicationPolicy.mjs";
const publicationPolicy = makePublicationPolicy(approval, siteConfig.siteUrl, siteConfig.seoIndexMode);

/** During prerender a collector is provided; tags are injected into <head> of the static HTML. */
export const HeadContext = createContext(null);

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function Seo({ title, description, path, jsonLd = [], noindex = false }) {
  const collector = useContext(HeadContext);
  const decision = publicationPolicy(path || "/", noindex);
  const origin = canonicalOrigin(siteConfig.siteUrl);
  const canonical = origin && decision.canonical ? `${origin}${decision.canonical}` : "";
  // A new domain is not an index-approved production release until the owner
  // sets a real canonical origin AND explicitly promotes the editorial pilot.
  const blocked = noindex || !canonical || siteConfig.seoIndexMode !== "public" || decision.noindex;
  const fullTitle = title.includes("Find Internet Now") ? title : `${title} | Find Internet Now`;
  if (collector) Object.assign(collector, { title: fullTitle, description, canonical, noindex: blocked });

  useEffect(() => {
    document.title = fullTitle;
    setMeta("name", "description", description);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", description);
    const ogUrl=document.head.querySelector('meta[property="og:url"]');
    if(canonical)setMeta("property","og:url",canonical);else ogUrl?.remove();
    setMeta("name", "robots", blocked ? "noindex,nofollow" : "index,follow");
    let link = document.head.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    if (canonical) link.href = canonical; else link.removeAttribute("href");
  }, [fullTitle, description, canonical, blocked]);

  return jsonLd.filter(Boolean).map((j, i) => (
    <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j).replace(/</g, "\\u003c") }} />
  ));
}

export const ld = {
  breadcrumbs: (items) => ({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.label, item: `${siteConfig.siteUrl}${it.href}` })),
  }),
  faq: (faqs) =>
    faqs?.length
      ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }
      : null,
  website: () => ({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.siteUrl,
    potentialAction: { "@type": "SearchAction", target: `${siteConfig.siteUrl}/find?q={query}`, "query-input": "required name=query" },
  }),
  article: (a) => ({ "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.dek, ...(a.published ? {datePublished:a.published}:{}), publisher:{"@type":"Organization",name:siteConfig.name,url:siteConfig.siteUrl} }),
};

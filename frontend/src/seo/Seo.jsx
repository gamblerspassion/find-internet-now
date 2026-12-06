import { createContext, useContext, useEffect } from "react";
import { siteConfig } from "@/config/site";
import approval from "./publication-approval.json";
import {breadcrumbSchema,faqSchema,websiteSchema,articleSchema} from "./structuredData.mjs";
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

export function Seo({ title, description, path, jsonLd = [], noindex = false, shopping = null }) {
  const collector = useContext(HeadContext);
  const decision = publicationPolicy(path || "/", noindex);
  const origin = canonicalOrigin(siteConfig.siteUrl);
  const canonical = origin && decision.canonical ? `${origin}${decision.canonical}` : "";
  // A new domain is not an index-approved production release until the owner
  // sets a real canonical origin AND explicitly promotes the editorial pilot.
  const blocked = noindex || !canonical || siteConfig.seoIndexMode !== "public" || decision.noindex;
  const fullTitle = shopping?.title || (title.includes("Find Internet Now") ? title : `${title} | Find Internet Now`);
  description = shopping?.description || description;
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
  breadcrumbs: items => breadcrumbSchema(items,siteConfig.siteUrl),
  faq: faqSchema,
  website: () => websiteSchema(siteConfig.siteUrl,siteConfig.name),
  article: a => articleSchema(a,siteConfig.siteUrl,siteConfig.name,`/research/${a.slug}`),
  study: (a,path) => articleSchema({title:a.title,dek:a.description,published:'2026-11-28'},siteConfig.siteUrl,siteConfig.name,path),
};

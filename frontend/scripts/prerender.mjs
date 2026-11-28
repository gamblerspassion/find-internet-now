#!/usr/bin/env node
import {TOOL_PATHS} from "../src/content/consumerTools.mjs";
import {STUDY_PATHS} from "../src/content/originalBroadbandStudies.mjs";
import {PROVIDER_EXPANSION_PATHS} from "../src/content/providerExpansion.mjs";
import {LOCAL_GUIDE_PATHS} from '../src/content/localShoppingSeo.mjs';
import {COMMERCIAL_PATHS} from "../src/content/commercialLandingPages.mjs";
import {spawnSync} from 'node:child_process';
/**
 * Static prerender (SSG) for Find Internet Now.
 * 1. Bundles src/ssr/entry-server.jsx for Node with esbuild.
 * 2. Enumerates crawlable paths from the data indexes (lookup, providers, research).
 * 3. Renders each path to HTML with the same route loaders the client uses, embeds the
 *    data as window.__FIN_PRELOAD__ for hydration, writes build/<path>/index.html.
 * 4. Writes sitemap.xml + robots.txt.
 * Data is read from public/ (fixtures) or from REACT_APP_MARKET_DATA_BASE_URL when it is http(s).
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import dotenv from "dotenv";
import { renderHtmlDocument } from "../src/ssr/htmlDocument.mjs";

import {assertPublicationBuild} from './check-phase7-publication.mjs';
import {releaseCrawlerFiles} from './publication-release.mjs';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = path.join(root, "src");
const out = path.join(root, "build");
const ssrOut = path.join(root, "build-ssr", "entry.cjs");
dotenv.config({ path: path.join(root, ".env") });
const release=assertPublicationBuild();
process.env.NODE_ENV = "production";

const aliasPlugin = {
  name: "alias-at",
  setup(b) {
    b.onResolve({ filter: /^@\// }, (args) => b.resolve(`./${args.path.slice(2)}`, { resolveDir: src, kind: args.kind }));
  },
};

await build({
  entryPoints: [path.join(src, "ssr", "entry-server.jsx")],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node18",
  outfile: ssrOut,
  jsx: "automatic",
  loader: { ".js": "jsx", ".css": "empty", ".svg": "empty", ".png": "empty" },
  external: ["maplibre-gl", "maplibre-gl/*", "pmtiles"],
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [aliasPlugin],
  logLevel: "warning",
});

const require = createRequire(import.meta.url);
const ssr = require(ssrOut);

ssr.setJsonFetcher(async (url) => {
  if (/^https?:\/\//.test(url)) {
    const res = await fetch(url);
    if (res.status === 404) throw new ssr.DataNotFoundError(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
    return res.json();
  }
  const file = path.join(root, "public", url.split("?")[0]);
  if (!fs.existsSync(file)) throw new ssr.DataNotFoundError(url);
  return JSON.parse(fs.readFileSync(file, "utf8"));
});

const template = fs.readFileSync(path.join(out, "index.html"), "utf8");
// A public build may not silently ship only the small preview route manifest.
if (process.env.REACT_APP_SEO_INDEX_MODE === "public") {
  if (!/^https:\/\/[^/]+\.[^/]+/.test(process.env.REACT_APP_SITE_URL || "")) {
    throw new Error("Public SEO requires a valid absolute HTTPS REACT_APP_SITE_URL.");
  }
  if (process.env.FIN_PRERENDER_MODE !== "all") {
    throw new Error("Refusing public index mode with preview-only FIN_PRERENDER_MODE. Use approved national route serving.");
  }
}
const manifest=JSON.parse(fs.readFileSync(path.join(root,"public/data/seo/release-manifest.json"),"utf8"));
const retained=JSON.parse(fs.readFileSync(path.join(root,"public/data/seo/locked-city-first-manifest.json"),"utf8"));
const paths = release?.paths || await ssr.collectPaths();
const manifestSet=new Set(release?.paths || retained.candidatePaths);
if(!release && process.env.REACT_APP_SEO_INDEX_MODE!=="public") for(const p of [...COMMERCIAL_PATHS,...LOCAL_GUIDE_PATHS,...PROVIDER_EXPANSION_PATHS,...TOOL_PATHS,...STUDY_PATHS])manifestSet.add(p);
if(paths.some(p=>!manifestSet.has(p)))throw new Error("Unapproved route in prerender list");
if(process.env.FIN_PRERENDER_MODE==="all" && paths.length!==(release?.approvedTotal ?? manifestSet.size))
  throw new Error(`Approved route/prerender count mismatch: ${paths.length}/${retained.candidateTotal}`);
let rejected=0;
if (!release && !paths.some(p => /^\/zip\/\d{5}$/.test(p))) {
  throw new Error("No valid ZIP pages were found; refusing silently incomplete build.");
}

let ok = 0;
for (const p of paths) {
  try {
    const result = await ssr.render(p);
    const siteOrigin=(process.env.REACT_APP_SITE_URL||'').replace(/\/$/,'');
    const expectedCanonical=siteOrigin ? siteOrigin+p : '';
    if(result.notFound || !result.html || !result.head?.title || !result.head?.description ||
       (siteOrigin && result.head.canonical!==expectedCanonical) ||
       (process.env.REACT_APP_SEO_INDEX_MODE==='public' && result.head.noindex)) {
      rejected++;
      throw new Error(`Unqualified HTML ${p}: 404=${result.notFound} noindex=${result.head?.noindex} canonical=${result.head?.canonical}`);
    }
    const dir = path.join(out, p === "/" ? "" : p);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), renderHtmlDocument(template,result));
    ok += 1;
  } catch (e) {
    console.error(`[prerender] ${p} failed:`, e.message);
    process.exitCode = 1;
  }
}
const site = (process.env.REACT_APP_SITE_URL || "").replace(/\/$/, "");
const indexed = Boolean(site && /^https:\/\//.test(site) && process.env.REACT_APP_SEO_INDEX_MODE === "public");
if(indexed && (process.exitCode || rejected || ok!==(release?.approvedTotal ?? retained.candidateTotal) || paths.length!==(release?.approvedTotal ?? manifestSet.size) || !manifest.rawMarketIntegrityComplete))
  throw new Error("Public SEO blocked: approved routes, rendered HTML, and sitemap must match exactly.");
if (indexed) {
  // Validate actual provider results, links and final metadata for every approved route.
  const audit=spawnSync(process.execPath,[path.join(root,'scripts','audit-rendered-html.mjs'),'--release'],{cwd:root,env:process.env,stdio:'inherit'});
  if(audit.status!==0)throw new Error('Public SEO blocked: exact release HTML audit failed.');
  for(const [name,content] of Object.entries(releaseCrawlerFiles(release || {origin:site,paths})))fs.writeFileSync(path.join(out,name),content);
} else {
  // Never deploy invalid relative <loc> URLs or accidentally expose an
  // unreviewed national inventory to crawlers.
  fs.writeFileSync(path.join(out, "robots.txt"), "User-agent: *\nDisallow: /\n");
  for(const name of fs.readdirSync(out))if(/^sitemap(?:-[a-z0-9-]+)?\.xml$/.test(name))fs.rmSync(path.join(out,name),{force:true});
}
console.log(`[prerender] ${ok}/${paths.length} pages written; SEO publication ${indexed ? "enabled" : "blocked (staging)"}`);

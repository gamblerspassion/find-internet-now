import {pageGroupForPath} from '../pageGroup.mjs';
import {TOOL_PATHS} from "../content/consumerTools.mjs";
import {STUDY_PATHS} from "../content/originalBroadbandStudies.mjs";
import {PROVIDER_EXPANSION_PATHS} from "../content/providerExpansion.mjs";
import {LOCAL_GUIDE_PATHS,localGuideReady,localShoppingEvidence,exactTechnologyPrograms} from '../content/localShoppingSeo.mjs';
import {COMMERCIAL_PATHS} from "../content/commercialLandingPages.mjs";
import {createHash} from "node:crypto";
import {expansionPublicationPlan} from "../seo/expansionPublication.mjs";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "../App";
import { serverPages } from "./pageComponents";
import { HeadContext } from "../seo/Seo";
import { resourceCache, setJsonFetcher, getLookupIndex, listResearchArticles, getMarketByZip } from "../data";
import { listConsumerBrandProfiles } from "../data/providers/consumerBrandProfiles";
import { siteConfig, joinUrl } from "../config/site";
import { getJson } from "../data/client/http";
import { loaderForPath } from "../data/routeLoaders";
import { getShoppingIntelligence } from "../data/adapters/shoppingIntelligenceAdapter";
import { getEditorialDecision } from "../data/adapters/editorialDecisionAdapter";
import { isZipIndexEligible } from "../seo/indexEligibility";
import { slugify } from "../config/states";
import { buildSitemapPaths, sitemapXml } from "../seo/sitemap";
import approval from "../seo/publication-approval.json";
import {publicationReady} from "../seo/publicationPolicy.mjs";
import { buildApprovedComparisons } from "../content/comparisonSeo.mjs";
import { getProviderMarketZipIndex } from "../data/adapters/providerMarketIndex";

/** Prerender entry: bundled by scripts/prerender.mjs with esbuild and executed in Node. */
export { setJsonFetcher, buildSitemapPaths, sitemapXml };
export { DataNotFoundError } from "../data/client/http";

export async function collectPaths() {
  const manifest=await getJson(joinUrl(siteConfig.marketDataBaseUrl,"seo/release-manifest.json"));
  if(manifest.schema!=="fin.seo-release-manifest.v2" ||
     !manifest.rawMarketIntegrityComplete || manifest.rawMarketShardCount!==918 ||
     manifest.rawZipRowsValidated!==41730 || manifest.allZipsSearchable!==41730)
    throw new Error("Refusing incomplete national SEO source. All 918 market shards and 41,730 ZIP rows required.");
  const plan=await getJson(joinUrl(siteConfig.marketDataBaseUrl,"seo/locked-city-first-manifest.json"));
  if(plan.schema!=="fin.locked-city-first-manifest.v1" || plan.lockedRecordCount!==55824 || plan.candidateTotal!==plan.candidatePaths?.length || new Set(plan.candidatePaths).size!==plan.candidateTotal)throw new Error("Locked city-first inventory missing or invalid.");
  if(process.env.REACT_APP_SEO_INDEX_MODE==='public'){
    if(!publicationReady(approval,process.env.REACT_APP_SITE_URL))throw new Error('Public SEO blocked: no approved release');
    const expanded=expansionPublicationPlan(plan);
    const digest=createHash('sha256').update(expanded.candidatePaths.join('\n')+'\n').digest('hex');
    if(approval.sourceShortlistSha256!==digest || expanded.candidateSha256!==digest)throw new Error('Public SEO blocked: source inventory digest mismatch');
    const candidates=new Set(expanded.candidatePaths),eligible=new Set(expanded.sourceReviewEligiblePaths||[]);
    const lookupOnly=new Set(expanded.lookupOnlyPaths||[]);
    const historical=new Set(manifest.approvedPaths),geographic=new Set([...plan.familyPaths.city,...plan.familyPaths.neighborhood,...expanded.expansionEligiblePaths]);
    if(!approval.approvedPaths.every(p=>candidates.has(p)&&eligible.has(p)&&!lookupOnly.has(p)&&(geographic.has(p)||historical.has(p))))throw new Error('Public SEO blocked: route outside locked inventory or source eligibility');
    return [...approval.approvedPaths];
  }
  const approved=buildSitemapPaths({approvedPaths:plan.candidatePaths,releaseId:manifest.releaseId});
  const all=process.env.FIN_PRERENDER_MODE==="all";
  if(all && process.env.FIN_NATIONAL_EDITORIAL_QA_APPROVED!=="true")
    throw new Error("Full HTML prerender requires editorial acceptance. No silent route promotion.");
  if(all)return [...new Set([...approved,...COMMERCIAL_PATHS,...LOCAL_GUIDE_PATHS,...PROVIDER_EXPANSION_PATHS,...TOOL_PATHS,...STUDY_PATHS])];
  // Sampling is strictly a QA render of the FULL national source, not a release
  // or a replacement for it. Preview routes are a subset of the approved ledger.
  const preview=await getJson(joinUrl(siteConfig.marketDataBaseUrl,"lookup/prerender-zips.json"));
  const chosen=new Set((preview.zips||[]).map(z=>`/zip/${z}`));
  const local=approved.filter(p=>chosen.has(p));
  const families=plan.familyPaths||{};
  const examples=["/", "/find", "/providers", "/compare", "/internet/oh", "/internet/ny"];
  for(const family of ["city","neighborhood","zip","provider_city","provider_state","comparison","provider","static"]){
    for(const p of (families[family]||[]).slice(0,3))examples.push(p);
  }
  return [...new Set([...examples,...local])].filter(p=>approved.includes(p)).concat([...COMMERCIAL_PATHS,...LOCAL_GUIDE_PATHS,...PROVIDER_EXPANSION_PATHS,...TOOL_PATHS,...STUDY_PATHS].filter(p=>!approved.includes(p)));
}

export async function render(url) {
  const loader = loaderForPath(url.split("?")[0]);
  let loaded;
  let notFound = !loader;
  if (loader) {
    const data = await loader.load();
    if(loader.key.startsWith("zip:") && data.market?.status==="error")throw new Error("Market temporarily unavailable");
    loaded=data;
    // An unknown ZIP/city/provider is genuinely missing. Never issue HTTP 200
    // and a generic SPA shell for a nonexistent national shopping page.
    notFound = (loader.key.startsWith("zip:") && !["success", "partial"].includes(data.market?.status))
      || (loader.key.startsWith("city:") && !data.overview)
      || (loader.key.startsWith("namedArea:") && !data.area)
      || (loader.key.startsWith("providerCity:") && !data.record)
      || (loader.key.startsWith("providerState:") && (!data.record || !data.profile))
      || (loader.key.startsWith("provider:") && !data.profile)
      || (loader.key.startsWith("compare:") && loader.key !== "compare::" && (!data.pa || !data.pb || data.pa.id === data.pb.id))
      || (loader.key.startsWith("article:") && !data.article)
      || (loader.key.startsWith("state:") && !data.overview);
  }
  if(LOCAL_GUIDE_PATHS.includes(url.split("?")[0])&&loaded?.overview){
    const topic=url.split("?")[0].split("/").at(-1),zips=loaded.localShoppingZips||[];
    const e=localShoppingEvidence(exactTechnologyPrograms(loaded.partnerCityEvidence,zips,loaded.overview.state),loaded.localNetworkRows,zips,loaded.overview.state);
    // A held guide remains available in staging for editorial inspection; it is never silently promoted.
    if(process.env.REACT_APP_SEO_INDEX_MODE==='public'&&(!localGuideReady(e,topic)||loaded.censusGuide?.newOverview))notFound=true;
  }
  // No asynchronous work between cache reset, React rendering and snapshot.
  resourceCache.clear();
  if(loader)resourceCache.set(loader.key,loaded);
  const head = {};
  const html = renderToString(
    <HeadContext.Provider value={head}>
      <StaticRouter location={url}>
        <App pages={serverPages} />
      </StaticRouter>
    </HeadContext.Provider>,
  );
  return { html, head, preload: resourceCache.snapshot(), notFound, routeGroup:pageGroupForPath(url.split("?")[0]) };
}

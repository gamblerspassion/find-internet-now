import {canonicalNavigation} from '../seo/approvedNavigation.mjs';
import {getMarketPeerLinks} from '../seo/generated-market-peers/index.mjs';
import {TOOL_PATHS} from "../content/consumerTools.mjs";
import {STUDY_PATHS} from "../content/originalBroadbandStudies.mjs";
import {LOCAL_GUIDE_PATHS} from '../content/localShoppingSeo.mjs';
import { COMMERCIAL_PATHS } from "../content/commercialLandingPages.mjs";
import { readLocalShoppingIndex } from "../content/localShoppingIndex.mjs";
import { validLocalZips, neighborhoodShoppingZips, localNetworkRows, reconcileAreaPrograms, correctSpectrumTechnology } from "../content/localProviderVisibility.mjs";
import {extendZipResearch} from "../content/phase4ZipTransfer.mjs";
import {getPhase4TransferZips} from "./adapters/phase4ZipTransferAdapter.mjs";
import {scopeRepairedCityResearch} from '../content/cityDecisionResearch.mjs';
import {consolidatedZipResearch} from "../content/consolidatedZipResearch.mjs";
import { US_STATES } from "../config/states";
import { scopeZipMarketingResult, scopeAreaOverview, scopeCityBrands, scopePartnerCityEvidence, scopeProviderCityRecord, scopeProviderStateRecord, scopeSpectrumProviderZips, scopeSpectrumProfile, scopeSpectrumDirectory, scopeSpectrumIndex } from "../content/territoryVisibility.mjs";
import { getProviderCity, getProviderCityIndexForState, getConsumerBrands, getProviderCityDirectory } from "./adapters/providerCityAdapter";
import { getProviderState, getProviderStateManifest } from "./adapters/providerStateAdapter";
import { getConsumerBrandProfile, listConsumerBrandProfiles } from "./providers/consumerBrandProfiles";
import { getPageBlueprint } from "./adapters/pageBlueprintAdapter";
import { getEditorialDecision } from "./adapters/editorialDecisionAdapter";
import { getShoppingIntelligence } from "./adapters/shoppingIntelligenceAdapter";
import { getCommercialCandidates } from "./adapters/commercialCandidateAdapter";
import { getProviderMarketZipIndex } from "./adapters/providerMarketIndex";
import { getProviderInsightsIndex } from "./adapters/providerInsightsAdapter";
import { buildApprovedComparisons } from "../content/comparisonSeo.mjs";
import { stateBrandZipCounts } from "../content/stateBrandCoverage.mjs";
import { isProviderStateIndexEligible, isProviderCityIndexEligible } from "../seo/indexEligibility.js";
import { getPartnerCityEvidence } from "./adapters/partnerCityMarketAdapter";
import { getPhase2CensusCity, getPhase2CitySupplement } from "./adapters/phase2CensusCityAdapter.mjs";
import { getCityResearch } from "./adapters/cityResearchAdapter.mjs";
import { getNamedLocalArea, getCityNamedAreaIndex } from "./adapters/namedLocalAreaAdapter.mjs";
import { getCityZipDeepDive } from "./adapters/cityZipDeepDiveAdapter.mjs";
import { getStateCityDirectory } from "./adapters/stateCityDirectoryAdapter.mjs";
import { getVerifiedZipAreaLinks } from "./adapters/locationDiscoveryAdapter.mjs";
import { getNationalZipDisposition } from "./adapters/nationalZipDispositionAdapter.mjs";
import { getJson } from "./client/http";
import {retryData} from "./client/retryData.mjs";
import {projectZipConsumerBrands} from './client/zipBrandProjection.mjs';
import {projectHomeCards} from './client/homeCardProjection.mjs';
import {projectStateRegistry} from './client/stateRegistryProjection.mjs';
import { joinUrl, siteConfig } from "../config/site";
import { getMarketByZip, getMarketOffers, getProviderRegistry, getLookupIndex, listProviders, listResearchArticles, getResearchArticle, getStateOverview, getCityOverview, getProvider, marketData } from "../data";

const getRawZipResearch = async zip => marketData(await getMarketByZip(zip))?.source;
async function loadLocalShopping(zips,state,legacy={}) {
  const list=validLocalZips(zips);
  if(!list.length)return {localNetworkRows:[],localShoppingZips:[],partnerCityEvidence:{}};
  // One state summary rather than repeated large research-shard fetches. Fall back safely for older data deployments.
  const summary=await getJson(joinUrl(siteConfig.marketDataBaseUrl,`local-shopping/${state}.json`)).catch(()=>null);
  const compact=readLocalShoppingIndex(summary,list,state);
  if(compact&&!compact.missingZips?.length)return compact;
  const missing=compact?.missingZips||list;
  const brands=await getConsumerBrands();
  const networks=[...(compact?.localNetworkRows||[])], feeds=[];
  // Bound concurrent shard requests; return only compact display evidence to SSR.
  for(let i=0;i<missing.length;i+=8){
    const batch=missing.slice(i,i+8);
    const results=await Promise.all(batch.map(async zip=>{
      const loaded=await retryData(async()=>{const r=await getMarketByZip(zip);if(r.status==="error")throw Error("Local market temporarily unavailable: "+zip);return r;});
      const market=marketData(loaded);
      const data=await getCommercialCandidates(zip,market);
      const candidates=correctSpectrumTechnology(data?.candidates||[],market?.dataStatus==='DIRECT'&&!market.isFixture?market.networks:[]);
      return {zip,market,data:{...data,candidates}};
    }));
    networks.push(...localNetworkRows(results.map(r=>r.market).filter(m=>m?.state===state && !m.isFixture && m.dataStatus==="DIRECT"),brands));
    feeds.push(...results.map(({zip,data})=>({zip,data})));
  }
  const fallback=reconcileAreaPrograms(legacy,feeds,state),existing=compact?.partnerCityEvidence||{};
  const partnerCityEvidence=Object.fromEntries([...new Set([...Object.keys(existing),...Object.keys(fallback)])].map(id=>[id,[...(existing[id]||[]),...(fallback[id]||[])]]));
  return {localNetworkRows:networks,localShoppingZips:list,partnerCityEvidence};
}
const loadMarkets = async (zips) => (await Promise.all(zips.map(getMarketByZip))).map(marketData).filter(Boolean);

/** Route-level data loaders. Same keys are used for SSR prerender and client hydration. */
export const loaders = {
  home: () => ({ key: "home", load: async () => {
    // Homepage content does not use the national ZIP search index. Load it on search only.
    const [profiles, articles] = await Promise.all([listConsumerBrandProfiles(), listResearchArticles()]);
    const allProviders = profiles.map(scopeSpectrumProfile);
    const preferred = ["metronet", "frontier", "kinetic", "att", "brightspeed", "verizon", "viasat", "optimum", "xfinity", "starlink", "tmobile", "hughesnet"];
    const heroProviders = preferred.map((id) => allProviders.find((p) => p.id === id)).filter(Boolean);
    const others = allProviders.filter((p) => p.logoUrl && !preferred.includes(p.id) && (p.marketZipCount ?? 0) > 0)
      .sort((a,b) => (b.marketZipCount ?? 0) - (a.marketZipCount ?? 0));
    return projectHomeCards([...heroProviders, ...others],articles);
  } }),
  explore: () => ({ key: "explore", load: async () => {
    // Do not embed all 41,730 lookup rows in every pre-rendered explorer HTML page.
    // LocationSearch loads the national index on demand when the customer searches.
    return { lookup: { zips: [], _fixture: siteConfig.usesFixtures } };
  } }),
  zip: (zip) => ({
    key: `zip:${zip}`,
    load: async () => {
      const market = await getMarketByZip(zip);
      if (market.status !== "success" && market.status !== "partial") return { market };
      const state = market.status === "success" || market.status === "partial" ? market.data.state : "";
      const [offers, allProviders, blueprint, commercialCandidates, shoppingIntelligence, consumerBrands, editorialDecision, zipDisposition, mappedAreaLinks] = await Promise.all([getMarketOffers(zip, state), getProviderRegistry(), getPageBlueprint(zip), getCommercialCandidates(zip,market.data), getShoppingIntelligence(zip), getConsumerBrands(), getEditorialDecision(zip), getNationalZipDisposition(zip), getVerifiedZipAreaLinks(zip)]);
      const ids = market.status === "success" || market.status === "partial"
        ? [...new Set(market.data.networks.map(n => n.providerId))] : [];
      const registry = Object.fromEntries(ids.filter(id => allProviders[id]).map(id => [id, allProviders[id]]));
      const scoped=scopeZipMarketingResult({ market, offers, registry, blueprint, commercialCandidates, shoppingIntelligence, consumerBrands, editorialDecision, zipDisposition, mappedAreaLinks },zip);
      return {...scoped,consumerBrands:projectZipConsumerBrands(scoped.consumerBrands,scoped.market.data.networks)};
    },
  }),
  state: (st) => ({ key: `state:${st}`, load: async () => {
    const overview=await getStateOverview(st);
    if(!overview)return {overview:null};
    const [registry, consumerBrands, approvedCities, stateManifest, providerIndex, stateGuides, stateCityDirectory] = await Promise.all([ getProviderRegistry(), getConsumerBrands(), getJson(joinUrl(siteConfig.marketDataBaseUrl, `provider-cities/seo-cities/${st}.json`)), getProviderStateManifest(), getProviderMarketZipIndex(), getJson(joinUrl(siteConfig.marketDataBaseUrl, `provider-states/${st}.json`)), getStateCityDirectory(st)]);
    const scopedIndex=scopeSpectrumIndex(providerIndex);
    const stateBrandCounts=stateBrandZipCounts(overview,consumerBrands,scopedIndex);
    const approvedProviderStateBrands=Object.keys(stateGuides.providers||{})
      .filter(id=>{
        const brand=consumerBrands[id];
        const ops=(brand?.operator_ids || []).filter(op=>scopedIndex.providers[op]);
        const profile={verifiedNetworkBrand:Boolean(brand),sourceOperatorIds:ops,
          marketZipCount:new Set(ops.flatMap(op=>scopedIndex.providers[op].zips || [])).size};
        return (id!=="spectrum" || st==="OH") && Boolean(stateGuides.providers?.[id]&&profile.verifiedNetworkBrand&&canonicalNavigation.providerState(id,st));
      });
    const peerLinks=await getMarketPeerLinks(st,'/internet/'+st.toLowerCase());
    const scopedOverview=scopeAreaOverview(overview,"state");
    return { overview:scopedOverview, registry:projectStateRegistry(scopedOverview,registry), consumerBrands, stateBrandZipCounts:stateBrandCounts, approvedCitySlugs: approvedCities?.slugs || [], stateCityDirectory, approvedProviderStateBrands, peerLinks };
  } }),
  city: (st, slug) => ({ key: `city:${st}:${slug}`, load: async () => {
    const [overview, registry, providerCityIndex, partnerCityEvidence, cityContent, censusGuide, citySupplement] = await Promise.all([getCityOverview(st, slug), getProviderRegistry(), getProviderCityIndexForState(st), getPartnerCityEvidence(st, slug), getCityResearch(st, slug), getPhase2CensusCity(st, slug), getPhase2CitySupplement(st, slug)]);
    const peerLinks=await getMarketPeerLinks(st,`/internet/${st.toLowerCase()}/${slug}`);
    const priorTransferZips=await getPhase4TransferZips(st,`/internet/${st.toLowerCase()}/${slug}`);
    const transferZips=censusGuide?.independentPlaceReclassification ? [...new Set([...priorTransferZips,...(censusGuide.profiles||[]).filter(p=>p.mapped2025PlaceOverlap===true).map(p=>p.zip)])] : priorTransferZips;
    if (censusGuide?.newOverview) return { peerLinks, overview:censusGuide.overview, registry, cityBrands:{}, partnerCityEvidence:{}, localShoppingZips:[], localNetworkRows:[], cityContent:null, namedAreas:await getCityNamedAreaIndex(st,slug), zipDeepDive:await extendZipResearch({name:censusGuide.overview.city,zips:transferZips,getRaw:getRawZipResearch}), censusGuide, citySupplement };
    const singleZip=cityContent?.residential_zip_count===1 ? cityContent.local_areas?.[0]?.zip : null;
    const singleZipResearch=async()=>{
      if(!singleZip||!overview?.zips?.some(z=>z.zip===singleZip))return null;
      const decision=await getNationalZipDisposition(singleZip);
      if(decision?.seoRole!=="CITY_CONTENT_AND_ZIP_LOOKUP"||decision.plannedCanonicalTarget!==`/internet/${st.toLowerCase()}/${slug}`)return null;
      const result=await getMarketByZip(singleZip);
      return consolidatedZipResearch(marketData(result)?.source,singleZip,overview.city,cityContent);
    };
    const [namedAreas,existingDeepDive]=await Promise.all([getCityNamedAreaIndex(st,slug),cityContent?.residential_zip_count>1?getCityZipDeepDive(st,slug):singleZipResearch()]);
    const zipDeepDive=await extendZipResearch({existing:existingDeepDive,name:overview?.city||slug,zips:transferZips,getRaw:getRawZipResearch,existingFindings:cityContent});
    return { peerLinks, overview:scopeAreaOverview(overview,"city"), registry, cityBrands:scopeCityBrands(providerCityIndex?.cities?.[slug]?.brands || {},st,slug), ...await loadLocalShopping(overview?.zips||[],st,partnerCityEvidence), cityContent:scopeRepairedCityResearch(cityContent), namedAreas, zipDeepDive, censusGuide, citySupplement };
  } }),
  namedLocalArea: (st, citySlug, areaSlug) => ({ key: `namedArea:${st}:${citySlug}:${areaSlug}`, load: async () => {
    const [area,partnerCityEvidence,overview]=await Promise.all([getNamedLocalArea(st,citySlug,areaSlug),getPartnerCityEvidence(st,citySlug),getCityOverview(st,citySlug)]);
    const transferZips=area?await getPhase4TransferZips(st,`/internet/${st.toLowerCase()}/${citySlug}/areas/${areaSlug}`):[];
    const transferredZipResearch=area?await extendZipResearch({name:area.name,zips:transferZips,getRaw:getRawZipResearch,existingFindings:{supporting:area.zipResearch||[]}}):null;
    const peerLinks=await getMarketPeerLinks(st,`/internet/${st.toLowerCase()}/${citySlug}/areas/${areaSlug}`);
    return {area,peerLinks,overview:overview?scopeAreaOverview(overview,"city"):null,...await loadLocalShopping(neighborhoodShoppingZips(area),st,partnerCityEvidence),transferredZipResearch};
  }}),
  providerCity: (st, slug, brand) => ({ key: `providerCity:${st.toUpperCase()}:${slug}:${brand}`, load: async () => {
    const [cityIndex, brands, registry, partnerCityEvidence] = await Promise.all([getProviderCityIndexForState(st), getConsumerBrands(), getProviderRegistry(), getPartnerCityEvidence(st, slug)]);
    const record=cityIndex?.cities?.[slug]?.brands?.[brand] || null;
    const scoped=scopeProviderCityRecord(record);
    if (!scoped) return { record: null, brand: null, profile: null };
    const info = brands[brand];
    const profile = registry[record.operator_ids.find(id => registry[id])];
    const eligibleAlternativeBrandIds=Object.entries(cityIndex?.cities?.[slug]?.brands||{})
      .filter(([id,r])=>id!==brand && isProviderCityIndexEligible(scopeProviderCityRecord(r)))
      .map(([id])=>id);
    const evidence = ['xfinity','viasat'].includes(brand) ? (await loadLocalShopping(record.reported_zips||[],String(st).toUpperCase(),partnerCityEvidence)).partnerCityEvidence : partnerCityEvidence;
    return { record:scoped, brand: info || null, profile: profile || null, eligibleAlternativeBrandIds,
      partnerCityPrograms: scopePartnerCityEvidence(evidence,st,slug)[brand] || [] };
  } }),
  providerState: (brand, st) => ({ key: `providerState:${brand}:${st.toUpperCase()}`, load: async () => {
    const [record,profile] = await Promise.all([getProviderState(st,brand),getConsumerBrandProfile(brand)]);
    return {record:scopeProviderStateRecord(record,brand,st),profile:scopeSpectrumProfile(profile)};
  } }),
  providers: () => ({ key: "providers", load: async () => {
    const directory = await getJson(joinUrl(siteConfig.marketDataBaseUrl, "providers/national-directory.json"));
    return { providers: directory.providers || [] };
  } }),
  provider: (id) => ({
    key: `provider:${id}`,
    load: async () => {
      const profile = scopeSpectrumProfile(await getConsumerBrandProfile(id) || await getProvider(id));
      if (!profile) return { profile: null, markets: [], fullMarket: null };
      const [rawFull, insights, lookup] = await Promise.all([getProviderMarketZipIndex(), getProviderInsightsIndex(), getLookupIndex()]);
      const full=scopeSpectrumIndex(rawFull);
      const operatorIds = profile.sourceOperatorIds || [id];
      const zipSet = new Set(operatorIds.flatMap(op=>full.providers[op]?.zips || []));
      const stateByZip = new Map(lookup.zips.map(z=>[z.zip,z.state]));
      const states = {};
      for(const zip of zipSet){const st=stateByZip.get(zip);if(st)states[st]=(states[st]||0)+1;}
      const fullMarket = { zips:[...zipSet].sort(), states };
      const technology_zip_counts = {};
      for(const op of operatorIds)for(const [tech,count] of Object.entries(insights.providers[op]?.technology_zip_counts||{})){
        // The curated alias groups have distinct connection technology entries;
        // do not invent household totals by adding overlapping aliases.
        technology_zip_counts[tech] = Math.max(technology_zip_counts[tech]||0, count);
      }
      const providerInsight = { technology_zip_counts, nearby_networks: insights.providers[operatorIds[0]]?.nearby_networks || [] };
      const brandProfiles = (await listConsumerBrandProfiles()).map(scopeSpectrumProfile);
      const consumerComparisons = brandProfiles.filter(p => p.id !== profile.id).map(p => {
        const candidateZips = (p.sourceOperatorIds || [p.id]).flatMap(op => full.providers[op]?.zips || []);
        const sharedZips = new Set(candidateZips.filter(zip => zipSet.has(zip))).size;
        return { id:p.id, name:p.name, sharedZips };
      }).filter(c=>c.sharedZips >= 20).sort((a,b)=>b.sharedZips-a.sharedZips).slice(0,6);
      // Example rows are deliberately sampled; the full national footprint is represented
      // in fullMarket and must never be misrepresented by the 30 older profile examples.
      const providerStateManifest=await getProviderStateManifest();
      const stateGuideCodes=new Set(Object.keys(US_STATES).filter(st=>canonicalNavigation.providerState(id,st)));
      return { profile, fullMarket, providerInsight, consumerComparisons, stateGuideCodes:[...stateGuideCodes], markets: await loadMarkets(fullMarket.zips.slice(0, 18)), localCities: scopeSpectrumDirectory((await getProviderCityDirectory(id))?.cities || [],id) };
    },
  }),
  compare: (a, b) => ({
    key: `compare:${a || ""}:${b || ""}`,
    load: async () => {
      const providers = (await listConsumerBrandProfiles()).map(scopeSpectrumProfile);
      const pa = providers.find((p) => p.id === a) || null;
      const pb = providers.find((p) => p.id === b) || null;
      if (!pa || !pb || pa.id === pb.id) {
        const index = scopeSpectrumIndex(await getProviderMarketZipIndex());
        const suggestedPairs = buildApprovedComparisons(providers,index);
        return { providers, pa, pb, markets: [], sharedCount: 0, sharedStates: 0, sharedByState: {}, suggestedPairs };
      }
      const [rawIndex, lookup, insights] = await Promise.all([getProviderMarketZipIndex(), getLookupIndex(), getProviderInsightsIndex()]);
      const index=scopeSpectrumIndex(rawIndex);
      const aZips = [...new Set((pa.sourceOperatorIds || [pa.id]).flatMap(op => index.providers[op]?.zips || []))];
      const bZips = new Set((pb.sourceOperatorIds || [pb.id]).flatMap(op => index.providers[op]?.zips || []));
      const shared = aZips.filter((z) => bZips.has(z));
      const stateByZip = new Map(lookup.zips.map((z) => [z.zip, z.state]));
      const byState = new Map();
      for (const zip of shared) {
        const st = stateByZip.get(zip) || "unknown";
        if (!byState.has(st)) byState.set(st, []);
        byState.get(st).push(zip);
      }
      // Show geography-diverse, source-backed markets instead of misleading 30-ZIP
      // sample intersections. Full count includes every direct FCC network market.
      const examples = [];
      for (const list of byState.values()) if (list.length) examples.push(list[0]);
      for (const zip of shared) {
        if (examples.length >= 20) break;
        if (!examples.includes(zip)) examples.push(zip);
      }
      const mergedInsights = p => {
        const technology_zip_counts = {};
        for(const op of p.sourceOperatorIds || [p.id])for(const [tech,count] of Object.entries(insights.providers[op]?.technology_zip_counts || {}))
          technology_zip_counts[tech] = Math.max(technology_zip_counts[tech] || 0, count);
        return { technology_zip_counts };
      };
      return { providers, pa, pb, markets: await loadMarkets(examples.slice(0, 20)), sharedCount: shared.length, sharedStates: byState.size, sharedByState: Object.fromEntries([...byState].map(([state, zips]) => [state, zips.length])), providerInsights: [mergedInsights(pa), mergedInsights(pb)], suggestedPairs: [] };
    },
  }),
  research: () => ({ key: "research", load: async () => ({ articles: await listResearchArticles() }) }),
  article: (slug) => ({ key: `article:${slug}`, load: async () => ({ article: await getResearchArticle(slug) }) }),
};

export const parsePair = (pair = "") => {
  const parts = String(pair || "").split("-vs-");
  return parts.length===2 && parts.every(p=>/^[a-z0-9-]+$/.test(p)) && parts[0]!==parts[1] ? parts : [null,null];
};

/** Maps a URL path to its loader (used by the prerenderer). */
import {expansionPage} from "../content/providerExpansion.mjs";
export function loaderForPath(path) {
  const p = path.replace(/\/+$/, "") || "/";
  if([...TOOL_PATHS,...STUDY_PATHS].includes(p))return {key:`toolsStudies:${p}`,load:async()=>({path:p})};
  const expansion=expansionPage(p);
  if(expansion)return {key:`providerExpansion:${p}`,load:async()=>({expansion})};
  const geoState=p.match(/^\/internet\/([a-z]{2})(?:\/|$)/)?.[1] || p.match(/^\/providers\/[a-z0-9-]+\/([a-z]{2})$/)?.[1];
  if(geoState && !Object.hasOwn(US_STATES,geoState.toUpperCase()))return null;
  let m;
  if (LOCAL_GUIDE_PATHS.includes(p)){const [,,st,city]=p.split("/");return loaders.city(st.toUpperCase(),city);}
  if (p === "/") return loaders.home();
  if (p === "/find" || p === "/explore") return loaders.explore();
  if ((m = p.match(/^\/zip\/(\d{5})$/))) return loaders.zip(m[1]);
  if ((m = p.match(/^\/internet\/([a-z]{2})$/))) return US_STATES[m[1].toUpperCase()] ? loaders.state(m[1].toUpperCase()) : null;
  if ((m = p.match(/^\/internet\/([a-z]{2})\/([a-z0-9-]+)$/))) return loaders.city(m[1].toUpperCase(), m[2]);
  if ((m = p.match(/^\/internet\/([a-z]{2})\/([a-z0-9-]+)\/areas\/([a-z0-9-]+)$/))) return loaders.namedLocalArea(m[1].toUpperCase(), m[2], m[3]);
  if ((m = p.match(/^\/internet\/([a-z]{2})\/([a-z0-9-]+)\/([a-z0-9-]+)$/))) return loaders.providerCity(m[1].toUpperCase(), m[2], m[3]);
  if (p === "/providers") return loaders.providers();
  if ((m = p.match(/^\/providers\/([a-z0-9-]+)$/))) return loaders.provider(m[1]);
  if ((m = p.match(/^\/providers\/([a-z0-9-]+)\/([a-z]{2})$/))) return loaders.providerState(m[1],m[2]);
  if (p === "/compare") return loaders.compare(null, null);
  if ((m = p.match(/^\/compare\/(.+)$/))) {const pair=parsePair(m[1]);return pair[0]&&pair[1]?loaders.compare(...pair):null;}
  // Static information and technology guides also require real server-rendered
  // HTML. Without a loader the national SSR function returned HTTP 404.
  if (COMMERCIAL_PATHS.includes(p)) return {key:`static:${p}`,load:async()=>({})};
  if (["/technology", "/moving", "/lower-bill", "/disconnected", "/about", "/how-it-works", "/methodology", "/contact", "/privacy", "/terms"].includes(p))
    return { key: `static:${p}`, load: async () => ({}) };
  if (/^\/technology\/(?:fiber|cable|fixed-wireless|dsl|satellite)$/.test(p))
    return { key: `static:${p}`, load: async () => ({}) };
  if (p === "/research") return loaders.research();
  if ((m = p.match(/^\/research\/([a-z0-9-]+)$/))) return loaders.article(m[1]);
  return null;
}

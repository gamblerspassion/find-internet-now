/** Public data API. UI components import from here only — never from fixtures or transport. */
export { getMarketByZip, getMarketNetworks, getMarketSpeedData, loadShard, normalizeMarket, marketData, zipPrefix } from "./adapters/marketAdapter";
export { getMarketResearch } from "./adapters/researchAdapter";
export { resolveAddressToZip, searchLocations, getCityOverview, getStateOverview, getLookupIndex } from "./adapters/lookupAdapter";
export { getMapGeometry, getProviderCoverageLayer, getNeighboringMarkets, marketCamera, registerCoverageLayer, onCoverageRegistryChange } from "./adapters/geoAdapter";
export { getMarketOffers, checkAddressAvailability } from "./adapters/offerAdapter";
export { getProvider, listProviders, getProviderRegistry } from "./providers/providerRegistry";
export { listResearchArticles, getResearchArticle } from "./adapters/researchIndexAdapter";
export { setJsonFetcher } from "./client/http";
export { resourceCache } from "./client/resourceCache";

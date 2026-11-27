const env = (key: string): string => (process.env[key] as string | undefined) || "";

export const siteConfig = {
  name: "Find Internet Now",
  domain: "FindInternetNow.com",
  siteUrl: env("REACT_APP_SITE_URL"),
  seoIndexMode: env("REACT_APP_SEO_INDEX_MODE") || "staging",
  marketDataBaseUrl: env("REACT_APP_MARKET_DATA_BASE_URL") || "/data",
  marketShardPattern: env("REACT_APP_MARKET_SHARD_PATTERN") || "markets/{prefix}.json",
  speedDataBaseUrl: env("REACT_APP_SPEED_DATA_BASE_URL"),
  speedShardPattern: env("REACT_APP_SPEED_SHARD_PATTERN") || "v11/speeds/{state}/{prefix}.json.gz",
  geoDataBaseUrl: env("REACT_APP_GEO_DATA_BASE_URL"),
  commercialBaseUrl: env("REACT_APP_COMMERCIAL_BASE_URL"),
  availabilityEndpoint: env("REACT_APP_AVAILABILITY_ENDPOINT"),
  leadEndpoint: env("REACT_APP_LEAD_ENDPOINT") || "/api/internet-inquiry",
  orderRequestEndpoint: env("REACT_APP_ORDER_REQUEST_ENDPOINT") || "/api/order-request",
  geocoderEndpoint: env("REACT_APP_GEOCODER_ENDPOINT") || "/api/location-resolve",
  addressCheckUrl: env("REACT_APP_ADDRESS_CHECK_URL"),
  mapStyleUrl: env("REACT_APP_MAP_STYLE_URL") || "https://tiles.openfreemap.org/styles/positron",
  featuredProviderId: env("REACT_APP_FEATURED_PROVIDER_ID"),
  usesFixtures: env("REACT_APP_DATA_MODE") === "fixtures",
};

export const joinUrl = (base: string, path: string): string =>
  `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

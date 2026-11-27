/** Env-driven equivalent of vendor/signal-engine/config.js (SIGNAL_G2_CONFIG). */
const env = (k) => process.env[k] || "";

export function signalConfig() {
  const tilesBase = (env("REACT_APP_SIGNAL_TILES_BASE") || "/signal/assets/tiles").replace(/\/$/, "");
  const keys = ["state", "county", "place", "zcta", "h3_r4", "h3_r6", "h3_r8"];
  const tiles = tilesBase
    ? Object.fromEntries(keys
      .filter((k) => k !== "h3_r8" || env("REACT_APP_SIGNAL_ENABLE_R8") === "true")
      .map((k) => [k, `${tilesBase}/${k.startsWith("h3_") ? `h3_coverage_${k.slice(3)}` : k}.pmtiles`]))
    : {};
  return {
    // "v19-night" restores the original dark Esri satellite style; default is the light FIN vector style.
    style: env("REACT_APP_MAP_STYLE") === "light" ? (env("REACT_APP_MAP_STYLE_URL") || "https://tiles.openfreemap.org/styles/positron") : "v19-night",
    assetsBase: env("REACT_APP_SIGNAL_ASSETS_BASE") || "/signal/assets",
    tiles,
    lens: env("REACT_APP_SIGNAL_DEFAULT_LENS") || "night",
  };
}

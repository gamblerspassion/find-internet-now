import { signalEngine } from "./signalEngine";
import { maplibreEngine } from "./maplibreEngine";
import { getMapEngineOverride } from "./override.mjs";
export { setMapEngine } from "./override.mjs";

/**
 * Engine registry. Default = the existing SIGNAL G2 MapLibre 5.6.2 engine (vendor/signal-engine).
 * REACT_APP_MAP_ENGINE=basic switches to the plain MapLibre fallback. A different build of the
 * SIGNAL engine can be injected at runtime with window.FIN.setMapEngine(engine).
 */
const engine = process.env.REACT_APP_MAP_ENGINE === "basic" ? maplibreEngine : signalEngine;
export const getMapEngine = () => getMapEngineOverride() || engine;

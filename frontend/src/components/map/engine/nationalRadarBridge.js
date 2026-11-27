/* FIN bridge for the nationwide FCC/H3 V9 radar atlas.
   The script and all regional data are site-owned static assets; H3's standard
   coordinate decoder is loaded by the runtime. This is non-blocking: internet
   ordering and the existing satellite map work even if radar is unavailable.
*/
let runtimePromise;
function loadNationalRadarRuntime() {
  if (typeof window === "undefined") return Promise.reject(Error("Radar browser-only"));
  if (window.SignalNationalRadar) return Promise.resolve(window.SignalNationalRadar);
  if (!runtimePromise) {
    const root = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
    runtimePromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.src = `${root}/signal/radar/radarV9NationalRuntime.js`;
      script.onload = () => window.SignalNationalRadar ? resolve(window.SignalNationalRadar) : reject(Error("Radar runtime did not initialize"));
      script.onerror = () => reject(Error("National radar script unavailable"));
      document.head.appendChild(script);
    }).catch(err => { runtimePromise = null; throw err; });
  }
  return runtimePromise;
}
export async function connectNationalRadar(map,{isActive=()=>true}={}) {
  const runtime = await loadNationalRadarRuntime();
  if(!isActive())return null;
  return runtime.attach(map, {base:`${(process.env.PUBLIC_URL || "").replace(/\/$/, "")}/signal/radar/`,gridSize:560});
}

/** Presentation-only provider accents. Do not change network/price, logos, or geographic data. */
const COLORS = Object.freeze({
 att: ["#00a8e0","#005e92","#eaf8fd"], attfiber:["#0879cf","#073e6a","#eff8ff"],
 spectrum:["#246bce","#0b3565","#edf6ff"], xfinity:["#7545d9","#4e268a","#f6efff"],
 frontier:["#e2231a","#85371f","#fff4ed"], brightspeed:["#f6c600","#615006","#fff9dc"],
 tmobile:["#e20074","#71104f","#fff0f9"], metronet:["#00b43c","#6332a6","#f2fff3"],
 verizon:["#ee0000","#a60000","#fff4eb"], optimum:["#ff7900","#242424","#fff4e9"],
 kinetic:["#0f9c78","#22204d","#eefaf7"], centurylink:["#147650","#185238","#eaf9f0"],
 starlink:["#475569","#1e293b","#eef2f6"], googlefiber:["#1261b0","#124f91","#f2f8ff"],
 hughesnet:["#0079bd","#00518a","#eefaff"], viasat:["#19a8c8","#173f48","#eaf9f9"],
 breezeline:["#0678a3","#0f5076","#edfbff"], wow:["#5a30b7","#38246f","#f2f0ff"],
 altafiber:["#2a76c7","#174f8a","#e7f2ff"], earthlink:["#18788f","#135568","#eaf9fa"],
 });
const BASE=["#1761ae","#134677","#edf7ff"];
export function providerVisualTheme(id) { const [accent,deep,tint]=COLORS[String(id||'').toLowerCase().replace(/[^a-z0-9]/g,'')]||BASE;
 return {accent,deep,tint}; }
export function providerBrandCssVars(id){const {accent,deep,tint}=providerVisualTheme(id);return {"--fin-brand":accent,"--fin-brand-deep":deep,"--fin-brand-tint":tint};}

// Independent FIN retail presentations: accents are design tokens, not official brand manuals.
const PROFILE_SURFACES=Object.freeze({
 att:['#ffffff','#e7f7ff','#0077b6','light'], spectrum:['#05264c','#0a60ad','#409cff','dark'],
 xfinity:['#260950','#6b27ca','#b9a0ff','dark'], verizon:['#fffdf8','#fff2dc','#ffbc00','light'],
 frontier:['#fff8f8','#ffe4e8','#ff003b','light'], brightspeed:['#fff9e7','#ffeb9f','#ff8b36','light'],
 optimum:['#fffdf8','#ffeddb','#ff7900','light'], kinetic:['#f4fffb','#dcf6e8','#f7a83c','light'],
 metronet:['#f5fff5','#edddff','#7950d8','light'], altafiber:['#edf8ff','#dcedff','#3293ef','light'],
 tmobile:['#f7f3f5','#ffe5f2','#e20074','light'], starlink:['#111214','#303238','#cbd5e1','dark'],
 hughesnet:['#effaff','#d8efff','#00a2df','light'], viasat:['#eefafa','#e1f5df','#b4d930','light'],
});
export function providerProfilePresentation(id){const key=String(id||'').toLowerCase();const [surface,end,secondary,mode]=PROFILE_SURFACES[key]||['#f4f8fc','#e5eff9','#1761ae','light'];return {mode,style:{...providerBrandCssVars(key),'--fin-profile-surface':surface,'--fin-profile-end':end,'--fin-profile-secondary':secondary,'--fin-profile-ink':mode==='dark'?'#ffffff':'#111827','--fin-profile-muted':mode==='dark'?'#e2e8f0':'#475569'}};}

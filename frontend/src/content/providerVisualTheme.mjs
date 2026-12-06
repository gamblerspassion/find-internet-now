/** Presentation-only provider accents. Do not change network/price, logos, or geographic data. */
const COLORS = Object.freeze({
 att: ["#00a8e0","#005e92","#eaf8fd"], attfiber:["#0879cf","#073e6a","#eff8ff"],
 spectrum:["#246bce","#0b3565","#edf6ff"], xfinity:["#7545d9","#4e268a","#f6efff"],
 frontier:["#e2231a","#85371f","#fff4ed"], brightspeed:["#f6c600","#615006","#fff9dc"],
 tmobile:["#e20074","#71104f","#fff0f9"], metronet:["#d60069","#bd005c","#fff0f7"],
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

// A dark editorial stage unifies the national profiles without changing the
// provider brand accents or the approved local map color/geometry.
const PROFILE_SURFACES=Object.freeze({
 att:['#071c30','#123f56','#39bdf1'], spectrum:['#071b35','#0d396b','#409cff'],
 xfinity:['#180e30','#3f226c','#b9a0ff'], verizon:['#1c111a','#481b22','#ff686b'],
 frontier:['#220e19','#55172c','#ff6a79'], brightspeed:['#1b201e','#3d3d1b','#f6c600'],
 optimum:['#1c1920','#4a2b21','#ff9952'], kinetic:['#111a30','#203d43','#47d4ad'],
 metronet:['#1b1720','#382436','#ff83bd'], altafiber:['#0b1c32','#18426a','#69b7ff'],
 tmobile:['#241126','#4d1941','#ff70b4'], starlink:['#111214','#303238','#cbd5e1'],
 hughesnet:['#071c31','#154265','#39c5f4'], viasat:['#10252b','#244649','#b4d930'],
});
export function providerProfilePresentation(id){
 const key=String(id||'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const [surface,end,secondary]=PROFILE_SURFACES[key]||['#0b192b','#163e4b','#61e4c3'];
 return {mode:'dark',style:{...providerBrandCssVars(key),'--fin-profile-surface':surface,'--fin-profile-end':end,'--fin-profile-secondary':secondary,'--fin-profile-ink':'#ffffff','--fin-profile-muted':'#e2e8f0'}};
}

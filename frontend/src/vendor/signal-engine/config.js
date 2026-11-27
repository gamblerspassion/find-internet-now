// Shared public map configuration for Internet 4 ALL Astro routes and staging.
// Can override window.SIGNAL_TILES_BASE with a certified R2 range/CORS tile origin.
window.SIGNAL_G2_CONFIG={
 style:window.SIGNAL_MAPLIBRE_STYLE||'v19-night',
 assetsBase:'./assets/',productBase:'./data/signal/markets/',
 tiles:(()=>{const base=String(window.SIGNAL_TILES_BASE||'./assets/tiles').replace(/\/$/,'');
   return Object.fromEntries(['state','county','place','zcta','h3_r4','h3_r6','h3_r8']
    .filter(k=>k!=='h3_r8'||Boolean(window.SIGNAL_TILES_BASE))
    .map(k=>[k,base+'/'+(k.startsWith('h3_')?'h3_coverage_'+k.slice(3):k)+'.pmtiles']));})(),
 offers:[],activeAgreements:{} // Actual saleability only after approved contracts + route are supplied.
};

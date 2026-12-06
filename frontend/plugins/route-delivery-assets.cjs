/** Build-only plugin. Embed the exact hashed assets of each lazy route group
 * in an inert template marker. Only the selected route is delivered by SSR. */
const GROUPS=['toolsStudies','providerExpansion','home','zip','area','neighborhood','providerCity','providerState','provider','compare','research','static','explore','intent'];
class RouteDeliveryAssetsPlugin {
 apply(compiler){compiler.hooks.thisCompilation.tap('RouteDeliveryAssets',compilation=>{
  compilation.hooks.processAssets.tap({name:'RouteDeliveryAssets',stage:compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT},()=>{
   const asset=compilation.getAsset('index.html');if(!asset)return;
   const html=String(asset.source.source());
   const base=compilation.outputOptions.publicPath;
   // Only accept root-relative local assets; unsupported custom bases keep normal dynamic imports.
   if(typeof base!=='string'||!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base))return;
   const groups={};
   for(const group of GROUPS){const g=compilation.namedChunkGroups.get('fin-route-'+group);if(!g)continue;
    groups[group]=[...new Set(g.getFiles().filter(f=>/^static\/(?:js|css)\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(f)&&compilation.getAsset(f)).map(f=>base+f))];}
   if(process.env.FIN_PERFORMANCE_STATS_FILE){const fs=require('node:fs');fs.writeFileSync(process.env.FIN_PERFORMANCE_STATS_FILE,JSON.stringify(compilation.getStats().toJson({all:false,assets:true,chunks:true,chunkModules:true,modules:true,ids:true,chunkGroups:true,reasons:true,providedExports:true,usedExports:true})));}
   const home=require('./home-critical-css.cjs').homeStyleAsset(compilation,html,base);
   if(home)console.log('FIN homepage CSS:',JSON.stringify(home));
   const marker='<!--FIN_ROUTE_ASSETS:'+JSON.stringify(groups)+'-->'+(home?'<!--FIN_HOME_CSS:'+JSON.stringify(home)+'-->':'');
   compilation.updateAsset('index.html',new compiler.webpack.sources.RawSource(html.replace(/<\/head>/i,()=>marker+'</head>')));
  });
 });}
}
module.exports=RouteDeliveryAssetsPlugin;

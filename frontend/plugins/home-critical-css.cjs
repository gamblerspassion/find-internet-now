const postcss=require('postcss');
const crypto=require('node:crypto');
// Only rules whose EVERY selector starts with an explicit secondary-page root
// are eligible. Shared styles, utilities, responsive rules and modal styling
// remain in the homepage sheet. The original full CSS asset is never edited.
const secondaryRoot=/^\.(?:fin-area-hero|fin-provider-hero|fin-provider-city-hero|fin-provider-state-hero|fin-city-shopping-hero|fin-provider-profile-hero|fin-provider-buy-first|fin-provider-sales-hero|fin-results-ui|fin-local-research-flow|fin-comparison-brand)(?=[\s.#:[>+~]|$)/;
function homeStylesheet(css){
 const root=postcss.parse(css);
 let removed=0;
 root.walkRules(rule=>{
   if(rule.parent?.type==='atrule'&&!['media','supports','layer','container'].includes(rule.parent.name))return;
   if(rule.selectors.length&&rule.selectors.every(s=>secondaryRoot.test(s.trim()))){rule.remove();removed++;}
 });
 return {css:root.toString(),removed};
}
function homeStyleAsset(compilation,html,base){
 const matches=[...html.matchAll(/<link\b[^>]*href="([^"]+\/static\/css\/main\.[a-f0-9]+\.css)"[^>]*>/gi)];
 // CRA's public root is normally "/"; accept exactly one known local main CSS.
 const fallback=[...html.matchAll(/<link\b[^>]*href="(\/static\/css\/main\.[a-f0-9]+\.css)"[^>]*>/gi)];
 const links=matches.length?matches:fallback;
 if(links.length!==1)return null;
 const full=links[0][1];
 if(!full.startsWith(base))return null;
 const asset=compilation.getAsset(full.slice(base.length));
 if(!asset)return null;
 const original=String(asset.source.source()),result=homeStylesheet(original);
 if(!result.removed||result.css.length>=original.length)return null;
 const digest=crypto.createHash('sha256').update(result.css).digest('hex').slice(0,16);
 const name='static/css/fin-home.'+digest+'.css';
 compilation.emitAsset(name,new compilation.compiler.webpack.sources.RawSource(result.css));
 return {full,home:base+name,removed:result.removed,originalBytes:Buffer.byteLength(original),homeBytes:Buffer.byteLength(result.css)};
}
module.exports={homeStylesheet,homeStyleAsset};

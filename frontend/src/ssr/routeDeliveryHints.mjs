/** Extract the build's route-specific assets; never guess filenames or preload other families. */
export function applyRouteDeliveryHints(template,group){
 let homePair;
 template=template.replace(/<!--FIN_HOME_CSS:([\s\S]*?)-->/g,(_,json)=>{
  if(group!=='home')return '';
  let pair;try{pair=JSON.parse(json);}catch{return '';}
  const local=/^\/(?:[A-Za-z0-9_-]+\/)*static\/css\/[A-Za-z0-9_.-]+\.css$/;
  if(!pair||!local.test(pair.full)||!local.test(pair.home)||pair.full===pair.home)return '';
  // Store a validated pair for substitution after removing the inert marker.
  homePair=pair;return '';
 });
 if(homePair){
  const {full,home}=homePair;
  template=template.replace(/<link\b[^>]*>/gi,tag=>tag.includes('href="'+full+'"')&&/\brel="stylesheet"/i.test(tag)?tag.replace('href="'+full+'"','href="'+home+'" data-fin-full-css="'+full+'"'):tag);
 }
 return template.replace(/<!--FIN_ROUTE_ASSETS:([\s\S]*?)-->/g,(_,json)=>{
  if(!group)return '';
  let files;try{files=JSON.parse(json)[group];}catch{return '';}
  if(!Array.isArray(files))return '';
  return [...new Set(files)].filter(f=>typeof f==='string'&&/^\/(?:[A-Za-z0-9_-]+\/)*static\/(?:js|css)\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(f)&&!template.includes(`href="${f}"`)&&!template.includes(`src="${f}"`)).map(f=>f.endsWith('.css')?`<link rel="stylesheet" href="${f}">`:`<link rel="preload" as="script" href="${f}">`).join('');
 });
}

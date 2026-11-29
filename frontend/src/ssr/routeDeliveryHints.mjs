/** Extract the build's route-specific assets; never guess filenames or preload other families. */
export function applyRouteDeliveryHints(template,group){
 return template.replace(/<!--FIN_ROUTE_ASSETS:([\s\S]*?)-->/g,(_,json)=>{
  if(!group)return '';
  let files;try{files=JSON.parse(json)[group];}catch{return '';}
  if(!Array.isArray(files))return '';
  return [...new Set(files)].filter(f=>typeof f==='string'&&/^\/(?:[A-Za-z0-9_-]+\/)*static\/(?:js|css)\/[A-Za-z0-9_.-]+\.(?:js|css)$/.test(f)&&!template.includes(`href="${f}"`)&&!template.includes(`src="${f}"`)).map(f=>f.endsWith('.css')?`<link rel="stylesheet" href="${f}">`:`<link rel="preload" as="script" href="${f}">`).join('');
 });
}

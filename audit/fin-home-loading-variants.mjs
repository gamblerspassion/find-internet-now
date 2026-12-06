/** Isolated delivery experiment. Does not change React markup, asset bytes or production routing. */
import fs from 'node:fs';
import path from 'node:path';
export const variants=['baseline','priority','fonts','css','combined'];
function readCss(build,href){
 if(!/^\/static\/(?:css|fonts)\/[A-Za-z0-9_.-]+\.css$/.test(href))throw Error('Unexpected stylesheet '+href);
 const css=fs.readFileSync(path.join(build,href.slice(1)),'utf8');
 if(/<\/style|@import\b/i.test(css))throw Error('Cannot safely inline '+href);
 for(const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi)){
  if(!/^(?:\/(?!\/)|https?:\/\/|data:|#)/i.test(match[2].trim()))throw Error('Relative CSS URL: '+href);
 }
 return css;
}
export function homeLoadingVariant(html,variant,build){
 if(!variants.includes(variant))throw Error('Unknown delivery variant '+variant);
 if(variant==='baseline')return html;
 const hero=[];
 let result=html.replace(/<link\b[^>]*>/gi,tag=>{
  if(/\brel="preload"/i.test(tag)&&/\bas="image"/i.test(tag)&&tag.includes('national-network-hero')){hero.push(tag);return '';}
  return tag;
 });
 if(hero.length!==2)throw Error('Expected exact mobile and desktop hero hints');
 // Put existing responsive preloads before any competing assets.
 result=result.replace(/<meta\b[^>]*name="viewport"[^>]*>/i,tag=>tag+hero.join(''));
 if(!result.includes(hero[0]))throw Error('Viewport insertion anchor missing');
 if(variant==='priority'||variant==='combined'){
  // Preserve eager main script and route preloads; only lower optional preload scheduling priority.
  result=result.replace(/<link\b[^>]*>/gi,tag=>/\brel="preload"/i.test(tag)&&/\bas="script"/i.test(tag)?tag.replace(/>$/, ' fetchpriority="low">'):tag);
 }
 if(['fonts','css','combined'].includes(variant)){
  result=result.replace(/<link\b[^>]*>/gi,tag=>{
   if(!/\brel="stylesheet"/i.test(tag))return tag;
   const href=tag.match(/\bhref="([^"]+)"/i)?.[1];
   if(!href)return tag;
   const isFont=href.startsWith('/static/fonts/');
   const isPage=href.startsWith('/static/css/');
   if(!(isFont&&['fonts','combined'].includes(variant)||isPage&&['css','combined'].includes(variant)))return tag;
   // data-href keeps webpack's async CSS loader from duplicating the same sheet.
   // Full, unchanged stylesheet stays in the document during SPA navigation.
   return '<style data-href="'+href+'" data-fin-loading-pilot="'+variant+'">'+readCss(build,href)+'</style>';
  });
 }
 return result;
}

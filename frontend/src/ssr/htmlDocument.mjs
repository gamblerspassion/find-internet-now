import {homeHeroMobile,homeHeroDesktop} from "../content/homeHeroImages.mjs";
import {ROUTE_PRELOAD_ID,serializeRoutePreload} from '../data/client/routePreload.mjs';
import {applyRouteDeliveryHints} from './routeDeliveryHints.mjs';
/** Shared HTML assembly for both static prerender and on-demand SSR.
 * Page content comes from the existing React render, never a crawler-only template.
 */
const escapeAttribute = (value = '') => String(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const attr = (tag, name) => tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,'i'))?.slice(1).find(v=>v!==undefined)?.toLowerCase();
export function renderHtmlDocument(template, {html, head, preload, routeGroup}) {
  template=applyRouteDeliveryHints(template,routeGroup);
  if(typeof html!=='string'||!html.trim()||!head?.title?.trim()||!head?.description?.trim()) throw new Error('Incomplete server-rendered page');
  const root=/<div\s+id=(?:"root"|'root')\s*>\s*<\/div>/i;
  const title=/<title\b[^>]*>[\s\S]*?<\/title>/gi;
  if(!root.test(template)||!/<\/head\s*>/i.test(template))throw new Error('Invalid browser HTML template');
  const safe=escapeAttribute;
  const tags=[`<title>${safe(head.title)}</title>`,`<meta name="description" content="${safe(head.description)}">`,head.canonical?`<link rel="canonical" href="${safe(head.canonical)}">`:'',`<meta property="og:title" content="${safe(head.title)}">`,`<meta property="og:description" content="${safe(head.description)}">`,head.canonical?`<meta property="og:url" content="${safe(head.canonical)}">`:'',`<meta name="robots" content="${head.noindex!==false?'noindex,nofollow':'index,follow'}">`].join('');
  // Strip only managed metadata in the head, including alternate attribute order.
  // Callback replacements are deliberate: prices and source text can contain $&, $`, $'.
  const document=template.replace(/<head\b[^>]*>[\s\S]*?<\/head\s*>/i,section=>section.replace(title,'').replace(/<meta\b[^>]*>/gi,tag=>['description','robots'].includes(attr(tag,'name'))||['og:title','og:description','og:url'].includes(attr(tag,'property'))?'':tag).replace(/<link\b[^>]*>/gi,tag=>attr(tag,'rel')==='canonical'?'':tag).replace(/<\/head\s*>/i,()=>tags+'</head>'));
  // Hints follow rendered content, not a user-agent or an indexability decision.
  // Omit href on responsive preloads so older browsers do not fetch a mismatched fallback.
  const mapHints=html.includes('fin-static-shopping-map')||html.includes('data-testid="explore-map"')||html.includes('data-testid="find-map"')
    ? '<link rel="preconnect" href="https://server.arcgisonline.com"><link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>':'';
  const heroHints=html.includes('data-testid="home-static-map-image"')
    ? [homeHeroMobile,homeHeroDesktop].map(i=>`<link rel="preload" as="image" media="${safe(i.media)}" imagesrcset="${safe(i.srcSet)}" imagesizes="${safe(i.sizes)}" fetchpriority="high">`).join(''):'';
  const withHints=document.replace(/<\/head\s*>/i,()=>mapHints+heroHints+'</head>');
  const data=serializeRoutePreload(preload);
  return withHints.replace(root,()=>`<div id="root">${html}</div><script id="${ROUTE_PRELOAD_ID}" type="application/json">${data}</script>`);
}

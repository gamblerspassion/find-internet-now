import {createHash} from 'node:crypto';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
import {renderedContentInventory} from './html-crawl-contract.mjs';
const normalized=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
export function pageSeoSignals(html,head={}){
 const inv=renderedContentInventory(html),main=html.match(/<main\b[^>]*>[\s\S]*?<\/main\s*>/i)?.[0],headings=main?renderedContentInventory(main).headings:inv.headings;const skipped=[];
 for(let i=1;i<headings.length;i++)if(headings[i].level>headings[i-1].level+1)skipped.push(headings[i].text);
 const invalidLinks=[...inv.links].filter(l=>l.startsWith('/')&&!l.startsWith('//')).filter(l=>!validPublicPagePath(l.split(/[?#]/)[0]||'/'));
 return {title:normalized(head.title),description:normalized(head.description),canonical:head.canonical,mainHash:inv.mainText?createHash('sha256').update(normalized(inv.mainText)).digest('hex'):null,h1:headings.find(h=>h.level===1)?.text||'',headingSkips:skipped,invalidLinkPaths:invalidLinks};
}
export function cohortSeoSignals(rows){
 const duplicates=key=>{const m=new Map();for(const r of rows){const v=r.seo?.[key];if(!v)continue;if(!m.has(v))m.set(v,[]);m.get(v).push(r.route);}return [...m.values()].filter(x=>x.length>1);};
 return {duplicateTitles:duplicates('title'),duplicateDescriptions:duplicates('description'),duplicateMainContent:duplicates('mainHash'),duplicateCanonicals:duplicates('canonical'),headingSkipRoutes:rows.filter(r=>r.seo?.headingSkips.length).map(r=>({route:r.route,headings:r.seo.headingSkips})),invalidLinkRoutes:rows.filter(r=>r.seo?.invalidLinkPaths.length).map(r=>({route:r.route,links:r.seo.invalidLinkPaths}))};
}

import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const publicDir=fileURLToPath(new URL('../public/',import.meta.url));
export function validLocalDownload(link){
 const p=link.split(/[?#]/)[0];
 if(!/^\/data\/research\/datasets\/[a-zA-Z0-9._/-]+\.(?:csv|json|zip|gz)$/i.test(p)||p.split('/').some(x=>x==='..'||x==='.'))return false;
 const f=path.resolve(publicDir,'.'+p);try{return fs.statSync(f).isFile()&&fs.realpathSync(f).startsWith(fs.realpathSync(publicDir)+path.sep);}catch{return false;}
}
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
import {renderedContentInventory} from './html-crawl-contract.mjs';
const normalized=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
export function pageSeoSignals(html,head={}){
 const inv=renderedContentInventory(html),main=html.match(/<main\b[^>]*>[\s\S]*?<\/main\s*>/i)?.[0],headings=main?renderedContentInventory(main).headings:inv.headings;const skipped=[];
 for(let i=1;i<headings.length;i++)if(headings[i].level>headings[i-1].level+1)skipped.push(headings[i].text);
 const internalLinks=[...inv.links].filter(l=>l.startsWith('/')&&!l.startsWith('//'));
 const validMarketSource=link=>{if(!/^\/data\/markets\/\d{3}\.json$/.test(link))return false;const file=path.resolve(publicDir,'.'+link);try{return fs.statSync(file).isFile()&&fs.realpathSync(file).startsWith(fs.realpathSync(publicDir)+path.sep);}catch{return false;}};
 const invalidLinks=internalLinks.filter(l=>!validPublicPagePath(l.split(/[?#]/)[0]||'/')&&!validLocalDownload(l)&&!validMarketSource(l));
 const internalPageLinks=[...new Set(internalLinks.map(l=>(l.split(/[?#]/)[0]||'/').replace(/\/+$/,'')||'/').filter(validPublicPagePath))];
 return {title:normalized(head.title),description:normalized(head.description),canonical:head.canonical,mainHash:inv.mainText?createHash('sha256').update(normalized(inv.mainText)).digest('hex'):null,h1:headings.find(h=>h.level===1)?.text||'',headingSkips:skipped,invalidLinkPaths:invalidLinks,internalPageLinks};
}
export function cohortSeoSignals(rows){
 const duplicates=key=>{const m=new Map();for(const r of rows){const v=r.seo?.[key];if(!v)continue;if(!m.has(v))m.set(v,[]);m.get(v).push(r.route);}return [...m.values()].filter(x=>x.length>1);};
 return {duplicateTitles:duplicates('title'),duplicateDescriptions:duplicates('description'),duplicateMainContent:duplicates('mainHash'),duplicateCanonicals:duplicates('canonical'),headingSkipRoutes:rows.filter(r=>r.seo?.headingSkips.length).map(r=>({route:r.route,headings:r.seo.headingSkips})),invalidLinkRoutes:rows.filter(r=>r.seo?.invalidLinkPaths.length).map(r=>({route:r.route,links:r.seo.invalidLinkPaths}))};
}

/** Resolve each distinct rendered internal page destination once. Syntax alone is not proof of existence. */
export async function verifyRenderedDestinations(rows,resolve){
 const sources=new Map();for(const r of rows)for(const p of r.seo?.internalPageLinks||[]){if(!sources.has(p))sources.set(p,{count:0,examples:[]});const v=sources.get(p);v.count++;if(v.examples.length<5)v.examples.push(r.route);}
 const failures=[];for(const [p,source] of sources){try{if(!await resolve(p))failures.push({path:p,...source,error:'No source record'});}catch(e){failures.push({path:p,...source,error:String(e?.message||e).slice(0,200)});}}
 return {uniqueDestinations:sources.size,passed:sources.size-failures.length,failures};
}

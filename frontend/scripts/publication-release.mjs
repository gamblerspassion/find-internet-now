import {createHash} from 'node:crypto';
import {publicationReady,canonicalPath,canonicalOrigin} from '../src/seo/publicationPolicy.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
export const shortlistHash=paths=>createHash('sha256').update(paths.join('\n')+'\n').digest('hex');
export function validateRelease(approval,origin,shortlist){
 if(!publicationReady(approval,origin))throw new Error('Public SEO blocked: release approval is absent.');
 if(!Array.isArray(shortlist)||new Set(shortlist).size!==shortlist.length||shortlist.some(p=>canonicalPath(p)!==p||!validPublicPagePath(p)))throw new Error('Public SEO blocked: invalid source shortlist.');
 const allowed=new Set(shortlist),paths=approval.approvedPaths;
 if(approval.sourceShortlistSha256!==shortlistHash(shortlist)||new Set(paths).size!==paths.length||paths.some(p=>canonicalPath(p)!==p||!allowed.has(p)))throw new Error('Public SEO blocked: approval does not match the reviewed candidate shortlist.');
 return {origin:canonicalOrigin(origin),paths:[...paths],approvedTotal:paths.length};
}
export function releaseCrawlerFiles(release){
 if(!release)return {'robots.txt':'User-agent: *\nDisallow: /\n'};
 const {paths}=release,origin=canonicalOrigin(release.origin);
 if(!origin||!Array.isArray(paths)||!paths.length)throw new Error('Invalid sitemap release size or origin');
 if(new Set(paths).size!==paths.length||paths.some(p=>canonicalPath(p)!==p))throw new Error('Invalid, duplicate or missing canonical sitemap route');
 const header='<?xml version="1.0" encoding="UTF-8"?>\n';
 const urlset=rows=>header+'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+rows.map(p=>`<url><loc>${origin}${p}</loc></url>`).join('\n')+'\n</urlset>\n';
 const files={'robots.txt':`User-agent: *\nAllow: /\nDisallow: /api/order-request\nDisallow: /api/internet-inquiry\nDisallow: /api/speed-measurement\nDisallow: /.netlify/functions/order-request\nDisallow: /.netlify/functions/internet-inquiry\nDisallow: /.netlify/functions/speed-measurement\nSitemap: ${origin}/sitemap.xml\n`};
 if(release.familyPaths){
  const selected=new Set(paths),seen=new Set(),names=[];
  for(const [family,all] of Object.entries(release.familyPaths)){
   if(!/^[a-z_]+$/.test(family))throw new Error('Invalid sitemap family');
   const rows=all.filter(p=>selected.has(p));
   for(const p of rows){if(seen.has(p))throw new Error('Duplicate sitemap family route');seen.add(p);}
   for(let i=0;i<rows.length;i+=25000){const suffix=rows.length>25000?`-${String(i/25000+1).padStart(3,'0')}`:'';const name=`sitemap-${family.replaceAll('_','-')}${suffix}.xml`;names.push(name);files[name]=urlset(rows.slice(i,i+25000));}
  }
  if(seen.size!==selected.size)throw new Error('Approved routes missing from sitemap families');
  files['sitemap.xml']=header+'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+names.map(n=>`<sitemap><loc>${origin}/${n}</loc></sitemap>`).join('\n')+'\n</sitemapindex>\n';
 }
 else if(paths.length<=50000)files['sitemap.xml']=urlset(paths);
 else {
  const names=[];
  for(let i=0;i<paths.length;i+=25000){const name=`sitemap-${String(names.length+1).padStart(3,'0')}.xml`;names.push(name);files[name]=urlset(paths.slice(i,i+25000));}
  files['sitemap.xml']=header+'<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+names.map(n=>`<sitemap><loc>${origin}/${n}</loc></sitemap>`).join('\n')+'\n</sitemapindex>\n';
 }
 return files;
}

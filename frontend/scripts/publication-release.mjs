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
 // Preserve two balanced standalone sitemaps as the source inventory grows.
 // Each sitemap must stay below the protocol's 50,000-URL maximum.
 const batches=Math.max(2,Math.ceil(paths.length/50000));
 const size=Math.ceil(paths.length/batches);
 const parts=paths.length>28000&&paths.length<=78000?[paths.slice(0,28000),paths.slice(28000)]:Array.from({length:Math.ceil(paths.length/size)},(_,i)=>paths.slice(i*size,(i+1)*size));
 const names=parts.map((_,i)=>`sitemap-${i+1}.xml`);
 const files={'robots.txt':`User-agent: *
Allow: /
Disallow: /api/order-request
Disallow: /api/internet-inquiry
Disallow: /api/speed-measurement
Disallow: /.netlify/functions/order-request
Disallow: /.netlify/functions/internet-inquiry
Disallow: /.netlify/functions/speed-measurement
${names.map(name=>`Sitemap: ${origin}/${name}`).join('\n')}
`};
 for(let i=0;i<parts.length;i++){
  const xml=urlset(parts[i]);
  if(parts[i].length>50000||Buffer.byteLength(xml,'utf8')>50*1024*1024)throw new Error('Sitemap exceeds search engine limits: '+names[i]);
  files[names[i]]=xml;
 }
 // No sitemap.xml index or legacy category sitemap files are emitted.
 return files;
}

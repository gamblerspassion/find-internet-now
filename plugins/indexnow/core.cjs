const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const hash=s=>createHash('sha256').update(s).digest('hex');
const decode=s=>s.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"})[x]??String.fromCodePoint(x[2]==='x'?parseInt(x.slice(3,-1),16):Number(x.slice(2,-1))));
const field=(s,k)=>{const m=s.match(new RegExp('<'+k+'\\b[^>]*>([\\s\\S]*?)</'+k+'>','i'));return m?decode(m[1].trim()):''};
function canonical(s,origin){const u=new URL(s);if(u.origin!==origin||u.username||u.password||u.search||u.hash)throw Error('Unexpected sitemap URL: '+s);return u.href}
function safePath(root,url){const p=path.resolve(root,'.'+decodeURIComponent(new URL(url).pathname));if(p!==root&&!p.startsWith(root+path.sep))throw Error('Unsafe path');return p}
function collect(root,origin,manual={},dynamicRevision=''){
 root=path.resolve(root);const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');
 const roots=[...robots.matchAll(/^\s*Sitemap:\s*(\S+)\s*$/gim)].map(m=>canonical(m[1],origin));
 if(!roots.length)throw Error('No public sitemap in robots.txt');
 const seen=new Set(),rows=new Map();
 function visit(url){if(seen.has(url))return;seen.add(url);const xml=fs.readFileSync(safePath(root,url),'utf8');
  if(/<sitemapindex\b/i.test(xml)){const parts=[...xml.matchAll(/<sitemap\b[^>]*>([\s\S]*?)<\/sitemap>/gi)];if(!parts.length)throw Error('Empty sitemap index');for(const m of parts)visit(canonical(field(m[1],'loc'),origin));return}
  if(!/<urlset\b/i.test(xml))throw Error('Invalid sitemap XML '+url);
  for(const m of xml.matchAll(/<url\b[^>]*>([\s\S]*?)<\/url>/gi)){
   const loc=canonical(field(m[1],'loc'),origin);if(rows.has(loc))throw Error('Duplicate canonical '+loc);
   const p=safePath(root,loc), candidates=[path.join(p,'index.html'),p+'.html',p];
   const htmlFile=candidates.find(x=>fs.existsSync(x)&&fs.statSync(x).isFile());
   let digest='';
   if(htmlFile){const html=fs.readFileSync(htmlFile,'utf8');
    // Ignore asset hashes and non-content script/style changes. SPA shells are not actual documents.
    if(/<h1(?:\s|>)/i.test(html)){
     const stable=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/type\s*=\s*['"]application\/ld\+json['"]/i.test(tag)?tag:'').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<link\b[^>]*>/gi,tag=>/rel\s*=\s*['"]canonical['"]/i.test(tag)?tag:'').replace(/\s+/g,' ');
     digest=hash(stable)
    }
   }
   const lastmod=field(m[1],'lastmod');const explicit=manual[loc]??manual[new URL(loc).pathname]??'';
   const revision=typeof dynamicRevision==='string'?dynamicRevision:dynamicRevision[new URL(loc).pathname];
   if(!digest&&(!revision||!/^[a-f0-9]{64}$/.test(revision)))throw Error('Missing indexable static HTML or route revision: '+loc);
   rows.set(loc,hash(JSON.stringify([digest||revision,lastmod,explicit])));
  }
 }
 for(const u of roots)visit(u);if(!rows.size)throw Error('No indexable sitemap URLs');
 return Object.fromEntries([...rows.entries()].sort((a,b)=>a[0].localeCompare(b[0])));
}
function diff(old,now){return [...new Set([...Object.keys(now).filter(k=>old[k]!==now[k]),...Object.keys(old).filter(k=>!(k in now))])]}
function batches(list,n=10000){return Array.from({length:Math.ceil(list.length/n)},(_,i)=>list.slice(i*n,(i+1)*n))}
module.exports={collect,diff,batches,hash};

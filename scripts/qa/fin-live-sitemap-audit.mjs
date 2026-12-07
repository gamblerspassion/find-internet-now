/** Read-only live FIN crawler audit; no POST, no site or Netlify changes. */
const base='https://findinternetnow.com';
const paths=['/robots.txt','/sitemap.xml','/sitemap-index.xml',
 '/sitemap-zip.xml','/sitemap-city.xml','/sitemap-neighborhood.xml',
 '/sitemap-provider.xml','/sitemap-provider-city.xml',
 '/','/zip/45240','/internet/oh/cincinnati'];
const results=[];
for(const path of paths){
 try {
  const r=await fetch(base+path,{redirect:'follow',headers:{'User-Agent':'FIN-Sitemap-Audit/1.0'},signal:AbortSignal.timeout(15000)});
  const body=await r.text(), lower=body.toLowerCase();
  const lines=body.split(String.fromCharCode(10)).map(s=>s.trim());
  const head=lower.slice(0,700);
  const xml=head.includes('<urlset')||head.includes('<sitemapindex')||head.includes('<?xml');
  const isPage=path==='/'||path.startsWith('/zip/')||path.startsWith('/internet/');
  results.push({
   path,status:r.status,finalUrl:r.url,contentType:r.headers.get('content-type')||'',
   bytes:Buffer.byteLength(body),
   isXml:xml,
   indexEntries:body.split('<sitemap>').length-1,
   urlEntries:body.split('<url>').length-1,
   ...(path==='/robots.txt'?{
    robotsDisallowAll:lines.includes('Disallow: /'),
    robotsSitemapLines:lines.filter(l=>l.toLowerCase().startsWith('sitemap:')).slice(0,5),
    robotsDirectives:lines.slice(0,18)
   }:{}),
   ...(isPage?{
    hasRobotsNoindex:lower.includes('noindex'),
    hasCanonical:lower.includes('rel="canonical"')||lower.includes("rel='canonical'"),
    hasTitle:lower.includes('<title>')
   }:{}),
   preview:body.slice(0,160).split(String.fromCharCode(10)).join(' ')
  });
 }catch(e){results.push({path,error:String(e.name)+': '+String(e.message).slice(0,100)});}
}
console.log('FIN_LIVE_CRAWLER_AUDIT_JSON_BEGIN');
console.log(JSON.stringify({examinedAt:new Date().toISOString(),base,results},null,2));
console.log('FIN_LIVE_CRAWLER_AUDIT_JSON_END');

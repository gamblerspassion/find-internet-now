/** Read-only live FIN crawler audit. Never sends a service request or changes Netlify. */
const base='https://findinternetnow.com';
const paths=['/robots.txt','/sitemap.xml','/sitemap-index.xml','/sitemap-zip.xml','/sitemap-city.xml','/sitemap-provider.xml','/sitemap-provider-city.xml','/','/zip/45240','/internet/oh/cincinnati'];
const results=[];
for(const path of paths){
 try {
  const response=await fetch(base+path,{redirect:'follow',headers:{'User-Agent':'FIN-Sitemap-Audit/1.0'},signal:AbortSignal.timeout(15000)});
  const body=await response.text(),ct=response.headers.get('content-type')||'';
  const indexEntries=(body.match(/<sitemap>/g)||[]).length,urlEntries=(body.match(/<url>/g)||[]).length;
  const robots=path==='/robots.txt'?{disallowAll:/^\\s*Disallow:\\s*\\/\\s*$/mi.test(body),sitemapDirective:(body.match(/^\\s*Sitemap:.*$/gmi)||[]).slice(0,3)}:undefined;
  const html=path==='/'||path.startsWith('/zip/')||path.startsWith('/internet/')?{
   hasNoindex:/<meta[^>]+(?:name=["']robots["'][^>]+content=["'][^"']*noindex|content=["'][^"']*noindex[^>]+name=["']robots["'])/i.test(body),
   canonical:(body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i)||[])[1]||null,
   title:(body.match(/<title>([^<]*)<\\/title>/i)||[])[1]||null
  }:undefined;
  results.push({path,status:response.status,finalUrl:response.url,contentType:ct,bytes:Buffer.byteLength(body),
   isXml:/<\\?xml|<urlset|<sitemapindex/.test(body.slice(0,500)),indexEntries,urlEntries,robots,html,
   preview:body.slice(0,160).replace(/\\s+/g,' ')});
 }catch(e){results.push({path,error:e.name+': '+String(e.message).slice(0,100)});}
}
console.log('FIN_LIVE_CRAWLER_AUDIT_JSON_BEGIN');
console.log(JSON.stringify({examinedAt:new Date().toISOString(),base,results},null,2));
console.log('FIN_LIVE_CRAWLER_AUDIT_JSON_END');

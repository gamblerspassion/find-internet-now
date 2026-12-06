/** Public, read-only data from an immutable Find Internet Now release in R2.
 * FIN_SITE_R2 R2 bucket binding and FIN_SITE_RELEASE_PREFIX (nonsecret) required.
 * Expected key: site/fin-data/releases/<release>/data/markets/770.json.
 * Objects contain gzip JSON, served at .json URLs with standard gzip encoding.
 */
const ALLOWED = /^\/data\/(?:national-city-first\/(?:national-release|state-city-directories\/[A-Z]{2}|zip-route-decisions\/\d{3}|zip-content-transfers\/[A-Z]{2}|verified-neighborhood-zip-context\/[A-Z]{2})|release-identity|local-shopping\/[A-Z]{2}|markets\/\d{3}|editorial\/\d{3}|page-blueprints\/\d{3}|commercial-candidates\/\d{3}|commercial\/partner-city-by-state\/[A-Z]{2}|commercial\/all-speed\/(?:zip\/\d{3}|city\/[A-Z]{2})|phase2-(?:census-guides|additional-guides|city-supplements)\/[A-Z]{2}|city-research\/(?:[A-Z]{2}|manifest)|city-zip-deepdives\/[A-Z]{2}|(?:named-local-areas|phase3-neighborhoods)\/(?:state-city-index\/[A-Z]{2}|by-city\/[A-Z]{2}\/[a-z0-9-]+|search-initial\/(?:[a-z]|numeric)|zip-candidate-index\/\d{3})|neighborhood-research\/(?:[A-Z]{2}|manifest)|shopping-guidance\/\d{3}|overviews\/states\/[A-Z]{2}|overviews\/cities_by_state\/[A-Z]{2}|overviews\/cities\/[A-Z]{2}\/[a-z0-9-]+|provider-cities\/[A-Z]{2}|provider-cities\/by-brand\/[a-z0-9-]+|provider-cities\/seo-cities\/[A-Z]{2}|provider-cities\/seo-eligibility|provider-cities\/manifest|provider-states\/(?:[A-Z]{2}|manifest)|providers\/(?:registry|market-zip-index|market-insights|logo_catalog|consumer-brands|national-directory)|lookup\/(?:locations|prerender-zips|phase2-city-search\/[a-z]|verified-zip-area-links\/\d{3})|seo\/(?:release-manifest|source-retention-manifest|locked-city-first-manifest|city-first-map-navigation-release|city-first-v1-candidate-manifest|city-first-zip-destinations\/\d{3})|research\/(?:index|[a-z0-9-]+)|geo\/layers|offers\/(?:\d{5}|internet4all-catalog|COMPILE_AUDIT|by-prefix\/\d{3}))\.json$|^\/data\/research\/datasets\/[a-z0-9-]+\.csv$/;
export default {
  async fetch(request,env,ctx) {
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Accept','Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff'};
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
    if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405,headers});
    const pathname=new URL(request.url).pathname;
    // Mutable promotions are deliberately outside the immutable national release.
    if(pathname==='/data/promotions/current.json'){
      if(!env.FIN_SITE_R2)return new Response('Promotion feed unavailable',{status:503,headers});
      const object=await env.FIN_SITE_R2.get('site/fin-data/promotions/current.json');
      if(!object)return new Response('Promotion feed not yet published',{status:404,headers});
      headers['Content-Type']='application/json; charset=utf-8';
      headers['Cache-Control']='public, max-age=60, s-maxage=300';
      if(object.httpEtag)headers.ETag=object.httpEtag;
      return new Response(request.method==='HEAD'?null:object.body,{status:200,headers});
    }
    if(!ALLOWED.test(pathname))return new Response('Not found',{status:404,headers});
    const prefix=(env.FIN_SITE_RELEASE_PREFIX||'').replace(/^\/+|\/+$/g,'');
    if(!env.FIN_SITE_R2 || !/^site\/fin-data\/releases\/[a-zA-Z0-9._-]+\/data$/.test(prefix))return new Response('Data release not configured',{status:503,headers});
    const key=`${prefix}/${pathname.slice('/data/'.length)}`;
    // Versioned public JSON objects are immutable. Cache by path (no query string)
    // so ordinary page views do not repeatedly consume R2 read operations.
    const publicCache=typeof caches !== 'undefined' ? caches.default : null;
    const cacheUrl=new URL(request.url);cacheUrl.search='';cacheUrl.searchParams.set('__fin_release',prefix);
    const cacheKey=new Request(cacheUrl.toString(),{method:'GET'});
    if(publicCache){
      const hit=await publicCache.match(cacheKey);
      if(hit)return request.method==='HEAD' ? new Response(null,{status:hit.status,headers:hit.headers}) : hit;
    }
    const object=await env.FIN_SITE_R2.get(key);
    if(!object)return new Response('Not found',{status:404,headers});
    // Gzip is a transport encoding. Real R2 objects are gzip bytes with .json keys.
    // Clients and server fetch both decode automatically. No private R2 keys in JS.
    headers['Content-Type']=pathname.endsWith('.csv')?'text/csv; charset=utf-8':'application/json; charset=utf-8';
    headers['Content-Encoding']='gzip';
    headers['Cache-Control']='public, max-age=3600, s-maxage=86400';
    if(object.httpEtag)headers.ETag=object.httpEtag;
    const response=new Response(request.method==='HEAD'?null:object.body,{status:200,headers});
    if(request.method==='GET' && publicCache && ctx?.waitUntil)ctx.waitUntil(publicCache.put(cacheKey,response.clone()));
    return response;
  }
};

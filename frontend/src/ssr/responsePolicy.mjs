/** Cache only canonical, public, unqualified document responses. Query-dependent
 * shopping requests and staging/held pages must never share CDN HTML cache entries. */
export function documentResponseHeaders(status,{query={},noindex=true,contentType='text/plain; charset=utf-8'}={}){
 const qualified=Object.keys(query||{}).some(k=>k!=='path');
 const cacheable=status===200&&!noindex&&!qualified;
 const h={'Content-Type':contentType,'Cache-Control':cacheable?'public, max-age=60, s-maxage=14400, stale-while-revalidate=86400':'private, no-store','X-Content-Type-Options':'nosniff'};
 // Canonical public HTML shares a four-hour CDN cache; browser freshness stays at 60 seconds.
 // Netlify invalidates cached responses on a new deploy. Do not cache errors or qualified requests.
 // Staging, held, query-dependent and unsuccessful responses retain no-store.
 if(cacheable)h['Netlify-CDN-Cache-Control']='public, durable, max-age=14400, stale-while-revalidate=86400';
 if(status===404||status===200&&noindex)h['X-Robots-Tag']='noindex, nofollow';
 if(status===503)h['Retry-After']='60';
 if(status===405)h.Allow='GET, HEAD';
 return h;
}

/** Shared testable Netlify edge routing logic. The generated wrapper binds the
 * exact approval set at build time. No edge cache of query-sensitive responses. */
export function makeStaticGuard(approvedPaths){
 const approved=new Set(approvedPaths);
 return async function guard(request,context){
  if(!['GET','HEAD'].includes(request.method))return;
  const url=new URL(request.url);
  let route=url.pathname.replace(/\/+$/,'')||'/';
  const alias=route==='/index.html'||route.endsWith('/index.html');
  if(alias)route=route.slice(0,-'/index.html'.length)||'/';
  if(!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(route)||/^\/(?:api|data|static|assets|images|logos|fonts)(?:\/|$)/.test(route))return;
  if(alias){const to=new URL(url);to.pathname=route;return new Response(null,{status:308,headers:{Location:to.toString(),'Cache-Control':'private, no-store'}});}
  if(url.search){
   const target=new URL('/.netlify/functions/fin-render',url);
   target.search=url.search;target.searchParams.set('path',route);
   // Always qualified, including a malicious user-supplied reserved path key.
   target.searchParams.set('fin_qualified','1');return target;
  }
  // Approved canonical HTML uses Netlify's native static CDN cache, invalidated
  // by deployment. Held/staging HTML keeps the existing no-store/noindex policy.
  if(approved.has(route))return;
  const res=await context.next();
  if(res.status!==200||!res.headers.get('content-type')?.includes('text/html'))return res;
  const headers=new Headers(res.headers);headers.set('Cache-Control','private, no-store');headers.set('Netlify-CDN-Cache-Control','no-store');headers.set('X-Robots-Tag','noindex, nofollow');
  return new Response(res.body,{status:res.status,statusText:res.statusText,headers});
 };
}

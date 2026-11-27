/** Read-only Cloudflare Worker for *already uploaded* V11 speed objects.
 * Bind your existing private R2 bucket as FIN_V11_R2. No keys in code.
 * Public endpoint /v11/speeds/OH/452.json.gz, browser handles gzip natively.
 */
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '*';
    const headers = {
      'Access-Control-Allow-Origin':'*',
      'Access-Control-Allow-Methods':'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers':'Content-Type',
      'Vary':'Origin',
    };
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
    if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers});
    const {pathname}=new URL(request.url);
    const m=pathname.match(/^\/v11\/speeds\/([A-Z]{2})\/(\d{3})\.json\.gz$/);
    if(!m) return new Response('Not found',{status:404,headers});
    if(!env.FIN_V11_R2) return new Response('R2 binding not configured',{status:503,headers});
    const key=`v11/speeds/${m[1]}/${m[2]}.json.gz`;
    const obj=await env.FIN_V11_R2.get(key);
    if(!obj) return new Response('Not found',{status:404,headers});
    headers['Content-Type']='application/json; charset=utf-8';
    headers['Content-Encoding']='gzip';
    headers['Cache-Control']='public, max-age=3600, s-maxage=86400';
    headers['ETag']=obj.httpEtag;
    return new Response(request.method==='HEAD'?null:obj.body,{status:200,headers});
  },
};

/** Read-only Vercel performance comparison. No lead submission or private API access. */
const config={REACT_APP_SEO_INDEX_MODE:'staging',REACT_APP_SITE_URL:'https://findinternetnow.com',REACT_APP_MARKET_DATA_BASE_URL:'https://find-internet-now-public-data.gamblerspassion.workers.dev/data',FIN_PUBLIC_DATA_ORIGIN:'https://find-internet-now-public-data.gamblerspassion.workers.dev',FIN_STATIC_DELIVERY:'0'};
Object.assign(process.env,config);
const {handler}=require('./fin-render.js');
module.exports=async function(req,res){
 const stop=(status,message)=>{res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'});res.end(req.method==='HEAD'?'':message);};
 if(!['GET','HEAD'].includes(req.method))return stop(405,'Read-only benchmark');
 let u;try{u=new URL(req.url,'https://benchmark.invalid');}catch{return stop(400,'Invalid URL');}
 const candidates=u.searchParams.getAll('__fin_path');
 // The rewrite injects the pathname; ambiguous or missing keys fail closed.
 if(candidates.length!==1||!candidates[0].startsWith('/')||candidates[0].startsWith('//'))return stop(400,'Invalid benchmark route');
 const pathname=candidates[0];u.searchParams.delete('__fin_path');
 if(pathname.startsWith('/api/')||pathname.startsWith('/.netlify/')||pathname.startsWith('/data/'))return stop(503,'Unavailable on read-only benchmark');
 try{
  const r=await handler({httpMethod:req.method,path:pathname,headers:req.headers||{},queryStringParameters:{...Object.fromEntries(u.searchParams),path:pathname},multiValueQueryStringParameters:Object.fromEntries([...new Set(u.searchParams.keys())].map(k=>[k,u.searchParams.getAll(k)]))});
  const headers={...r.headers,'X-Robots-Tag':'noindex, nofollow','Cache-Control':'private, no-store'};
  delete headers['Netlify-CDN-Cache-Control'];delete headers['CDN-Cache-Control'];delete headers['Vercel-CDN-Cache-Control'];
  res.writeHead(r.statusCode,headers);res.end(req.method==='HEAD'?'':r.body||'');
 }catch{return stop(503,'Benchmark temporarily unavailable');}
};

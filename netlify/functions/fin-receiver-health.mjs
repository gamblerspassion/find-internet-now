import {checkFinReceiver} from './fin-independent-receiver.mjs';
export default async function handler(request,context){
 if(request.method!=='GET'||context?.deploy?.context!=='deploy-preview')return new Response(null,{status:404});
 const info=await checkFinReceiver();return Response.json(info,{headers:{'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}});
}
export const config={rateLimit:{windowLimit:8,windowSize:60,aggregateBy:['ip','domain']}};

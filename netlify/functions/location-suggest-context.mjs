/** Same autocomplete request, with Netlify's documented approximate visitor location.
 * Do not persist visitor geo, request GPS permission or send raw IP addresses. */
import {handler} from './location-suggest.mjs';
export default async function locationSuggest(request,context){
 const headers=Object.fromEntries(request.headers);
 headers.host=new URL(request.url).host;
 const body=request.method==='POST'?await request.text():'';
 const result=await handler({httpMethod:request.method,headers,body}, {geo:context?.geo});
 return new Response(result.body,{status:result.statusCode,headers:result.headers});
}

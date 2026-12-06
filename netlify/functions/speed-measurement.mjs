import {randomBytes} from 'node:crypto';
// The existing fallback uses at most 21 requests per completed test. Allow two full tests per minute per IP/domain.
export const config={rateLimit:{windowLimit:45,windowSize:60,aggregateBy:['ip','domain']}};
const downloadBytes=3*1024*1024,uploadProbeBytes=512*1024;
const headers={'Cache-Control':'no-store, no-cache, max-age=0','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'};
const reply=(statusCode,body,extra={})=>({statusCode,headers:{...headers,...extra},body});
export async function handler(event){
 const mode=event.queryStringParameters?.mode,method=event.httpMethod;
 if(mode==='ping'&&method==='GET')return reply(200,'pong');
 if(mode==='download'&&method==='GET')return {...reply(200,randomBytes(downloadBytes).toString('base64'),{'Content-Type':'application/octet-stream'}),isBase64Encoded:true};
 if(mode==='upload'&&method==='POST'){
  const rawSize=event.queryStringParameters?.size;
  const uploadBytes=rawSize===undefined?uploadProbeBytes:rawSize===String(downloadBytes)?downloadBytes:null;
  if(!uploadBytes)return reply(400,'Unsupported upload size');
  const type=Object.entries(event.headers||{}).find(([k])=>k.toLowerCase()==='content-type')?.[1];
  if(type!=='application/octet-stream'||typeof event.body!=='string'||event.body.length>Math.ceil(uploadBytes/3)*4||!event.isBase64Encoded)return reply(400,'Invalid upload');
  const bytes=Buffer.from(event.body,'base64').length;if(bytes!==uploadBytes)return reply(400,'Incorrect upload length');
  return reply(200,JSON.stringify({bytes}),{'Content-Type':'application/json'});
 }
 return reply(405,'Unsupported measurement request',{'Allow':'GET, POST'});
}

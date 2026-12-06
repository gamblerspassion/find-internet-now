/** Process-local memo for the query-free public homepage document only.
 * Never changes browser/CDN no-store policy, caches an error, or caches a request
 * with address/ZIP/intent/cookie/authorization context. Bounded to one document.
 */
export function canMemoHome(path,event){
 if(path!=='/'||!['GET','HEAD'].includes(event.httpMethod))return false;
 if(Object.keys(event.queryStringParameters||{}).some(k=>k!=='path'))return false;
 if(Object.keys(event.multiValueQueryStringParameters||{}).some(k=>k!=='path'))return false;
 const headers=event.headers||{};
 return !Object.entries(headers).some(([k,v])=>/^(cookie|authorization)$/i.test(k)&&Boolean(v))&&
 !Object.entries(event.multiValueHeaders||{}).some(([k,v])=>/^(cookie|authorization)$/i.test(k)&&Array.isArray(v)&&v.some(Boolean));
}
export function createHomeDocumentMemo({now=Date.now,ttlMs=60_000,maxBytes=512_000}={}){
 let entry=null,pending=null;
 return {
  async get(load){
   if(entry&&entry.expires>now())return {...entry.value,memo:'hit'};
   entry=null;
   if(pending)return {...await pending,memo:'coalesced'};
   const task=Promise.resolve().then(load);
   pending=task;
   try{
    const value=await task;
    if(value?.statusCode===200&&typeof value.body==='string'&&Buffer.byteLength(value.body)<=maxBytes)entry={value,expires:now()+ttlMs};
    return {...value,memo:'miss'};
   }finally{if(pending===task)pending=null;}
  }
 };
}

/** MetroConet-style lookup on form open; FIN uses its own same-origin Netlify endpoint. */
export async function startVisitorLocation(fetcher=globalThis.fetch){
 try{const r=await fetcher('/.netlify/functions/fin-visitor-location',{cache:'no-store',signal:AbortSignal.timeout(3500)});
 if(!r.ok)return '';const j=await r.json();return typeof j.geoLocation==='string'?j.geoLocation.slice(0,160):'';}catch{return '';}
}
export async function awaitVisitorLocation(pending){
 if(!pending)return '';let timer;
 try{return await Promise.race([pending,new Promise(resolve=>{timer=setTimeout(()=>resolve(''),3000);})]);}
 catch{return '';}finally{clearTimeout(timer);}
}

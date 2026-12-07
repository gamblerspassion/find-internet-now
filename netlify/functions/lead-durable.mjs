/** Durable claim-before-send protocol. The store supports strong reads and
 * conditional writes. Never automatically resend a request whose delivery is uncertain.
 * Only keyed digests, receipts, status and timestamps are persisted, not contact fields. */
import {response} from './internet4all-sheet.mjs';
const WINDOW=24*60*60_000;
const unavailable=()=>response(503,{status:'error',message:'Request protection is temporarily unavailable. Please try again shortly.'});
const pending=receipt=>response(503,{status:'delivery_unconfirmed',receipt,message:'This request may already have been submitted. Please contact support with this reference before sending it again.'});
export async function durableLead(store,key,receipt,send,{now=Date.now}={}){
 let stage='read';
 try{
  for(let attempt=0;attempt<4;attempt++){
   stage='read';
   const existing=await store.getWithMetadata(key,{type:'json',consistency:'strong'});
   const prior=existing?.data;
   if(existing&&(!prior||!['pending','accepted','retryable','uncertain'].includes(prior.state)))return unavailable();
   if(prior?.state==='pending'||prior?.state==='uncertain')return pending(prior.receipt);
   if(prior?.state==='accepted'&&prior.expires>now())return prior.response;
   const claim={state:'pending',receipt,created:now()};
   stage='claim';
   const reserved=await store.setJSON(key,claim,existing?{onlyIfMatch:existing.etag}:{onlyIfNew:true});
   if(!reserved.modified)continue;
   let result;
   try{result=await send();}catch{return pending(receipt);}
   const accepted=result.response.statusCode===202;
   const state=accepted?'accepted':result.keep?'uncertain':'retryable';
   const record={state,receipt,created:claim.created,expires:now()+WINDOW,...(accepted?{response:result.response}:{})};
   try{const updated=await store.setJSON(key,record,{onlyIfMatch:reserved.etag});if(!updated.modified&&!accepted)return pending(receipt);}catch{if(!accepted)return pending(receipt);}
   // Even if persisting the acknowledgement fails, the pending claim prevents another send.
   return accepted?result.response:state==='uncertain'?pending(receipt):result.response;
  }
 }catch(error){console.error('FIN durable store operation failed',JSON.stringify({stage,name:error?.name||'Error',status:Number.isInteger(error?.status)?error.status:Number.isInteger(error?.statusCode)?error.statusCode:undefined}));return unavailable();}
 return unavailable();
}

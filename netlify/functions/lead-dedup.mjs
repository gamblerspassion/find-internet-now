/** Bounded warm-instance coalescing. No PII stored in cache. Durable deployments require the separately tested atomic claim protocol. */
import {createHmac,randomBytes} from 'node:crypto';
import {response} from './internet4all-sheet.mjs';
import {durableLead} from './lead-durable.mjs';
const secret=randomBytes(32), entries=new Map(), requests=new Map();
const TTL=15*60_000, RATE_WINDOW=60_000, LIMIT=8, MAX=5000;
const digest=(v,key=secret)=>createHmac('sha256',key).update(JSON.stringify(v)).digest('hex');
const norm=v=>String(v??'').trim().replace(/\s+/g,' ').toLowerCase();
function prune(now){for(const [k,v] of entries)if(v.expires<=now&&!v.inFlight)entries.delete(k);for(const [k,v] of requests)if(v.expires<=now)requests.delete(k);}
export function resetLeadDedupForTests(){entries.clear();requests.clear();}
export async function coalesceLead(event,lead,send){
 const now=Date.now();prune(now);
 // Ignore attribution and generated receipt. Distinct plan/service requests remain distinct.
 const extra=lead.message.match(/; Additional opt-in services: (.*)$/)?.[1]||'';
 const identity=[lead.form_type,lead.first_name,lead.last_name,lead.email,lead.phone.replace(/\D/g,''),lead.address,lead.city,lead.state,lead.zip,lead.provider,lead.requested_provider_slug,lead.plan,lead.message.match(/; Program ID: ([\w.:-]+)/)?.[1],lead.message.match(/; Plan ID: ([\w.:-]+)/)?.[1],lead.need,lead.install_date,lead.dob,extra].map(norm);
 const key=digest(identity);
 // Production may never silently fall back to instance-local duplicate protection.
 if(process.env.FIN_LEAD_DEDUP_MODE==='durable'||process.env.CONTEXT==='production'||process.env.REVIEW_ID||process.env.NETLIFY_BLOBS_CONTEXT||process.env.NETLIFY==='true'||process.env.AWS_LAMBDA_FUNCTION_NAME){
  const shared=process.env.FIN_LEAD_DEDUP_SECRET;
  if(!shared||shared.length<32)return response(503,{status:'error',message:'Request protection is not configured.'});
  try{
   const {connectLambda,getStore}=await import('@netlify/blobs');
   // These endpoints export legacy Lambda handlers. Initialize the invocation's
   // Netlify Blobs context before opening the site-scoped strongly consistent store.
   if(event.blobs)connectLambda(event);
   return await durableLead(getStore({name:'fin-lead-receipts-v1',consistency:'strong'}),digest(identity,shared),lead.order_ref,send);
  }catch(error){
   // Report only a fixed error classification, never event/contact data or credentials.
   console.error('FIN durable protection initialization failed:',error?.name||'UnknownError');
   return response(503,{status:'error',message:'Request protection is temporarily unavailable.'});
  }
 }
 if(entries.has(key))return entries.get(key).promise;
 const ip=event.headers?.['x-nf-client-connection-ip'];
 if(typeof ip==='string'&&ip.length<=64&&ip){const k=digest(ip);let r=requests.get(k);if(!r){if(requests.size>=MAX)return response(503,{status:'error',message:'Please try again shortly.'});r={count:0,expires:now+RATE_WINDOW};requests.set(k,r);}if(++r.count>LIMIT)return response(429,{status:'error',message:'Too many requests. Please try again in a minute.'});}
 if(entries.size>=MAX)return response(503,{status:'error',message:'Please try again shortly.'});
 const entry={inFlight:true,expires:now+TTL};
 entry.promise=Promise.resolve().then(send).then(result=>{entry.inFlight=false;entry.expires=Date.now()+TTL; // Keep accepted or uncertain results; definitive failures can retry.
 if(!result.keep)entries.delete(key);return result.response;},()=>{entry.inFlight=false;return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'Delivery could not be confirmed. Please contact support before resubmitting.'});});
 entries.set(key,entry);return entry.promise;
}

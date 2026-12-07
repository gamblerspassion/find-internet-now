/** FIN's separate receiver is enabled only by explicit runtime configuration. */
import {response} from './internet4all-sheet.mjs';
export const independentReceiverEnabled=(env=process.env)=>env.FIN_RECEIVER_MODE==='independent'||Boolean(env.FIN_LEAD_WEBHOOK_URL);
export async function submitFinReceiver(lead,{endpoint=process.env.FIN_LEAD_WEBHOOK_URL,secret=process.env.FIN_LEAD_WEBHOOK_SECRET,fetcher=globalThis.fetch}={}){
 let url;try{url=new URL(endpoint);if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)||url.username||url.password||url.search||url.hash||typeof secret!=='string'||secret.length<32)throw Error();}catch{return response(503,{status:'error',message:'The service request receiver is not configured.'});}
 try{
 const result=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify({...lead,receiver_token:secret}),redirect:'follow',signal:AbortSignal.timeout(25000)});
 if(result.ok){const body=await result.text();if(body.length<=16000){const ack=JSON.parse(body);
 if(ack.status==='ok'&&ack.version==='fin-receiver-v1'&&ack.order_ref===lead.order_ref&&ack.sheet_saved===true&&ack.customer_email_status==='disabled'){
 return response(202,{status:lead.form_type==='signup'?'request_received':'received',receipt:lead.order_ref,order_status:'not_placed',destination:'find_internet_now_sheet',sheet_acknowledged:true,sheet_write_confirmed:true,internal_email_status:ack.internal_email_status||null,customer_email_status:'disabled'});
 }
 if(ack.status==='error'&&ack.version==='fin-receiver-v1'&&['validation_failed','reference_conflict'].includes(ack.code))return response(400,{status:'error',message:'Please review your request details.'});
 }}
 }catch{}
 return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'Delivery could not be confirmed. Please retain your reference and contact support before resubmitting.'});
}

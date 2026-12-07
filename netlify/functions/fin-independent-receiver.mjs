/** FIN independent receiver. Never expose raw Google response data to customers. */
import {response} from './internet4all-sheet.mjs';
export const independentReceiverEnabled=(env=process.env)=>env.FIN_RECEIVER_MODE==='independent'||Boolean(env.FIN_LEAD_WEBHOOK_URL);
export function validFinEndpoint(endpoint){try{const u=new URL(endpoint);return u.protocol==='https:'&&u.hostname==='script.google.com'&&/^\/macros\/s\/[^/]+\/exec$/.test(u.pathname)&&!u.username&&!u.password&&!u.search&&!u.hash?u:null;}catch{return null;}}
export function classifyReceiverResponse(status,body){if(status<200||status>=300)return {category:'upstream_http_error',httpStatus:status};if(typeof body!=='string'||!body.trim()||body.length>16000)return {category:'empty_or_invalid_body',httpStatus:status};
 if(/^\s*<(?:!doctype|html)/i.test(body))return {category:/accounts\.google\.com|sign in|signin|access denied|authorization required/i.test(body)?'google_access_or_permission':'google_html_response',httpStatus:status};
 let ack;try{ack=JSON.parse(body);}catch{return {category:'invalid_json',httpStatus:status};}
 if(!ack||typeof ack!=='object'||Array.isArray(ack))return {category:'invalid_json',httpStatus:status};
 if(ack.status==='error')return {category:'receiver_error',httpStatus:status,code:['validation_failed','reference_conflict','receiver_error','busy','configuration','unexpected_schema','spreadsheet_unavailable'].includes(ack.code)?ack.code:'unspecified'};
 if(ack.status==='ok'&&ack.version==='fin-receiver-v1')return {category:'fin_ack',httpStatus:status,ack};
 return {category:'unexpected_receiver_contract',httpStatus:status};}
export async function checkFinReceiver({endpoint=process.env.FIN_LEAD_WEBHOOK_URL,fetcher=globalThis.fetch}={}){
 const url=validFinEndpoint(endpoint);if(!url)return {category:'not_configured'};
 try{const r=await fetcher(url.href,{method:'GET',redirect:'follow',signal:AbortSignal.timeout(10000)});const status=r.status??(r.ok?200:500);const verdict=classifyReceiverResponse(status,await r.text());return {category:verdict.category,httpStatus:verdict.httpStatus,...(verdict.code?{code:verdict.code}:{}),health:verdict.category==='fin_ack'};}catch{return {category:'network_or_timeout',health:false};}
}
export async function submitFinReceiver(lead,{endpoint=process.env.FIN_LEAD_WEBHOOK_URL,fetcher=globalThis.fetch}={}){
 const url=validFinEndpoint(endpoint);if(!url){console.warn('[FIN receiver] not_configured');return response(503,{status:'error',message:'The service request receiver is not configured.'});}
 let verdict={category:'network_or_timeout'};
 try{
 const result=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(lead),redirect:'follow',signal:AbortSignal.timeout(25000)});
 verdict=classifyReceiverResponse(result.status??(result.ok?200:500),await result.text());
 if(verdict.category==='fin_ack'){const ack=verdict.ack;
 if(ack.order_ref===lead.order_ref&&ack.sheet_saved===true&&Number.isInteger(ack.sheet_row)&&ack.sheet_row>=2&&['accepted','gmail_sent','uncertain','failed','not_applicable'].includes(ack.customer_email_status)){
 return response(202,{status:lead.form_type==='signup'?'request_received':'received',receipt:lead.order_ref,sheet_row:ack.sheet_row,order_status:'not_placed',destination:'find_internet_now_sheet',sheet_acknowledged:true,sheet_write_confirmed:true,internal_email_status:ack.internal_email_status||null,customer_email_status:ack.customer_email_status});
 }
 verdict={category:'ack_receipt_or_save_mismatch',httpStatus:verdict.httpStatus};
 }
 if(verdict.category==='receiver_error'&&['validation_failed','reference_conflict'].includes(verdict.code)){console.warn('[FIN receiver] '+verdict.code);return response(400,{status:'error',message:'Please review your request details.'});}
 }catch{}
 console.warn('[FIN receiver] '+JSON.stringify({category:verdict.category,httpStatus:verdict.httpStatus,code:verdict.code}));
 return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'We couldn’t confirm your request right now. Please try again.'});
}

/** Reuse the reviewed Internet 4 ALL receiver's reference-based atomic deduplication.
 * No new datastore or service. A positive, matching application acknowledgement
 * is required; unknown or ambiguous results never trigger another POST.
 */
import {response,makeLead,clean,knownRequestProgram} from './internet4all-sheet.mjs';
import {requiresI4aIdentity,validI4aReference,adultSignupDob} from '../../frontend/src/content/i4aSignupContract.mjs';
export function signupReceiverPayload(input){
 if(!validI4aReference(input.order_ref)||!adultSignupDob(input.dob))return null;
 const brand=clean(input.providerId,100),program=knownRequestProgram(brand,input.request_program_id);
 // Mirror Internet 4 ALL: require precisely nine digits only for provider families that need them.
 if(input.pin||input.social_security_number||input.identity_number)return null;
 const requiresVerification=requiresI4aIdentity(program,brand);
 if(input.identity_verification_required!==undefined&&input.identity_verification_required!==String(requiresVerification))return null;
 if(requiresVerification?!/^[0-9]{9}$/.test(input.ssn||'')||input.identity_entry_complete!==true:input.ssn!==undefined)return null;
 const lead=makeLead(input,{formType:'signup',receipt:input.order_ref});
 const placeholder=/^(?:__guided__|(?:please\s+)?recommend(?: me)?(?: a)? (?:plan|provider)|request a recommendation|select a (?:plan|provider)|not sure(?: yet)?|other\s*\/\s*not sure yet|help me choose(?: a provider| a plan)?)$/i;
 if(!brand||placeholder.test(brand)||!lead.provider||placeholder.test(lead.provider)||!lead.plan||placeholder.test(lead.plan))return null;
 return {...lead,provider:lead.provider,plan:lead.plan,requested_provider_slug:program||brand,provider_slug:brand,adult_confirmed:'true',consent_version:'fin-signup-v1',identity_verification_required:String(requiresVerification),identity_entry_complete:requiresVerification,identity_verification_status:requiresVerification?'provided':'not_required',...(requiresVerification?{ssn:input.ssn}:{})};
}

export function parseSignupAcknowledgement(body,expectedRef){
 if(typeof body!=='string'||!body.trim()||body.length>16000)return {acknowledged:false};
 const text=body.trim();
 if(/^<!doctype|^<html/i.test(text))return {acknowledged:false};
 let data;
 try{data=JSON.parse(text);}catch{return {acknowledged:/^(ok|success|received|saved|done)[.!]?$/i.test(text),legacy:true};}
 if(!data||typeof data!=='object'||Array.isArray(data))return {acknowledged:false};
 if(['validation_failed','reference_conflict'].includes(data.code))return {acknowledged:false,validation:true};
 if(data.status==='error'||data.status==='failed'||data.ok===false||data.success===false||data.error)return {acknowledged:false};
 const responseRef=data.order_ref??data.orderRef??data.receipt??null;
 if(responseRef!==null&&responseRef!==expectedRef)return {acknowledged:false};
 if(data.version==='i4a-safe-v2'&&responseRef!==expectedRef)return {acknowledged:false};
 const positive=['ok','success','received','saved','done'].includes(String(data.status??data.result??'').toLowerCase())||data.ok===true||data.success===true;
 if(!positive)return {acknowledged:false};
 return {acknowledged:true,legacy:data.version!=='i4a-safe-v2',internal_email_status:data.internal_email_status??null,customer_email_status:data.customer_email_status??null};
}
export async function submitSignupReceiver(lead,{endpoint=process.env.FIN_INTERNET4ALL_WEBHOOK_URL,fetcher=globalThis.fetch}={}){
 let url;try{url=new URL(endpoint);if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname))throw Error();}catch{return response(503,{status:'error',message:'The signup receiver is not configured.'});}
 try{
  const r=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(lead),redirect:'follow',signal:AbortSignal.timeout(25000)});
  if(!r.ok)return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'Delivery could not be confirmed. Please retain your reference and contact support before submitting again.'});
  const raw=typeof r.text==='function'?await r.text():JSON.stringify(await r.json());
  const ack=parseSignupAcknowledgement(raw,lead.order_ref);
  if(ack.acknowledged)return response(202,{status:'request_received',receipt:lead.order_ref,order_status:'not_placed',destination:'existing_internet4all_sheet',sheet_acknowledged:true,sheet_write_confirmed:false,internal_email_status:ack.internal_email_status??null,customer_email_status:ack.customer_email_status??null});
  if(ack.validation)return response(400,{status:'error',message:'The signup receiver did not accept the request details.'});
 }catch{}
 return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'Delivery could not be confirmed. Please retain your reference and contact support before submitting again.'});
}

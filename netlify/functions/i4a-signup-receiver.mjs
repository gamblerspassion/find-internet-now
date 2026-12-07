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
 return {...lead,provider:brand?lead.provider:'Other / Not sure yet',plan:lead.plan||(brand?'Please recommend a plan':''),requested_provider_slug:program||brand,provider_slug:brand,adult_confirmed:'true',consent_version:'fin-signup-v1',identity_verification_required:String(requiresVerification),identity_verification_status:requiresVerification?'provided':'not_required',...(requiresVerification?{ssn:input.ssn}:{})};
}
export async function submitSignupReceiver(lead,{endpoint=process.env.FIN_INTERNET4ALL_WEBHOOK_URL,fetcher=globalThis.fetch}={}){
 let url;try{url=new URL(endpoint);if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname))throw Error();}catch{return response(503,{status:'error',message:'The signup receiver is not configured.'});}
 try{
  const r=await fetcher(url.href,{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(lead),redirect:'follow',signal:AbortSignal.timeout(25000)});
  const a=r.ok?await r.json():null;
  if(a?.status==='ok'&&a.version==='i4a-safe-v2'&&a.order_ref===lead.order_ref)return response(202,{status:'request_received',receipt:lead.order_ref,order_status:'not_placed',destination:'existing_internet4all_sheet',sheet_acknowledged:true,sheet_write_confirmed:false,internal_email_status:a.internal_email_status??null,customer_email_status:a.customer_email_status??null});
  if(a?.code==='validation_failed'||a?.code==='reference_conflict')return response(400,{status:'error',message:'The signup receiver did not accept the request details.'});
 }catch{}
 return response(503,{status:'delivery_unconfirmed',receipt:lead.order_ref,message:'Delivery could not be confirmed. Please retain your reference and contact support before submitting again.'});
}

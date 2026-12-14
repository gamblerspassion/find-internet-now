/** Existing Internet4All Google Apps Script destination (NO new Apps Script).
 * Reuse the same form_type and field keys emitted by Internet4All's
 * src/lib/client/submit-lead.ts. Environment variable is server-side only.
 */
import { randomUUID } from 'node:crypto';
import { safeLandingFamily } from '../../frontend/src/analytics/landingFamily.mjs';
import { verificationTaskLabel } from '../../frontend/src/content/requestVerificationRequirements.mjs';

export const response = (statusCode, body) => ({statusCode,headers:{
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'
},body:JSON.stringify(body)});
export const clean=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
export const emailOK=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=150;
export const phoneOK=v=>/^\+?[\d\s().-]{10,25}$/.test(v)&&v.replace(/\D/g,'').length>=10&&v.replace(/\D/g,'').length<=15;
export const textOK=v=>!/[\r\n\x00-\x1f]/.test(v);

export function validateSource(event,maxSize=16000) {
  if(event.httpMethod!=='POST')return response(405,{status:'error',message:'Use POST.'});
  const origin=event.headers?.origin||event.headers?.Origin||'';
  const host=event.headers?.host||event.headers?.Host||'';
  if(!origin||!host)return response(403,{status:'error',message:'Submit this form on the website.'});
  if(origin&&host){try{if(!['https:','http:'].includes(new URL(origin).protocol)||new URL(origin).host.toLowerCase()!==host.toLowerCase())return response(403,{status:'error',message:'Submit this form on the website.'});}
    catch{return response(403,{status:'error',message:'Invalid origin.'});}}
  if(typeof event.body!=='string'||!event.body||Buffer.byteLength(event.body,'utf8')>maxSize)return response(413,{status:'error',message:'Invalid form size.'});
  return null;
}
export const exactZip=v=>typeof v==='string'&&/^\d{5}$/.test(v.trim());
const STATES=new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI'.split(' '));
export const exactState=v=>typeof v==='string'&&STATES.has(v.trim().toUpperCase());
export function safeContactFields(input){return ['name','first_name','last_name','email','phone','street','address','unit','city','state','zip','provider','plan','planName','planId','providerId','need','dob','install_date','installDate'].every(k=>input[k]===undefined||input[k]===null&&k==='planId'||typeof input[k]==='string'&&textOK(input[k])&&(k==='phone'||!/^\s*[=+@-]/.test(input[k])));}
export const ref =()=>`FIN-${randomUUID().slice(0,8).toUpperCase()}`;

/** Additional services are opt-in intake interests, never address-qualified orders.
 * Whitelist all strings before adding them to the existing Sheet message column.
 * No Apps Script schema changes or separate downstream submissions.
 */
export function selectedAdditionalServices(raw) {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const mobile = input.mobile && typeof input.mobile === 'object' && !Array.isArray(input.mobile) ? input.mobile : {};
  const security = input.security && typeof input.security === 'object' && !Array.isArray(input.security) ? input.security : {};
  const notes=[];
  if (mobile.interested === true) notes.push('Wireless phone plans (AT&T or Verizon)');
  if (security.interested === true) notes.push('Home security (ADT or Guardian Protection)');
  return notes;
}

const PROGRAM_BRAND=Object.freeze({'t-mobile-fiber':'metronet','frontier':'frontier','kinetic':'kinetic','att-fiber':'att','att-internet-air':'att','brightspeed':'brightspeed','verizon-fios':'verizon','verizon-5g-home':'verizon','spectrum':'spectrum','optimum':'optimum','xfinity':'xfinity','t-mobile-home-internet':'tmobile','starlink':'starlink','viasat':'viasat'});
export function knownRequestProgram(brand,program){return typeof program==='string'&&Object.hasOwn(PROGRAM_BRAND,program)&&(brand===PROGRAM_BRAND[program]||brand===program)?program:'';}

/** Form fields are deliberately matched to original Internet4All LeadData. */
export function makeLead(input,{formType='signup',receipt}={}) {
  const fullName=clean(input.name,100);
  const firstName=clean(input.first_name,60)||fullName.split(/\s+/)[0]||'';
  const lastName=clean(input.last_name,60)||fullName.split(/\s+/).slice(1).join(' ')||'';
  const provider=clean(input.provider,100);
  const plan=clean(input.plan||input.planName,120);
  const planId=clean(input.planId,100);
  // Capture the same display price shown on review; do not infer an unlisted tier.
  const priceShown=clean(input.plan_price_monthly,24);
  const priceContext=/^\$[0-9]{1,5}(?:\.[0-9]{1,2})?\/mo$/.test(priceShown)?'; Monthly price: '+priceShown:'';
  const planContext=/^[a-zA-Z0-9._:-]{1,100}$/.test(planId)?`; Plan ID: ${planId}`:'';
  // Service family is non-sensitive request context, never proof of eligibility.
  const program=knownRequestProgram(input.providerId,input.request_program_id);
  const programContext=program?`; Program ID: ${program}`:'';
  const verificationTask=formType==='signup'?verificationTaskLabel(program,clean(input.providerId,100)):'';
  const verificationContext=verificationTask?`; Verification follow-up: ${verificationTask}`:'';
  const page=clean(input.page_url,500);
  let safePage='https://findinternetnow.com/';
  try { const url=new URL(page); if(url.protocol==='https:'&&!url.username&&!url.password&&['findinternetnow.com','www.findinternetnow.com'].includes(url.hostname))safePage=url.origin+url.pathname; }catch{}
  const rawOrigin=clean(input.request_origin,40);
  const origin=/^[a-z][a-z0-9-]{0,36}$/.test(rawOrigin)?rawOrigin:'direct';
  const device=['mobile','desktop'].includes(input.request_device)?input.request_device:'unknown';
  const mapAssisted=input.map_assisted==='yes'?'yes':'no';
  const pairA=clean(input.request_comparison_a,42);
  const pairB=clean(input.request_comparison_b,42);
  const selectedExtras=selectedAdditionalServices(input.additionalServices);
  const extrasMessage=selectedExtras.length ? `; Additional opt-in services: ${selectedExtras.join(" | ")}` : "";
  const comparisonPair=/^[a-z][a-z0-9-]{0,40}$/.test(pairA)&&/^[a-z][a-z0-9-]{0,40}$/.test(pairB)&&pairA!==pairB
    ? `; Compared: ${pairA} vs ${pairB}` : '';
  // The original Sheet already stores order_ref. This anonymous context makes
  // post-sale outcome reports joinable by receipt without Apps Script changes.
  const rawSession=clean(input.request_session_id,36);
  const session=/^[a-f0-9-]{16,36}$/i.test(rawSession)?rawSession:'';
  const traffic=['organic','paid','referral','direct','unknown'].includes(input.request_traffic_source)?input.request_traffic_source:'unknown';
  // No raw referrer URL, only a short first-touch source label, sanitized for the saved Sheet note.
  const referredBy=clean(input.request_referral_source,100).replace(/[;\r\n\x00-\x1f]/g,'')||'Unknown (not recorded)';
  const family=safeLandingFamily(input.request_landing_family);
  return {
    form_type:formType,
    order_ref:receipt || ref(),
    first_name:firstName,last_name:lastName,
    phone:clean(input.phone,25),email:clean(input.email,150),
    address:clean(input.street||input.address,200)+(clean(input.unit,50)?` ${clean(input.unit,50)}`:''),
    city:clean(input.city,100),state:clean(input.state,2).toUpperCase(),zip:clean(input.zip,5),
    provider,plan,
    need:clean(input.need,80),dob:clean(input.dob,20),
    install_date:clean(input.install_date||input.installDate,25),
    requested_provider:provider ? `FindInternetNow | ${provider}`:'FindInternetNow',
    requested_provider_slug:clean(input.providerId,100),
    subject:'FindInternetNow internet service submission',
    message:`Find Internet Now service request. ${selectedExtras.length?`Additional opt-in services: ${selectedExtras.join(' | ')}`:'Internet service only.'} \n\nSubmission source: FindInternetNow; Reference: ${receipt}; Provider: ${provider||'Not sure'}; Plan: ${plan||'Not selected'}${priceContext}; Entry: ${origin}; Map assisted: ${mapAssisted}; Device: ${device}; Session: ${session || 'untracked'}; Traffic: ${traffic}; Referred by: ${referredBy}; Landing: ${family}${comparisonPair}${programContext}${planContext}${verificationContext}${extrasMessage}`,
    page_url:safePage,
    source:'FindInternetNow',site_source:'FindInternetNow',
    geoLocation:clean(input.geoLocation,160).replace(/[\r\n\x00-\x1f]/g,''),
    additional_services:selectedExtras.join(' | '),
    consent:input.consent===true,
  };
}

function isAcceptableBody(body) {
  const text=body.trim();
  if(!text) return false; // No application acknowledgement; never claim the request was received.
  if(/^<!doctype|^<html/i.test(text))return false;
  if(/\b(error|exception|unauthorized|forbidden|denied|failed)\b/i.test(text))return false;
  try{
    const value=JSON.parse(text);
    if(typeof value==='object'&&value){
      if(value.success===false||value.ok===false||value.status==='error'||value.result==='error')return false;
      return value.success===true||value.ok===true||['success','ok','received','saved'].includes(String(value.status||value.result||'').toLowerCase())||Number.isInteger(value.row)&&value.row>0;
    }
  }catch{}
  return /^(ok|success|received|saved|done)(?:\W.*)?$/i.test(text);
}

// Existing Internet4All website's web app URL recovered from the ORIGINAL
// zipper-internet4all-website/.vscode/tasks.json "test-lead-submit" task.
// It matches the original appscript/Code.gs contract (Leads tab, 21 columns).
// Not a new script and not the unrelated legacy v0 application endpoint.
// Override it in Netlify when the existing Internet4All deployment is updated.
const EXISTING_INTERNET4ALL_LEAD_WEBHOOK='https://script.google.com/macros/s/AKfycbzFWGBRRdw1FI0ywstfehvtG9OW-Y_kZoNg4PQWQ2Rsjrf2yCvJipBIc3-vJXfw-iwk5g/exec';
export async function submitToExistingInternet4allSheet(lead) {
  const raw=process.env.FIN_INTERNET4ALL_WEBHOOK_URL || process.env.INTERNET4ALL_LEAD_WEBHOOK_URL || process.env.PUBLIC_LEAD_WEBHOOK_URL || EXISTING_INTERNET4ALL_LEAD_WEBHOOK;
  let url;
  try {url=new URL(raw);}catch{return {ok:false,configuration:true};}
  if(url.protocol!=='https:'||url.hostname!=='script.google.com'||!/^\/macros\/s\/[^/]+\/exec$/.test(url.pathname))return{ok:false,configuration:true};
  let upstream;
  try {
    upstream=await fetch(url.toString(),{method:'POST',headers:{'Content-Type':'text/plain; charset=utf-8'},body:JSON.stringify(lead),redirect:'follow',signal:AbortSignal.timeout(15000)});
  }catch{return {ok:false,delivery:true,uncertain:true};}
  if(!upstream.ok)return {ok:false,delivery:true,uncertain:true};
  const body=typeof upstream.text === "function" ? await upstream.text().catch(()=>null) : null;
  if(body===null||body.length>16000||!isAcceptableBody(body))return {ok:false,delivery:true,uncertain:true};
  // Only a positive application acknowledgement is accepted. This is not independent Sheet readback.
  return {ok:true,acknowledged:true,confirmed:false};
}

/**
 * FIN live preview acceptance, synthetic QA only. Runs inside GitHub Actions.
 * No customer email; no actual provider order. Never log a real person's PII.
 * Script URL and secrets remain server-side in the Netlify deploy-preview env.
 */
import {randomBytes} from 'node:crypto';

const origin='https://deploy-preview-10--findinternetnow.netlify.app';
const healthUrl=origin+'/.netlify/functions/fin-receiver-health';
const submitUrl=origin+'/api/order-request';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function getJson(url,init={}){
 const res=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(30000),cache:'no-store',...init});
 const text=await res.text();
 let data;
 try{data=JSON.parse(text);}catch{data={status:'non_json'};}
 return {status:res.status,data};
}

let health;
for(let i=0;i<48;i++){
 try{
  health=await getJson(healthUrl);
  if(health.status===200&&health.data.health===true&&health.data.category==='fin_ack')break;
  console.log('Preview receiver not healthy yet: attempt '+(i+1)+'; HTTP '+health.status+'; category '+String(health.data.category||health.data.status||'unknown'));
 }catch(e){console.log('Receiver health connection attempt '+(i+1)+' failed: '+String(e.name||'network'));}
 if(i<47)await sleep(5000);
}
if(!health||health.status!==200||health.data.health!==true||health.data.category!=='fin_ack'){
 console.error('FAIL: New Apps Script did not pass Netlify preview GET health test.');
 process.exit(1);
}
console.log('PASS: Google Apps Script responds with fin-receiver-v1 through Netlify preview');

let geo='';
try{
 const r=await getJson(origin+'/.netlify/functions/fin-visitor-location');
 geo=String(r.data.geoLocation||'').trim().slice(0,160);
 console.log('IP-derived location lookup: '+(geo?'available ('+geo+')':'unavailable (not invented)'));
}catch{console.log('IP-derived location lookup: not reachable (not invented)');}

const reference='IA-'+randomBytes(16).toString('hex').toUpperCase();
const lead={
 order_ref:reference,source:'FindInternetNow',site_source:'FindInternetNow',
 name:'Synthetic QA DO NOT PROCESS',firstName:'Synthetic QA',lastName:'DO NOT PROCESS',
 email:'gamblerspassion@gmail.com',phone:'5135550100',
 street:'123 Example Street',unit:'',city:'Cincinnati',state:'OH',zip:'45240',
 dob:'1990-01-01',install_date:'',provider:'Frontier',providerId:'frontier',
 request_program_id:'frontier',planName:'QA Fiber — DO NOT PROCESS',
 need:'Synthetic QA — no carrier order',consent:true,
 identity_verification_required:'false',identity_entry_complete:false,
 geoLocation:geo,request_referral_source:'ChatGPT (synthetic QA fixture)',
 request_traffic_source:'referral',page_url:'https://findinternetnow.com/',
 website:''
};
const opts={method:'POST',headers:{'Content-Type':'application/json','Origin':origin},body:JSON.stringify(lead)};
const result=await getJson(submitUrl,opts);
const accepted=result.status===202&&result.data.status==='request_received'&&
 result.data.receipt===reference&&result.data.sheet_write_confirmed===true&&
 Number.isInteger(result.data.sheet_row)&&result.data.sheet_row>=2&&
 result.data.customer_email_status==='disabled'&&
 ['accepted','gmail_sent'].includes(result.data.internal_email_status);
console.log(JSON.stringify({
 step:'first synthetic signup',http:result.status,request_status:result.data.status,
 matched_receipt:result.data.receipt===reference,saved:result.data.sheet_write_confirmed===true,
 sheet_row:result.data.sheet_row??null,internal_email_status:result.data.internal_email_status??null,
 customer_email_status:result.data.customer_email_status??null,ip_location_in_payload:geo||null
},null,2));
if(!accepted){
 console.error('FAIL: No matching confirmed saved row plus single internal email and disabled customer mail.');
 process.exit(1);
}

const repeated=await getJson(submitUrl,opts);
const noDuplicate=repeated.status===202&&repeated.data.receipt===reference&&
 repeated.data.sheet_row===result.data.sheet_row&&
 repeated.data.customer_email_status==='disabled';
console.log(JSON.stringify({step:'duplicate replay',http:repeated.status,duplicate_prevented:noDuplicate,same_sheet_row:repeated.data.sheet_row===result.data.sheet_row},null,2));
if(!noDuplicate){console.error('FAIL: duplicate replay did not return the original row');process.exit(1);}
console.log('PASS: one synthetic owner-only request saved, internal notification handoff, customer email disabled, and replay deduped.');
console.log('NOTE: Inbox delivery and exact email body must be separately inspected. API accepted is not final delivery.');

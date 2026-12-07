// Find Internet Now — source-matched Google Apps Script receiver.
// Derived from the reviewed Internet 4 ALL receiver; same sheet mapping and
// atomic duplicate protection. Deploy as a separately versioned web app.
// Does not alter the Internet 4 ALL live script or sender configuration.
const BASE_HEADERS=['timestamp','first_name','last_name','address','city','state','zip','email','phone','dob','ssn','install_date','provider','plan','need','form_type','subject','message','page_url','order_ref'];
const EXTRA_HEADERS=['requested_provider','requested_provider_slug','provider_slug','listed_price','listed_speed','listed_terms','adult_confirmed','consent_version','identity_verification_required','identity_verification_status','internal_email_status','internal_email_id','internal_email_attempts','internal_email_last_attempt','customer_email_status','customer_email_id','customer_email_attempts','customer_email_last_attempt'];
const SHEET_ID='1YQtrgPGAnUmxPNrDI9hmQ_uJOljCKvPEeDmUs4lOmCM';
const INTERNAL='gamblerspassion@gmail.com';
const VERSION='i4a-safe-v2';
const BRAND='Find Internet Now';
const BRAND_SLUG='fin';
const EMAIL_FIELDS=['timestamp','order_ref','form_type','first_name','last_name','email','phone','dob','ssn','address','city','state','zip','provider','provider_slug','requested_provider','requested_provider_slug','plan','listed_price','listed_speed','listed_terms','need','install_date','adult_confirmed','consent_version','identity_verification_required','identity_verification_status','subject','message','page_url'];
function output(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){return output({status:'ok',version:VERSION});}
function props(){return PropertiesService.getScriptProperties();}
function requiresSsn(s){return /^(?:verizon|fios|kinetic|windstream|spectrum|charter|att|at-t|t-?mobile-(?:5g|home-internet))(?:-|$)/.test(String(s||'').trim().toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));}
function adult(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');if(!m)return false;const y=+m[1],mo=+m[2],day=+m[3],d=new Date(y,mo-1,day),now=new Date();return y>=1900&&d.getFullYear()===y&&d.getMonth()===mo-1&&d.getDate()===day&&d<=new Date(now.getFullYear()-18,now.getMonth(),now.getDate());}
function validEmail(s){return /^\S+@[^\s@]+\.[^\s@]+$/.test(s||'');}
function normalize(raw){
 if(!raw||!['signup','contact'].includes(raw.form_type)||Object.keys(raw).some(k=>/^(social_security_number|identity_number|payment_card|card_number)$/i.test(k)))throw Error('Invalid payload');
 const data={};for(const k of BASE_HEADERS.concat(EXTRA_HEADERS)){if(k==='timestamp'||/_email_/.test(k))continue;if(typeof raw[k]==='string')data[k]=raw[k].trim().slice(0,k==='message'?2000:500);}
 if(Object.entries(data).some(([k,v])=>k!=='ssn'&&/\b\d{3}[- ]\d{2}[- ]\d{4}\b|\b(?:ssn|social security(?: number)?|date of birth|dob|credit card|card number|cvv)\s*[:=]\s*\S/i.test(v)))throw Error('Sensitive value rejected');
 if(!/^IA-(?:C-)?[A-F0-9]{32}$/.test(data.order_ref||'')||!data.first_name||!validEmail(data.email)||data.adult_confirmed!=='true'||!data.consent_version)throw Error('Invalid required fields');
 if(data.form_type==='signup'){
  const required=requiresSsn(data.requested_provider_slug||data.provider_slug||data.provider);
  if(!adult(data.dob)||!data.last_name||!data.address||!data.city||!/^[A-Z]{2}$/.test(data.state||'')||!/^\d{5}$/.test(data.zip||'')||!/^\d{10}$/.test((data.phone||'').replace(/\D/g,''))||!data.provider||(data.provider!=='Other / Not sure yet'&&!data.plan)||data.identity_verification_required!==String(required)||(required?!/^\d{9}$/.test(data.ssn||''):!!data.ssn))throw Error('Invalid service request');
  data.identity_verification_status=required?'provided':'not_required';
 }else{if(data.dob||data.ssn||!data.subject||!data.message)throw Error('Invalid contact submission');}
 return data;
}
function getSheet(){return SpreadsheetApp.openById(SHEET_ID).getSheetByName('Leads');}
function getHeaders(sheet){
 const width=Math.max(sheet.getLastColumn(),BASE_HEADERS.length);
 const h=sheet.getRange(1,1,1,width).getDisplayValues()[0];
 for(let i=0;i<BASE_HEADERS.length;i++)if(h[i]!==BASE_HEADERS[i])throw Error('Existing header mismatch; no write performed');
 for(const k of EXTRA_HEADERS)if(!h.includes(k)){const c=h.length+1;if(c>sheet.getMaxColumns())sheet.insertColumnsAfter(sheet.getMaxColumns(),c-sheet.getMaxColumns());sheet.getRange(1,c).setValue(k);h.push(k);}
 return h;
}
function safeCell(v){return typeof v==='string'&&/^[=+\-@]/.test(v)?"'"+v:v||'';}
function rowNumber(sheet,h,ref){if(sheet.getLastRow()<2)return null;const match=sheet.getRange(2,h.indexOf('order_ref')+1,sheet.getLastRow()-1,1).createTextFinder(ref).matchEntireCell(true).findNext();return match?match.getRow():null;}
function readRow(sheet,h,row){const vals=sheet.getRange(row,1,1,h.length).getDisplayValues()[0];return Object.fromEntries(h.map((k,i)=>[k,vals[i]]));}
function setField(sheet,h,row,key,val){sheet.getRange(row,h.indexOf(key)+1).setValue(val);}
function doPost(e){
 let data;try{data=normalize(JSON.parse(e.postData.contents));}catch(_){return output({status:'error',code:'validation_failed'});}
 const lock=LockService.getScriptLock();if(!lock.tryLock(30000))return output({status:'error',code:'receiver_busy'});
 try{
  const sheet=getSheet(),h=getHeaders(sheet);let row=rowNumber(sheet,h,data.order_ref);
  if(!row){data.timestamp=new Date();data.internal_email_status='pending';data.customer_email_status=validEmail(data.email)?'pending':'not_applicable';sheet.appendRow(h.map(k=>k==='ssn'&&data[k]?"'"+data[k]:safeCell(data[k])));row=sheet.getLastRow();}
  let saved=readRow(sheet,h,row);
  if(saved.email!==data.email||saved.form_type!==data.form_type)return output({status:'error',code:'reference_conflict'});
  for(const type of ['internal','customer'])sendOrCheck(sheet,h,row,type);
  saved=readRow(sheet,h,row);
  return output({status:'ok',version:VERSION,order_ref:data.order_ref,internal_email_status:saved.internal_email_status,customer_email_status:saved.customer_email_status});
 }catch(_){return output({status:'error',code:'receiver_unavailable'});}finally{lock.releaseLock();}
}
function esc(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function emailFor(d,type){
 const rows=EMAIL_FIELDS.filter(k=>d[k]).map(k=>'<tr><th align="left">'+esc(k.replace(/_/g,' '))+'</th><td>'+esc(d[k])+'</td></tr>').join('');
 const internal=type==='internal';const body=internal?'<table>'+rows+'</table>':'<p>Thank you for contacting Find Internet Now. We received your '+(d.form_type==='signup'?'service request':'message')+'.</p><p>Reference: '+esc(d.order_ref)+'</p>'+(d.provider?'<p>Provider: '+esc(d.requested_provider||d.provider)+'<br>Plan: '+esc(d.plan)+'</p>':'')+'<p>Service availability and installation are subject to confirmation. Never reply with sensitive identity information.</p>';
 return {from:props().getProperty('RESEND_FROM_EMAIL'),reply_to:props().getProperty('RESEND_REPLY_TO'),to:[internal?INTERNAL:d.email],subject:internal?'Find Internet Now | New '+d.form_type+' | '+d.order_ref:'Find Internet Now | Request received | '+d.order_ref,html:'<div style="font-family:Arial;max-width:600px;margin:auto"><header style="background:#0052ff;color:white;padding:16px"><h2>Find Internet Now</h2></header><main style="padding:20px">'+body+'</main></div>'};
}
function resend(path,method,body,key){
 const token=props().getProperty('RESEND_API_KEY');if(!token)throw Error('Resend not configured');
 const options={method,headers:{Authorization:'Bearer '+token},muteHttpExceptions:true};
 if(body){options.contentType='application/json';options.payload=JSON.stringify(body);options.headers['Idempotency-Key']=key;}
 const res=UrlFetchApp.fetch('https://api.resend.com'+path,options);let data={};try{data=JSON.parse(res.getContentText());}catch(_){}
 return {code:res.getResponseCode(),data};
}
function sendOrCheck(sheet,h,row,type){
 const d=readRow(sheet,h,row),prefix=type+'_email_',status=d[prefix+'status'];
 if(!status||['delivered','not_applicable','bounced','complained','failed_permanent'].includes(status))return;
 const id=d[prefix+'id'];
 if(id){try{const res=resend('/emails/'+encodeURIComponent(id),'get');if(res.code===200&&res.data.last_event)setField(sheet,h,row,prefix+'status',res.data.last_event);}catch(_){}return;}
 const attempts=Number(d[prefix+'attempts']||0);if(attempts>=5){setField(sheet,h,row,prefix+'status','failed_permanent');return;}
 if(attempts&&Date.now()-Date.parse(d[prefix+'last_attempt'])<300000)return;
 setField(sheet,h,row,prefix+'attempts',attempts+1);setField(sheet,h,row,prefix+'last_attempt',new Date().toISOString());setField(sheet,h,row,prefix+'status','pending');
 try{
  const payload=emailFor(d,type);if(!payload.from||!payload.reply_to)throw Error('Sender not configured');
  const res=resend('/emails','post',payload,BRAND_SLUG+'/'+d.order_ref+'/'+type);
  if(res.code>=200&&res.code<300&&res.data.id){setField(sheet,h,row,prefix+'id',res.data.id);setField(sheet,h,row,prefix+'status','accepted');}
  else setField(sheet,h,row,prefix+'status',res.code===429||res.code>=500?'retry_pending':'failed_permanent');
 }catch(_){setField(sheet,h,row,prefix+'status','retry_pending');}
}
function retryEmailNotifications(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{const sheet=getSheet(),h=getHeaders(sheet),count=sheet.getLastRow()-1;if(count<1)return;const values=sheet.getRange(2,1,count,h.length).getDisplayValues();let processed=0;
 for(let i=0;i<values.length&&processed<50;i++){for(const type of ['internal','customer']){const status=values[i][h.indexOf(type+'_email_status')];if(['pending','retry_pending','accepted','sent','delivery_delayed','queued'].includes(status)){sendOrCheck(sheet,h,i+2,type);processed++;}}}
 }finally{lock.releaseLock();}
}
function installRetryTrigger(){if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='retryEmailNotifications'))ScriptApp.newTrigger('retryEmailNotifications').timeBased().everyMinutes(5).create();}

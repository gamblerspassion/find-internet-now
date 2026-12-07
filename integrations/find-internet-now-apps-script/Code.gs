/**
 * Find Internet Now independent Apps Script receiver (V8 runtime).
 * Derived from the owner-supplied Internet 4 ALL script; no changes to I4A.
 * Open from the FIN spreadsheet, paste the private copy, run testEmail once, then deploy.
 * No manually configured Script Properties or receiver token. The bound spreadsheet ID is saved automatically.
 * Repository copy intentionally has a placeholder for the private Resend API key.
 */
var RESEND_API_KEY = 'PASTE_PRIVATE_RESEND_KEY_HERE';
var NOTIFY_EMAIL = 'gamblerspassion@gmail.com';
var FROM_EMAIL = 'Find Internet Now <support@stance-marketing.com>';
var SHEET_NAME = 'Leads';
var VERSION = 'fin-receiver-v1';
var HEADERS = ['timestamp','first_name','last_name','address','city','state','zip','email','phone','dob','ssn','install_date','provider','plan','need','form_type','subject','message','page_url','order_ref','source','geoLocation','additional_services','requested_provider_slug','internal_email_status','internal_email_id','email_attempted_at'];
function props(){return PropertiesService.getScriptProperties();}
function json(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
function resultError(code){return json({status:'error',version:VERSION,code:code});}
function doGet(){return json({status:'ok',version:VERSION,message:'Find Internet Now lead endpoint is running.'});}
function str(value,max){return typeof value==='string'?value.trim().slice(0,max||500):'';}
function safeCell(value){var v=String(value==null?'':value);return /^[\s]*[=+\-@]/.test(v)?"'"+v:v;}
function escaped(value){return String(value==null?'':value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function mdy(value){var s=str(value,20),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?m[2]+'/'+m[3]+'/'+m[1]:s;}
function timestamp(){return Utilities.formatDate(new Date(),'America/New_York','MM/dd/yyyy hh:mm:ss a z');}
function validate(d){
 if(!d||typeof d!=='object'||Array.isArray(d)||d.source!=='FindInternetNow'||d.consent!==true||!['signup','contact'].includes(d.form_type))return false;
 if(!/^(?:IA-[A-F0-9]{32}|FIN-[A-F0-9]{8})$/.test(str(d.order_ref,40)))return false;
 if(!str(d.first_name,60)||!str(d.address,250)||!/^\d{5}$/.test(str(d.zip,5)))return false;
 var email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(d.email,150)),phone=/^\d{10,15}$/.test(str(d.phone,25).replace(/\D/g,''));
 if(d.form_type==='contact'){d.ssn='';d.dob='';return email||phone;}
 if(!email||!phone||!str(d.last_name,60)||!str(d.city,100)||!(/^[A-Z]{2}$/.test(str(d.state,2))))return false;
 var dob=str(d.dob,20),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
 if(!m)return false;
 var dt=new Date(Date.UTC(+m[1],+m[2]-1,+m[3])),today=Utilities.formatDate(new Date(),'America/New_York','yyyy-MM-dd').split('-');
 if(+m[1]<1900||dt.getUTCFullYear()!==+m[1]||dt.getUTCMonth()!==+m[2]-1||dt.getUTCDate()!==+m[3]||dob>(+today[0]-18)+'-'+today[1]+'-'+today[2])return false;
 var slug=str(d.requested_provider_slug||d.provider_slug||d.provider,120).toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-');
 if(slug==='tmobile')slug='t-mobile-home-internet';if(slug==='t-mobile-fiber')slug='metronet';
 var required=/^(?:verizon|fios|kinetic|windstream|spectrum|charter|att|at-t|t-?mobile-(?:5g|home-internet))(?:-|$)/.test(slug);
 if(d.identity_verification_required!==undefined&&String(d.identity_verification_required)!==String(required))return false;
 if(required){if(d.identity_verification_required!=='true'||d.identity_verification_status!=='provided'||!/^\d{9}$/.test(str(d.ssn,11)))return false;}else d.ssn='';
 if(str(d.provider_slug,100)&&(!str(d.plan,120)||/recommend a plan|request a recommendation/i.test(d.plan)))return false;
 return true;
}
function sheetFor(){
 // A bound Google Sheet can initialize itself on its first successful POST.
 var id=props().getProperty('SPREADSHEET_ID');
 var ss=id?SpreadsheetApp.openById(id):SpreadsheetApp.getActiveSpreadsheet();
 if(!ss)throw Error('spreadsheet_unavailable');
 var sh=ss.getSheetByName(SHEET_NAME)||ss.insertSheet(SHEET_NAME);
 if(sh.getLastRow()===0){
   if(sh.getMaxColumns()<HEADERS.length)sh.insertColumnsAfter(sh.getMaxColumns(),HEADERS.length-sh.getMaxColumns());
   sh.getRange(1,1,1,HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#087d4b').setFontColor('#ffffff');
   sh.setFrozenRows(1);
 }else{
   var current=sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0];
   if(current[0]!=='timestamp')throw Error('unexpected_schema');
   var present=current.filter(function(k){return k!=='';});
   if(present.length!==Array.from(new Set(present)).length)throw Error('duplicate_headers');
   var missing=HEADERS.filter(function(k){return current.indexOf(k)===-1;});
   if(missing.length){
     var target=current.length+missing.length;
     if(sh.getMaxColumns()<target)sh.insertColumnsAfter(sh.getMaxColumns(),target-sh.getMaxColumns());
     sh.getRange(1,current.length+1,1,missing.length).setValues([missing]).setFontWeight('bold').setBackground('#087d4b').setFontColor('#ffffff');
   }
 }
 return sh;
}
function headerNames(sh){return sh.getRange(1,1,1,sh.getLastColumn()).getDisplayValues()[0];}
function col(k,sh){if(!sh)return HEADERS.indexOf(k)+1;var i=headerNames(sh).indexOf(k);if(i<0)throw Error('missing_header_'+k);return i+1;}
function sameRequest(a,b){
 var keys=['form_type','first_name','last_name','address','city','state','zip','email','phone','dob','ssn','provider','plan','need','install_date','additional_services'];
 return keys.every(function(k){var x=String(a[k]||''),y=String(b[k]||'');if(k==='dob'||k==='install_date')return mdy(x)===mdy(y);return x.replace(/^'(?=[=+@-])/,'')===y;});
}
function rowFor(sh,ref){if(sh.getLastRow()<2)return 0;var hit=sh.getRange(2,col('order_ref',sh),sh.getLastRow()-1,1).createTextFinder(ref).matchEntireCell(true).findNext();return hit?hit.getRow():0;}
function getRecord(sh,row){var names=headerNames(sh),values=sh.getRange(row,1,1,names.length).getDisplayValues()[0],d={};HEADERS.forEach(function(k){var i=names.indexOf(k);d[k]=i<0?'':values[i];});return d;}
function saveNew(sh,d){
 var names=headerNames(sh);
 var values=names.map(function(k){
 if(HEADERS.indexOf(k)<0)return '';
 if(k==='timestamp')return timestamp();if(k==='internal_email_status')return 'pending';
 if(k==='internal_email_id'||k==='email_attempted_at')return '';
 if(k==='dob'||k==='install_date')return mdy(d[k]);
 return safeCell(d[k]||'');
 });
 var row=sh.getLastRow()+1;sh.getRange(row,1,1,names.length).setNumberFormat('@').setValues([values]);SpreadsheetApp.flush();return row;
}
function notification(d){
 var signup=d.form_type==='signup',title='Find Internet Now — '+(signup?'New Service Request':'New Internet Inquiry');
 var subject='FIN | '+(signup?'New service request':'New inquiry')+(d.provider?' | '+str(d.provider,100):'')+' | '+str(d.first_name,60)+' '+str(d.last_name,60);
 var sections=[['Customer',[['Name',[d.first_name,d.last_name].filter(Boolean).join(' ')],['Phone',d.phone],['Email',d.email]]],['Internet service',[['Provider',d.provider],['Plan',d.plan],['Service address',[d.address,d.city,[d.state,d.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')],['Preferred installation',mdy(d.install_date)],['Reason for request',d.need],['Additional services',d.additional_services||'None']]],['Request information',[['Visitor location (approx.)',d.geoLocation||'Unavailable'],['Received',d.timestamp],['Reference',d.order_ref],['Source','Find Internet Now'],['Page',d.page_url]]]];
 if(signup)sections[0][1].push(['Date of birth',mdy(d.dob)],['SSN',d.ssn||'']);
 var html='<div style="max-width:620px;margin:auto;font:15px Arial,sans-serif;color:#14212b"><div style="padding:20px;background:#087d4b;color:white;border-radius:10px 10px 0 0"><strong style="font-size:20px">Find Internet Now</strong><br>'+escaped(signup?'New service request':'New internet inquiry')+'</div><div style="border:1px solid #d5dfdc;padding:20px">';
 var plain=[title];
 sections.forEach(function(section){html+='<h3 style="color:#08613f;border-bottom:1px solid #d5dfdc;padding-bottom:5px">'+escaped(section[0])+'</h3><table style="width:100%;border-collapse:collapse">';plain.push('\n'+section[0]);section[1].forEach(function(pair){if(!pair[1])return;html+='<tr><td style="padding:7px 10px 7px 0;vertical-align:top;font-weight:bold;width:36%">'+escaped(pair[0])+'</td><td style="padding:7px 0;overflow-wrap:anywhere">'+escaped(pair[1])+'</td></tr>';plain.push(pair[0]+': '+pair[1]);});html+='</table>';});
 html+='</div></div>';
 return {from:FROM_EMAIL,to:[NOTIFY_EMAIL],subject:subject,html:html,text:plain.join('\n')};
}
function sendInternal(sh,row,d){
 // Email delivery never determines whether the customer's row is saved.
 var prior=d.internal_email_status||'pending';
 if(['accepted','gmail_sent','uncertain','sending'].indexOf(prior)>=0)return prior==='sending'?'uncertain':prior;
 sh.getRange(row,col('internal_email_status',sh)).setValue('sending');
 sh.getRange(row,col('email_attempted_at',sh)).setValue(new Date().toISOString());
 SpreadsheetApp.flush();
 var mail=notification(d),key=RESEND_API_KEY,status='failed',emailId='';
 var resendDefiniteFailure=!key||key==='PASTE_PRIVATE_RESEND_KEY_HERE';
 if(!resendDefiniteFailure){
   status='uncertain';
   try{
     var res=UrlFetchApp.fetch('https://api.resend.com/emails',{
       method:'post',contentType:'application/json',
       headers:{Authorization:'Bearer '+key,'Idempotency-Key':'fin/'+d.order_ref+'/internal'},
       payload:JSON.stringify(mail),muteHttpExceptions:true
     });
     var http=res.getResponseCode();
     if(http>=200&&http<300){
       status='accepted';
       try{emailId=str(JSON.parse(res.getContentText()).id,100);}catch(ignore){}
     }else if(http>=400&&http<500&&http!==408&&http!==409){
       resendDefiniteFailure=true;status='failed';
     }
   }catch(err){
     // Timeout or network uncertainty: do not risk a duplicate Gmail notification.
     Logger.log('Resend status uncertain for '+d.order_ref);
   }
 }
 if(resendDefiniteFailure){
   try{
     GmailApp.sendEmail(NOTIFY_EMAIL,mail.subject,mail.text,{htmlBody:mail.html});
     status='gmail_sent';
   }catch(err){
     status='failed';
     Logger.log('Gmail fallback failed for '+d.order_ref+': '+String(err));
   }
 }
 sh.getRange(row,col('internal_email_status',sh)).setValue(status);
 if(emailId)sh.getRange(row,col('internal_email_id',sh)).setValue(emailId);
 SpreadsheetApp.flush();
 return status;
}
function doPost(e){
 var lock=LockService.getScriptLock(),locked=false;
 try{
 var raw=e&&e.postData&&e.postData.contents;if(typeof raw!=='string'||raw.length>24000)return resultError('validation_failed');
 var d;try{d=JSON.parse(raw);}catch(ignore){return resultError('validation_failed');}
 if(!validate(d))return resultError('validation_failed');
 if(!lock.tryLock(10000))return resultError('busy');locked=true;
 var sh=sheetFor(),row=rowFor(sh,d.order_ref);
 if(row&&!sameRequest(getRecord(sh,row),d))return resultError('reference_conflict');
 if(!row)row=saveNew(sh,d);
 var record=getRecord(sh,row),status='failed';
 try{status=sendInternal(sh,row,record);}catch(mailErr){
   Logger.log('Notification error after saved row '+row+': '+String(mailErr));
   try{sh.getRange(row,col('internal_email_status',sh)).setValue('failed');}catch(ignore){}
 }
 return json({status:'ok',version:VERSION,order_ref:d.order_ref,sheet_saved:true,sheet_row:row,internal_email_status:status,customer_email_status:'disabled'});
 }catch(err){var code=String(err&&err.message||'');Logger.log('FIN receiver error: '+code);return resultError(['unexpected_schema','duplicate_headers','spreadsheet_unavailable'].indexOf(code)>=0?code:'receiver_error');}finally{if(locked)lock.releaseLock();}
}
/** Owner-run retry of definite failures only. Uncertain/sending must be reconciled in Resend first. */
function retryFailedNotifications(){
 var lock=LockService.getScriptLock();if(!lock.tryLock(10000))return;
 try{var sh=sheetFor(),count=0;for(var row=2;row<=sh.getLastRow()&&count<15;row++){var d=getRecord(sh,row);if(['pending','failed','not_configured'].includes(d.internal_email_status)){sendInternal(sh,row,d);count++;}}}finally{lock.releaseLock();}
}
/** Manual synthetic test: writes one clearly marked FIN QA record and emails the owner only. */
function testEmail(){
 var ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw Error('Open the script through Extensions > Apps Script in your FIN spreadsheet.');
 props().setProperty('SPREADSHEET_ID',ss.getId());
 var ref='FIN-'+Utilities.getUuid().replace(/-/g,'').slice(0,8).toUpperCase();
 var data={form_type:'contact',order_ref:ref,source:'FindInternetNow',consent:true,first_name:'Synthetic QA',last_name:'DO NOT PROCESS',email:'qa@example.com',phone:'5135550100',address:'123 Example Street',city:'Cincinnati',state:'OH',zip:'45240',provider:'Frontier',plan:'QA TEST ONLY',need:'Synthetic test — no order',page_url:'https://findinternetnow.com/',geoLocation:'Cincinnati, Ohio (synthetic)'};
 var sh=sheetFor(),before=sh.getLastRow();
 var result=JSON.parse(doPost({postData:{contents:JSON.stringify(data)}}).getContent());
 if(result.status!=='ok'||result.sheet_saved!==true||result.order_ref!==ref)throw Error('FAIL: Spreadsheet did not acknowledge synthetic request: '+JSON.stringify(result));
 var written=rowFor(sh,ref);
 if(!written||written<=before)throw Error('FAIL: Synthetic request row not found');
 var again=JSON.parse(doPost({postData:{contents:JSON.stringify(data)}}).getContent());
 if(again.status!=='ok'||sh.getLastRow()!==written)throw Error('FAIL: Repeat submission created a duplicate or failed');
 var persisted=getRecord(sh,written);
 if(persisted.first_name!=='Synthetic QA'||persisted.order_ref!==ref)throw Error('FAIL: Spreadsheet readback does not match');
 Logger.log(JSON.stringify({result:'PASS',headers:headerNames(sh).length,saved_row:written,order_ref:ref,duplicate_prevented:true,internal_email_status:result.internal_email_status,customer_email_status:'disabled'}));
 if(['accepted','gmail_sent'].indexOf(result.internal_email_status)<0)throw Error('SHEET PASS, EMAIL NOT CONFIRMED: '+result.internal_email_status);
 return result;
}

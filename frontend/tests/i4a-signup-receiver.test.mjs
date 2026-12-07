import test from 'node:test';import assert from 'node:assert/strict';import {signupReceiverPayload,submitSignupReceiver,parseSignupAcknowledgement} from '../../netlify/functions/i4a-signup-receiver.mjs';
const ref='IA-1234567890ABCDEF1234567890ABCDEF';
const input={order_ref:ref,name:'Example Test',dob:'1990-01-01',email:'test@example.com',phone:'5135550100',street:'Example Street',city:'Cincinnati',state:'OH',zip:'45240',provider:'Frontier',providerId:'frontier',planName:'Fiber',consent:true};
const endpoint='https://script.google.com/macros/s/TEST_ONLY/exec';
test('same receiver fields and provider-conditional required identity rules as Internet 4 ALL',()=>{
 const lead=signupReceiverPayload(input);assert.equal(lead.order_ref,ref);assert.equal(lead.form_type,'signup');assert.equal(lead.source,'FindInternetNow');assert.equal(lead.identity_verification_status,'not_required');assert.equal(lead.identity_entry_complete,false);assert.equal('ssn' in lead,false);
 for(const providerId of ['verizon','kinetic','spectrum','att','tmobile']){
  const providerInput={...input,providerId,ssn:'123456789',identity_entry_complete:true,identity_verification_required:'true'};
  const result=signupReceiverPayload(providerInput);assert.ok(result,providerId);assert.equal(result.ssn,'123456789');assert.equal(result.identity_verification_status,'provided');assert.equal(result.identity_verification_required,'true');assert.equal(result.identity_entry_complete,true);
  assert.equal(signupReceiverPayload({...providerInput,ssn:'12345678'}),null);assert.equal(signupReceiverPayload({...providerInput,ssn:undefined}),null);
 }
 assert.equal(signupReceiverPayload({...input,ssn:'123456789'}),null);
 assert.equal(signupReceiverPayload({...input,dob:''}),null);
 assert.equal(signupReceiverPayload({...input,social_security_number:'123456789'}),null);
});
test('receiver requires exact acknowledgement and reports internal/customer mail statuses',async()=>{
 const lead=signupReceiverPayload({...input,providerId:'verizon',ssn:'123456789',identity_entry_complete:true});let count=0;
 const result=await submitSignupReceiver(lead,{endpoint,fetcher:async(_url,opts)=>{
  count++;const forwarded=JSON.parse(opts.body);assert.equal(forwarded.ssn,'123456789');assert.equal(forwarded.identity_entry_complete,true);assert.equal(forwarded.source,'FindInternetNow');assert.equal(forwarded.dob,'1990-01-01');assert.equal(forwarded.order_ref,ref);
  for(const key of ['first_name','last_name','email','phone','address','city','state','zip','provider','plan','need','install_date','subject','message','identity_verification_required','identity_verification_status'])assert.ok(Object.hasOwn(forwarded,key),key);
  return {ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:ref,internal_email_status:'accepted',customer_email_status:'accepted'})};
 }});
 assert.equal(count,1);assert.equal(result.statusCode,202);const ack=JSON.parse(result.body);assert.equal(ack.internal_email_status,'accepted');assert.equal(ack.customer_email_status,'accepted');
});
test('unknown or mismatched receipt cannot show success',async()=>{for(const value of [{}, {status:'ok',version:'i4a-safe-v2',order_ref:'wrong'}]){const r=await submitSignupReceiver(signupReceiverPayload(input),{endpoint,fetcher:async()=>({ok:true,json:async()=>value})});assert.equal(r.statusCode,503);assert.equal(JSON.parse(r.body).receipt,ref);}});

test('legacy positive receiver acknowledgements correctly advance to confirmation',async()=>{
 const lead=signupReceiverPayload(input);
 for(const body of ['{"status":"ok"}','{"status":"success"}','{"success":true}','{"ok":true}','OK']){
  const r=await submitSignupReceiver(lead,{endpoint,fetcher:async()=>({ok:true,text:async()=>body})});
  assert.equal(r.statusCode,202,body);assert.equal(JSON.parse(r.body).receipt,lead.order_ref);
 }
});
test('empty, error, HTML, and mismatched receipt responses never show false confirmation',()=>{
 for(const body of ['', '<html>Sign in</html>', '{"status":"error"}','{"status":"ok","order_ref":"OTHER"}','{"status":"ok","version":"i4a-safe-v2"}','{}','{"success":false}']){
  assert.equal(parseSignupAcknowledgement(body,ref).acknowledged,false,body);
 }
});

test('every signup requires an actual provider and plan',()=>{
 assert.equal(signupReceiverPayload({...input,planName:''}),null);
 assert.equal(signupReceiverPayload({...input,planName:'Please recommend a plan'}),null);
 assert.equal(signupReceiverPayload({...input,providerId:'',provider:'',planName:''}),null);
 assert.equal(signupReceiverPayload({...input,providerId:'__guided__',provider:'Help me choose'}),null);
 assert.equal(signupReceiverPayload({...input,provider:'Not sure'}),null);
 assert.equal(signupReceiverPayload({...input,planName:'Help me choose a plan'}),null);
});

import test from 'node:test';import assert from 'node:assert/strict';import {signupReceiverPayload,submitSignupReceiver} from '../../netlify/functions/i4a-signup-receiver.mjs';
const ref='IA-1234567890ABCDEF1234567890ABCDEF';
const input={order_ref:ref,name:'Example Test',dob:'1990-01-01',email:'test@example.com',phone:'5135550100',street:'Example Street',city:'Cincinnati',state:'OH',zip:'45240',provider:'Frontier',providerId:'frontier',planName:'Fiber',consent:true};
const endpoint='https://script.google.com/macros/s/TEST_ONLY/exec';
test('same receiver fields and source identifier',()=>{const lead=signupReceiverPayload(input);assert.equal(lead.order_ref,ref);assert.equal(lead.form_type,'signup');assert.equal(lead.source,'FindInternetNow');assert.equal(lead.adult_confirmed,'true');assert.equal(lead.identity_verification_status,'not_required');assert.equal(lead.provider,'Frontier');assert.equal(signupReceiverPayload({...input,providerId:'verizon'}),null);const required=signupReceiverPayload({...input,providerId:'verizon',identity_entry_complete:true});assert.equal(required.identity_verification_status,'pending_provider');assert.equal(required.identity_verification_required,'true');assert.ok(!('ssn' in required));assert.equal(signupReceiverPayload({...input,providerId:'verizon',identity_entry_complete:true,ssn:'000-00-0000'}),null);assert.equal(signupReceiverPayload({...input,dob:''}),null);});
test('exact receiver acknowledgement, one POST, no Blobs dependency',async()=>{let count=0;const lead=signupReceiverPayload(input);const r=await submitSignupReceiver(lead,{endpoint,fetcher:async(url,opts)=>{count++;assert.equal(opts.method,'POST');assert.equal(JSON.parse(opts.body).order_ref,ref);return {ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:ref,internal_email_status:'sent',customer_email_status:'sent'})};}});assert.equal(count,1);assert.equal(r.statusCode,202);assert.equal(JSON.parse(r.body).customer_email_status,'sent');});
test('unknown or mismatched receipt cannot show success',async()=>{for(const value of [{ok:true},{status:'ok',version:'i4a-safe-v2',order_ref:'wrong'}]){const r=await submitSignupReceiver(signupReceiverPayload(input),{endpoint,fetcher:async()=>({ok:true,json:async()=>value})});assert.equal(r.statusCode,503);assert.equal(JSON.parse(r.body).receipt,ref);}});

test('the full non-identity request reaches the existing receiver with email status reporting',async()=>{
 const lead=signupReceiverPayload({...input,providerId:'verizon',identity_entry_complete:true});
 const expected=['form_type','order_ref','first_name','last_name','phone','email','address','city','state','zip','provider','plan','need','dob','install_date','subject','message','source','site_source','consent'];
 for(const key of expected)assert.ok(Object.hasOwn(lead,key),key);
 const result=await submitSignupReceiver(lead,{endpoint,fetcher:async(_url,opts)=>{
 const forwarded=JSON.parse(opts.body);
 for(const key of expected)assert.ok(Object.hasOwn(forwarded,key),key);
 assert.equal(forwarded.identity_verification_status,'pending_provider');
 assert.ok(!('ssn' in forwarded));
 return {ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:lead.order_ref,internal_email_status:'sent',customer_email_status:'sent'})};
 }});
 assert.equal(result.statusCode,202);
 assert.equal(JSON.parse(result.body).internal_email_status,'sent');
 assert.equal(JSON.parse(result.body).customer_email_status,'sent');
});

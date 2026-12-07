import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const code=fs.readFileSync(new URL('../../integrations/find-internet-now-apps-script/Code.gs',import.meta.url),'utf8');
const config={NOTIFY_EMAIL:'owner@example.com',FROM_EMAIL:'Find Internet Now <sender@example.com>',RESEND_API_KEY:'synthetic-key',FIN_RECEIVER_SECRET:'synthetic-secret-only-for-unit-tests'};
const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>config[k]||''})},Utilities:{formatDate:()=> '2026-12-07'},ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({getContent:()=>text,setMimeType(){return this;}})}});
vm.runInContext(code,ctx);
test('independent owner-only email includes the original application fields, visitor location and optional interests',()=>{
 const p=ctx.notification({form_type:'signup',first_name:'QA',last_name:'Sample',email:'customer@example.com',phone:'2025550100',ssn:'000000000',dob:'1990-01-01',provider:'Spectrum',plan:'Internet 500',address:'123 Example St',city:'Example',state:'OH',zip:'45240',geoLocation:'Cincinnati, Ohio',additional_services:'Home security',order_ref:'IA-1234567890ABCDEF1234567890ABCDEF'});
 assert.deepEqual(Array.from(p.to),['owner@example.com']);
 assert.match(p.subject,/FIN/);assert.match(p.html,/Cincinnati, Ohio/);assert.match(p.html,/Home security/);assert.match(p.html,/Date of birth/);assert.match(p.html,/01\/01\/1990/);assert.match(p.html,/SSN/);assert.match(p.html,/000000000/);
 assert.match(p.text,/SSN: 000000000/);assert.match(p.text,/Date of birth: 01\/01\/1990/);
 assert.doesNotMatch(code,/function sendConfirmation/);
});
test('receiver mirrors the current provider identity rules, including T-Mobile 5G versus fiber',()=>{
 const b={source:'FindInternetNow',consent:true,form_type:'signup',order_ref:'IA-1234567890ABCDEF1234567890ABCDEF',first_name:'QA',last_name:'Test',address:'123 Example St',zip:'45240',city:'Example',state:'OH',email:'customer@example.com',phone:'2025550100',dob:'1990-01-01',plan:'Internet Plan'};
 for(const slug of ['tmobile','t-mobile-home-internet','spectrum','verizon-fios','att-fiber','kinetic']){assert.equal(ctx.validate({...b,provider_slug:slug,requested_provider_slug:slug,ssn:'000000000',identity_verification_required:'true'}),true,slug);assert.equal(ctx.validate({...b,provider_slug:slug,ssn:'',identity_verification_required:'true'}),false,slug);}
 for(const slug of ['t-mobile-fiber','metronet','frontier','brightspeed'])assert.equal(ctx.validate({...b,provider_slug:slug,requested_provider_slug:slug,identity_verification_required:'false'}),true,slug);
});
test('public health check exposes only receiver identity and no credentials',()=>{const res=JSON.parse(ctx.doGet().getContent());assert.equal(res.version,'fin-receiver-v1');assert.equal(res.status,'ok');assert.doesNotMatch(JSON.stringify(res),/synthetic-secret|synthetic-key/);});

test('notification omits unavailable identity fields rather than inventing them',()=>{const p=ctx.notification({form_type:'contact',first_name:'QA',email:'customer@example.com',geoLocation:'Example, Ohio'});assert.deepEqual(Array.from(p.to),['owner@example.com']);assert.doesNotMatch(p.text,/SSN:|Date of birth:/);});

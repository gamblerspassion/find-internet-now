import {beforeEach} from 'node:test';
import {resetLeadDedupForTests} from '../../netlify/functions/lead-dedup.mjs';
beforeEach(resetLeadDedupForTests);
import test from 'node:test';
import assert from 'node:assert/strict';
import { handler as order } from '../../netlify/functions/order-request.mjs';
import { handler as inquiry } from '../../netlify/functions/internet-inquiry.mjs';
import { makeLead } from '../../netlify/functions/internet4all-sheet.mjs';
const saved=process.env.FIN_INTERNET4ALL_WEBHOOK_URL;
const data={order_ref:'IA-1234567890ABCDEF1234567890ABCDEF',dob:'1990-01-01',name:'Sample Shopper',email:'shopper@example.com',phone:'513-555-0100',street:'123 Example Road',unit:'Apt 2',city:'Dallas',state:'TX',zip:'75201',provider:'Xfinity',providerId:'xfinity',planId:'fiber-500',planName:'Fiber 500',consent:true,website:''};
const event=(body=data)=>({httpMethod:'POST',headers:{origin:'https://findinternetnow.com',host:'findinternetnow.com'},body:JSON.stringify(body)});
const parse=async(handler,e)=>{const r=await handler(e);return{code:r.statusCode,body:JSON.parse(r.body)}};
test('order endpoint validates origin, required fields, consent and bot trap',async()=>{
  assert.equal((await parse(order,{...event(),httpMethod:'GET'})).code,405);
  for(const payload of [{...data,zip:'75'},{...data,email:'nope'},{...data,phone:''},{...data,consent:false},{...data,website:'spam'}])
    assert.equal((await parse(order,event(payload))).code,400);
  assert.equal((await parse(order,{...event(),headers:{origin:'https://example.com',host:'findinternetnow.com'}})).code,403);
});
test('invalid webhook override returns unavailable without claiming Sheet delivery',async()=>{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='not-a-url';delete process.env.INTERNET4ALL_LEAD_WEBHOOK_URL;delete process.env.PUBLIC_LEAD_WEBHOOK_URL;
  const res=await parse(order,event());assert.equal(res.code,503);assert.equal(res.body.status,'error');
});
test('rejects HTTPS webhooks that do not point to existing Google Apps Script endpoint',async()=>{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://example.com/malicious';
  assert.equal((await parse(order,event())).code,503);
});
test('original Internet4All field names, receipt prefix and FindInternetNow source survive forwarding',async()=>{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';
  const old=globalThis.fetch;let call;
  try{
    globalThis.fetch=async(url,opts)=>{call={url:String(url),opts,lead:JSON.parse(opts.body)};return{ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:call.lead.order_ref})};};
    const r=await parse(order,event());
    assert.equal(r.code,202);assert.equal(r.body.status,'request_received');
    assert.equal(r.body.destination,'existing_internet4all_sheet');assert.equal(r.body.sheet_write_confirmed,false);assert.equal(r.body.sheet_acknowledged,true);
    assert.match(r.body.receipt,/^IA-[A-F0-9]{32}$/);assert.equal(r.body.order_status,'not_placed');
    assert.match(call.url,/script\.google\.com\/macros\/s\/ABC123\/exec/);
    assert.match(call.opts.headers['Content-Type'],/text\/plain/);
    assert.equal(call.lead.form_type,'signup');assert.equal(call.lead.order_ref,r.body.receipt);
    assert.equal(call.lead.source,'FindInternetNow');assert.equal(call.lead.site_source,'FindInternetNow');
    assert.equal(call.lead.email,data.email);assert.equal(call.lead.phone,data.phone);
    assert.equal(call.lead.address,'123 Example Road Apt 2');assert.equal(call.lead.plan,'Fiber 500');
    assert.match(call.lead.subject,/FindInternetNow/);assert.match(call.lead.requested_provider,/FindInternetNow/);
    assert.ok(!('ssn' in call.lead));
  }finally{globalThis.fetch=old;}
});
test('a webhook error body or HTML response never produces false success',async()=>{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';const old=globalThis.fetch;
  try{
    for(const body of ['{"status":"error","message":"denied"}','<!doctype html><html>Sign in</html>']){
      resetLeadDedupForTests();globalThis.fetch=async()=>({ok:true,text:async()=>body});
      assert.equal((await parse(order,event())).code,503);
    }
    resetLeadDedupForTests();globalThis.fetch=async()=>({ok:false,status:500,text:async()=>''});
    assert.equal((await parse(order,event())).code,503);
  }finally{globalThis.fetch=old;}
});
test('short inquiry forwards to same existing Apps Script with contact form type and source marker',async()=>{
  process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';const old=globalThis.fetch;let lead;
  try{
    globalThis.fetch=async(url,opts)=>{lead=JSON.parse(opts.body);return{ok:true,text:async()=>'{"ok":true}'};};
    const r=await parse(inquiry,event());assert.equal(r.code,202);assert.equal(r.body.status,'received');
    assert.equal(lead.form_type,'contact');assert.equal(lead.source,'FindInternetNow');assert.match(lead.order_ref,/^FIN-/);
  }finally{globalThis.fetch=old;}
});
test('same source marker and consistent field mapping for every submission',()=>{
  const lead=makeLead(data,{receipt:'FIN-TEST1234'});
  for(const col of ['form_type','order_ref','first_name','last_name','address','city','state','zip','email','phone','provider','plan','need','page_url','requested_provider','requested_provider_slug'])assert.ok(col in lead,col);
  assert.equal(lead.page_url,'https://findinternetnow.com/');
});
process.on('exit',()=>{if(saved===undefined)delete process.env.FIN_INTERNET4ALL_WEBHOOK_URL;else process.env.FIN_INTERNET4ALL_WEBHOOK_URL=saved;});

test('malformed ZIP or state cannot become a valid order; empty acknowledgement never succeeds',async()=>{
 const old=globalThis.fetch; const prev=process.env.FIN_INTERNET4ALL_WEBHOOK_URL;
 process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';
 try{
  let calls=0;globalThis.fetch=async()=>{calls++;return {ok:true,text:async()=>''}};
  for(const input of [{zip:'752019'},{zip:'75201abc'},{state:'TXbad'},{state:'XX'}])assert.equal((await parse(order,event({...data,...input}))).code,400);
  assert.equal(calls,0);
  assert.equal((await parse(order,event())).code,503);assert.equal(calls,1);
  assert.match(makeLead(data,{receipt:'FIN-TEST1234'}).message,/Plan ID: fiber-500/);
 }finally{globalThis.fetch=old;if(prev===undefined)delete process.env.FIN_INTERNET4ALL_WEBHOOK_URL;else process.env.FIN_INTERNET4ALL_WEBHOOK_URL=prev;}
});
test('concurrent and sequential repeats use the same receiver reference and write only one row',async()=>{
 const old=globalThis.fetch;process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';let calls=0;
 try{const rows=new Map();globalThis.fetch=async(url,opts)=>{calls++;const payload=JSON.parse(opts.body);if(!rows.has(payload.order_ref))rows.set(payload.order_ref,payload);return {ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:payload.order_ref})}};const [a,b]=await Promise.all([parse(order,event()),parse(order,event())]);const c=await parse(order,event());assert.equal(a.code,202);assert.equal(a.body.receipt,b.body.receipt);assert.equal(a.body.receipt,c.body.receipt);assert.equal(rows.size,1);assert.equal((await parse(order,event({...data,order_ref:'IA-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',additionalServices:{mobile:{interested:true}}}))).code,202);assert.equal(rows.size,2);assert.ok(calls>=2);}finally{globalThis.fetch=old;}
});
test('uncertain delivery retains the reference on an explicit retry; missing origin and formula inputs are rejected',async()=>{
 const old=globalThis.fetch;process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';let calls=0;
 try{globalThis.fetch=async()=>{calls++;throw Error('timeout')};assert.equal((await parse(order,{...event(),headers:{}})).code,403);assert.equal((await parse(order,event({...data,name:'=SUM(1,2)'}))).code,400);const a=await parse(order,event()),b=await parse(order,event());assert.equal(a.code,503);assert.equal(a.body.status,'delivery_unconfirmed');assert.equal(a.body.receipt,b.body.receipt);assert.equal(a.body.receipt,data.order_ref);assert.equal(calls,2);}finally{globalThis.fetch=old;}
});

test('order endpoint rejects incomplete provider or plan selection before delivery',async()=>{const old=globalThis.fetch;let calls=0;try{globalThis.fetch=async()=>{calls++;throw Error('unexpected');};for(const changes of [{providerId:'',provider:''},{providerId:'__guided__',provider:'Help me choose'},{planName:'',planId:''},{planName:'Please recommend a plan'}])assert.equal((await parse(order,event({...data,...changes}))).code,400);assert.equal(calls,0);}finally{globalThis.fetch=old;}});

import test from 'node:test';import assert from 'node:assert/strict';import {visitorCityRegion} from '../../netlify/functions/fin-visitor-location.mjs';import {independentReceiverEnabled,submitFinReceiver,classifyReceiverResponse,checkFinReceiver} from '../../netlify/functions/fin-independent-receiver.mjs';
import {makeLead} from '../../netlify/functions/internet4all-sheet.mjs';
import {signupReceiverPayload} from '../../netlify/functions/i4a-signup-receiver.mjs';
import {startVisitorLocation,awaitVisitorLocation} from '../src/content/visitorLocation.mjs';
test('approximate geo returns city and region only',()=>{assert.equal(visitorCityRegion({city:'Cincinnati',subdivision:{name:'Ohio'},latitude:1,longitude:2,postalCode:'45240',ip:'192.0.2.1'}),'Cincinnati, Ohio');assert.equal(visitorCityRegion({}),'');});
test('geo timeout or unavailable lookup never prevents order',async()=>{assert.equal(await startVisitorLocation(async()=>{throw Error('unavailable')}),'');assert.equal(await awaitVisitorLocation(null),'');assert.equal(await awaitVisitorLocation(Promise.resolve('Cincinnati, Ohio')),'Cincinnati, Ohio');});
test('independent mode never falls back and requires matching saved receipt without a receiver secret',async()=>{const lead=makeLead({name:'QA Test',geoLocation:'Cincinnati, Ohio',additionalServices:{mobile:{interested:true}}},{receipt:'FIN-12345678',formType:'contact'});assert.equal(lead.geoLocation,'Cincinnati, Ohio');assert.match(lead.additional_services,/Wireless/);assert.equal(independentReceiverEnabled({FIN_RECEIVER_MODE:'independent'}),true);assert.equal(independentReceiverEnabled({}),false);
 const endpoint='https://script.google.com/macros/s/EXAMPLE/exec';
 let seen;const reply=await submitFinReceiver(lead,{endpoint,fetcher:async(_,o)=>{seen=JSON.parse(o.body);return {ok:true,text:async()=>JSON.stringify({status:'ok',version:'fin-receiver-v1',order_ref:lead.order_ref,sheet_saved:true,sheet_row:2,internal_email_status:'accepted',customer_email_status:'disabled'})};}});
 assert.equal(reply.statusCode,202);assert.equal(JSON.parse(reply.body).sheet_row,2);assert.equal(seen.receiver_token,undefined);assert.equal(JSON.parse(reply.body).customer_email_status,'disabled');
 assert.equal((await submitFinReceiver(lead,{endpoint,fetcher:async()=>({ok:true,text:async()=>JSON.stringify({status:'ok',order_ref:lead.order_ref})})})).statusCode,503);
});

test('receiver diagnostics distinguish Google permissions, Apps Script exceptions and malformed acknowledgments without returning raw data',async()=>{assert.equal(classifyReceiverResponse(200,'<html>Sign in to Google</html>').category,'google_access_or_permission');assert.deepEqual(classifyReceiverResponse(200,'{"status":"error","version":"fin-receiver-v1","code":"receiver_error","secret":"do not expose"}'),{category:'receiver_error',httpStatus:200,code:'receiver_error'});const health=await checkFinReceiver({endpoint:'https://script.google.com/macros/s/EXAMPLE/exec',fetcher:async()=>({ok:true,status:200,text:async()=>'{"status":"ok","version":"fin-receiver-v1"}'})});assert.equal(health.health,true);assert.equal(health.category,'fin_ack');});

test('saved FIN request confirms disabled customer email; any customer sending is a contract failure',async()=>{
 const endpoint='https://script.google.com/macros/s/EXAMPLE/exec';
 const lead={order_ref:'FIN-12345678',form_type:'signup'};
 const failed=await submitFinReceiver(lead,{endpoint,fetcher:async()=>({status:200,text:async()=>JSON.stringify({
  status:'ok',version:'fin-receiver-v1',order_ref:lead.order_ref,sheet_saved:true,sheet_row:3,
  internal_email_status:'accepted',customer_email_status:'disabled'
 })})});
 assert.equal(failed.statusCode,202);
 const saved=JSON.parse(failed.body);
 assert.equal(saved.sheet_row,3);
 assert.equal(saved.customer_email_status,'disabled');
 const omitted=await submitFinReceiver(lead,{endpoint,fetcher:async()=>({status:200,text:async()=>JSON.stringify({
  status:'ok',version:'fin-receiver-v1',order_ref:lead.order_ref,sheet_saved:true,sheet_row:3,
  internal_email_status:'accepted'
 })})});
 assert.equal(omitted.statusCode,503);
 const legacy=await submitFinReceiver(lead,{endpoint,fetcher:async()=>({status:200,text:async()=>JSON.stringify({
  status:'ok',version:'fin-receiver-v1',order_ref:lead.order_ref,sheet_saved:true,sheet_row:3,
  internal_email_status:'accepted',customer_email_status:'accepted'
 })})});
 assert.equal(legacy.statusCode,503);
});

test('checkout retries visitor location and QA diagnostic fetches it before posting',async()=>{
 const fs=await import('node:fs');
 const checkout=fs.readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.jsx',import.meta.url),'utf8');
 const qa=fs.readFileSync(new URL('../public/diagnostics/fin-receiver-check.html',import.meta.url),'utf8');
 assert.match(checkout,/await awaitVisitorLocation\(visitorLocation\.current\)\)\|\|await startVisitorLocation\(\)/);
 assert.match(qa,/savedPayload\.geoLocation=/);
 assert.match(qa,/fin-visitor-location/);
 assert.match(qa,/customer==='disabled'/);
 assert.doesNotMatch(qa,/customerOK=\['accepted'/);
 assert.equal(visitorCityRegion({country:{name:'United States'}}),'United States');
});

test('Spectrum receipt forwards completed identity flag to the final owner-only Apps Script',async()=>{
 const input={order_ref:'IA-1234567890ABCDEF1234567890ABCDEF',name:'Synthetic QA',email:'qa@example.com',phone:'5135550100',street:'123 Example Street',city:'Forest Park',state:'OH',zip:'45240',dob:'2002-02-02',install_date:'2026-12-18',provider:'Spectrum',providerId:'spectrum',request_program_id:'spectrum',planName:'Internet Premier 500',consent:true,ssn:'123456789',identity_entry_complete:true,identity_verification_required:'true'};
 const lead=signupReceiverPayload(input);assert.ok(lead);assert.equal(lead.identity_entry_complete,true);assert.equal(lead.identity_verification_required,'true');
 const response=await submitFinReceiver(lead,{endpoint:'https://script.google.com/macros/s/EXAMPLE/exec',fetcher:async(_url,options)=>{
  const forwarded=JSON.parse(options.body);
  assert.equal(forwarded.identity_entry_complete,true,'must survive the Netlify -> Google payload mapping');
  assert.equal(forwarded.ssn,'123456789');assert.equal(forwarded.dob,'2002-02-02');assert.equal(forwarded.form_type,'signup');
  return {status:200,text:async()=>JSON.stringify({status:'ok',version:'fin-receiver-v1',order_ref:lead.order_ref,sheet_saved:true,sheet_row:4,internal_email_status:'accepted',customer_email_status:'disabled'})};
 }});
 assert.equal(response.statusCode,202);
 assert.equal(JSON.parse(response.body).sheet_write_confirmed,true);
});

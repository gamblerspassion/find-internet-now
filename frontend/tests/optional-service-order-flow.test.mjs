import {beforeEach} from 'node:test';
import {resetLeadDedupForTests} from '../../netlify/functions/lead-dedup.mjs';
beforeEach(resetLeadDedupForTests);
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {makeLead, selectedAdditionalServices} from '../../netlify/functions/internet4all-sheet.mjs';
import {handler as order} from '../../netlify/functions/order-request.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=p=>fs.readFileSync(path.join(root,p),'utf8');
const base={order_ref:'IA-1234567890ABCDEF1234567890ABCDEF',dob:'1990-01-01',name:'Test Customer',email:'shopper@example.com',phone:'513-555-0123',street:'123 Example Lane',city:'Forest Park',state:'OH',zip:'45240',provider:'Frontier',providerId:'frontier',consent:true,website:''};
const add=(m=false,s=false)=>({mobile:{interested:m},security:{interested:s}});
const event=input=>({httpMethod:'POST',headers:{origin:'https://findinternetnow.com',host:'findinternetnow.com'},body:JSON.stringify(input)});

test('internet-only lead sends without any companion services',()=>{
 const lead=makeLead(base,{receipt:'FIN-EXAM1234'});
 assert.doesNotMatch(lead.message,/Additional opt-in services/);assert.doesNotMatch(lead.message,/Session:|Device:|Plan ID:|Map assisted:/);
 assert.deepEqual(selectedAdditionalServices(undefined),[]);
 assert.deepEqual(selectedAdditionalServices(add(false,false)),[]);
});
test('either or both opt-in choices appear in the same lead message',()=>{
 const one=makeLead({...base,additionalServices:add(true,false)},{receipt:'FIN-EXAM1234'});
 assert.match(one.message,/Wireless phone plans \(AT&T or Verizon\)/);
 assert.doesNotMatch(one.message,/Home security/);
 const other=makeLead({...base,additionalServices:add(false,true)},{receipt:'FIN-EXAM1234'});
 assert.match(other.message,/Home security \(ADT or Guardian Protection\)/);
 assert.doesNotMatch(other.message,/Wireless phone plans/);
 const both=makeLead({...base,additionalServices:add(true,true)},{receipt:'FIN-EXAM1234'});
 assert.match(both.message,/Wireless phone plans.*Home security/);
 assert.equal(both.form_type,'signup');
 assert.equal('additionalServices' in both,false);
 assert.equal('ssn' in both,false);
});
test('strict booleans only: unchecked and tampered entries do not create opt-in',()=>{
 assert.deepEqual(selectedAdditionalServices({mobile:{interested:'true'},security:{interested:1}}),[]);
 const notes=selectedAdditionalServices({mobile:{interested:true,carrier:'fake; INJECT'},security:{interested:true,provider:'fake; INJECT'}});
 assert.equal(notes.length,2);
 assert.ok(notes.every(note=>!note.includes('INJECT')));
});
test('exactly two checkboxes on existing confirmation step; no dropdowns or new step',()=>{
 const checkout=source('src/components/checkout/OnlineRequestDialog.jsx');
 const component=source('src/components/checkout/OptionalServiceInterests.jsx');
 assert.match(checkout,/step===3&&/);
 assert.match(checkout,/<OptionalServiceInterests value=\{additionalServices\} onChange=\{setAdditionalServices\}/);
 assert.match(checkout,/\.\.\.form,name:contactName,additionalServices,provider/);
 assert.equal((component.match(/type="checkbox"/g)||[]).length,2);
 assert.doesNotMatch(component,/<select|<option|while reviewing|reviewing your order/);
 for (const phrase of ['Wireless phone plans','AT&amp;T or Verizon','Home security','ADT or Guardian Protection']) assert.ok(component.includes(phrase),phrase);
 assert.match(component,/checked=\{value\.mobile\.interested\}/);
 assert.match(component,/checked=\{value\.security\.interested\}/);
});
test('the original order endpoint writes both opt-ins to same Sheet message',async()=>{
 const originalFetch=globalThis.fetch, old=process.env.FIN_INTERNET4ALL_WEBHOOK_URL;
 let calls=0, lead;
 process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/ABC123/exec';
 try{
   globalThis.fetch=async(_,opts)=>{calls++;lead=JSON.parse(opts.body);return{ok:true,json:async()=>({status:'ok',version:'i4a-safe-v2',order_ref:lead.order_ref})};};
   const res=await order(event({...base,additionalServices:add(true,true)}));
   assert.equal(res.statusCode,202);
   assert.equal(JSON.parse(res.body).status,'request_received');
   assert.equal(calls,1);
   assert.match(lead.message,/Wireless phone plans.*Home security/);
   assert.equal(lead.zip,'45240');
 }finally{
   globalThis.fetch=originalFetch;
   if(old===undefined)delete process.env.FIN_INTERNET4ALL_WEBHOOK_URL;else process.env.FIN_INTERNET4ALL_WEBHOOK_URL=old;
 }
});

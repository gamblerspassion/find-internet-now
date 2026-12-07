import test from 'node:test';
import assert from 'node:assert/strict';
import {requiresI4aIdentity,adultSignupDob,validAdultDobInput} from '../src/content/i4aSignupContract.mjs';
import {signupReceiverPayload} from '../../netlify/functions/i4a-signup-receiver.mjs';
import {handler} from '../../netlify/functions/order-request.mjs';

const base={
 order_ref:'IA-1234567890ABCDEF1234567890ABCDEF',name:'Synthetic QA',
 dob:'1990-01-01',email:'synthetic@example.com',phone:'5135550100',
 street:'123 Example Avenue',city:'Cincinnati',state:'OH',zip:'45240',
 provider:'Frontier',providerId:'frontier',planName:'Test Fiber',consent:true,
 source:'FindInternetNow'
};
const event=input=>({
 httpMethod:'POST',headers:{origin:'https://findinternetnow.com',host:'findinternetnow.com'},
 body:JSON.stringify(input)
});

test('every signup requires a real adult date of birth',async()=>{
 for(const dob of ['',null,undefined,'2020-01-01','1800-01-01','2026-02-30']){
  const input={...base,dob};
  assert.equal(signupReceiverPayload(input),null,String(dob));
  const response=await handler(event(input));
  assert.equal(response.statusCode,400,String(dob));
 }
 assert.equal(adultSignupDob('1990-01-01'),true);
 assert.equal(validAdultDobInput('01/01/1990'),true);
});

test('provider-specific identity cannot be omitted, spoofed, or moved to an optional path',()=>{
 for(const providerId of ['spectrum','kinetic','verizon','att','tmobile']){
  assert.equal(requiresI4aIdentity('',providerId),true,providerId);
  assert.equal(signupReceiverPayload({...base,providerId,provider:providerId}),null,providerId);
  assert.equal(signupReceiverPayload({...base,providerId,provider:providerId,ssn:'123456789'}),null,providerId);
  assert.equal(signupReceiverPayload({...base,providerId,provider:providerId,ssn:'123456789',identity_entry_complete:true,identity_verification_required:'false'}),null,providerId);
  assert.ok(signupReceiverPayload({...base,providerId,provider:providerId,ssn:'123456789',identity_entry_complete:true,identity_verification_required:'true'}),providerId);
 }
 for(const providerId of ['frontier','xfinity','optimum','brightspeed']){
  assert.equal(requiresI4aIdentity('',providerId),false,providerId);
  assert.ok(signupReceiverPayload({...base,providerId,provider:providerId}),providerId);
  assert.equal(signupReceiverPayload({...base,providerId,provider:providerId,ssn:'123456789'}),null,providerId);
 }
});

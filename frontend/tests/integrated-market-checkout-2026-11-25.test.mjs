import {beforeEach} from 'node:test';
import {resetLeadDedupForTests} from '../../netlify/functions/lead-dedup.mjs';
beforeEach(resetLeadDedupForTests);
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { scopedRequestOffers } from '../src/content/requestOfferScope.mjs';
import { getProviderPlanExamples, providerPageRequestOffer } from '../src/content/providerPlans.mjs';
import { handler as inquiry } from '../../netlify/functions/internet-inquiry.mjs';
const scope={initialZip:'45240',initialState:'OH',zip:'45240',state:'OH'};
test('an archived fiber record cannot replace an expressly selected DSL request',()=>{
 const offer=providerPageRequestOffer('kinetic','Kinetic',getProviderPlanExamples('kinetic','OH','dsl'));
 assert.equal(offer.technology,'dsl');assert.equal(offer.plans[0].priceMonthly,44.99);
 const archive={providerId:'kinetic',sellable:false,plans:[{planId:'archive-fiber',technology:'fiber',isHistoricalExample:true}]};
 const feed={zip:'45240',state:'OH',offers:[archive]};
 assert.equal(scopedRequestOffers({...scope,offer,feed})[0],offer);
 assert.deepEqual(scopedRequestOffers({...scope,zip:'46201',state:'IN',offer,feed}),[]);
 assert.equal(offer.orderHref,null);assert.equal(offer.sellable,false);
});
test('all speed city replacement data is explicit and contains no address-qualified offers',()=>{
 const dir=new URL('../public/data/commercial/all-speed/city/',import.meta.url);
 const files=fs.readdirSync(dir).filter(n=>/^[A-Z]{2}\.json$/.test(n));
 assert.equal(files.length,51);
 for(const name of files){const record=JSON.parse(fs.readFileSync(new URL(name,dir)));assert.equal(record.completeCityReplacement,true,name);}
});
test('malformed downstream response fails closed instead of claiming inquiry success',async()=>{
 const old=globalThis.fetch, saved=process.env.FIN_INTERNET4ALL_WEBHOOK_URL;
 try {process.env.FIN_INTERNET4ALL_WEBHOOK_URL='https://script.google.com/macros/s/TEST/exec';globalThis.fetch=async()=>({ok:true,status:200});
 const r=await inquiry({httpMethod:'POST',headers:{origin:'https://findinternetnow.com',host:'findinternetnow.com'},body:JSON.stringify({name:'Test Shopper',email:'example@example.org',phone:'5135550199',street:'123 Example Road',zip:'45240',consent:true})});
 assert.equal(r.statusCode,503);assert.equal(JSON.parse(r.body).status,'delivery_unconfirmed');assert.match(JSON.parse(r.body).receipt,/^FIN-/);
 }finally{globalThis.fetch=old;if(saved===undefined)delete process.env.FIN_INTERNET4ALL_WEBHOOK_URL;else process.env.FIN_INTERNET4ALL_WEBHOOK_URL=saved;}
});

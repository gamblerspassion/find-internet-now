import test from 'node:test';
import assert from 'node:assert/strict';
import {handler,normalizeAddressFeatures} from '../../netlify/functions/location-suggest.mjs';
import {rememberSelectedAddressDraft,getAddressDraft,forgetAddressDraft} from '../src/data/client/addressDraft.mjs';
const feature=(street='1000 Main Street',zip='45202',country='US')=>({properties:{feature_type:'address',name:street,context:{country:{country_code:country},postcode:{name:zip},region:{region_code:'OH'},place:{name:'Cincinnati'}}}});
test('Mapbox structured US address normalization, deduplication, ZIP guard',()=>{
 const a=normalizeAddressFeatures([feature(),feature(),feature('1000 Other Street','45240'),feature('1000 Main Street','45202','CA')],'1000 Main, 45202');
 assert.deepEqual(a,[{label:'1000 Main Street, Cincinnati, OH 45202',street:'1000 Main Street',city:'Cincinnati',state:'OH',zip:'45202'}]);
 assert.equal(rememberSelectedAddressDraft(a[0].label,{zip:a[0].zip,structuredAddress:a[0]}),true);
 assert.deepEqual(getAddressDraft('45202'),{street:'1000 Main Street',city:'Cincinnati',state:'OH'});
 assert.equal(getAddressDraft('45240'),null);forgetAddressDraft();
});
test('short queries and foreign origin do not call Mapbox',async()=>{
 assert.equal((await handler({httpMethod:'GET'})).statusCode,405);
 assert.equal((await handler({httpMethod:'POST',body:JSON.stringify({query:'45240'})})).statusCode,200);
 assert.equal((await handler({httpMethod:'POST',headers:{origin:'https://other.invalid',host:'findinternetnow.com'},body:'{}'})).statusCode,403);
});
test('upstream failures preserve ordinary ZIP/address fallback',async()=>{
 const old=globalThis.fetch;
 try{globalThis.fetch=async()=>({ok:false,status:429});const result=await handler({httpMethod:'POST',body:JSON.stringify({query:'1000 Main Street'})});assert.equal(result.statusCode,429);assert.deepEqual(JSON.parse(result.body).suggestions,[]);}
 finally{globalThis.fetch=old;}
});

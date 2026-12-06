import test from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../../netlify/functions/location-suggest.mjs';
test('first street letter is sent to Mapbox; only real address features are returned; proximity is a bias',async()=>{
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async url=>{
  calls.push(new URL(url));
  return Response.json({features:[{properties:{feature_type:'address',name:'801 Plum Street',context:{country:{country_code:'US'},postcode:{name:'45202'},region:{region_code:'OH'},place:{name:'Cincinnati'}}}}]});
 };
 try{
  const event=query=>({httpMethod:'POST',headers:{},body:JSON.stringify({query,proximity:[-84.51,39.1]})});
  const r=await handler(event('801 P'));
  assert.equal(r.statusCode,200);assert.equal(calls.length,1);
  assert.equal(calls[0].searchParams.get('q'),'801 P');
  assert.equal(calls[0].searchParams.get('proximity'),'-84.51,39.1');
  assert.equal(calls[0].searchParams.has('bbox'),false);
  assert.equal(JSON.parse(r.body).suggestions[0].label,'801 Plum Street, Cincinnati, OH 45202');
  await handler(event('1494'));assert.equal(calls.length,1);
 }finally{globalThis.fetch=original;}
});

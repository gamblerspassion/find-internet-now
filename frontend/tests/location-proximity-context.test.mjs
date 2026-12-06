import test from 'node:test';
import assert from 'node:assert/strict';
import {addressProximity,handler} from '../../netlify/functions/location-suggest.mjs';
import modern from '../../netlify/functions/location-suggest-context.mjs';

test('explicit current ZIP/city hint wins over approximate IP and invalid hints fail safely',()=>{
 const geo={country:{code:'US'},longitude:-80.1918,latitude:25.7617};
 assert.equal(addressProximity({proximity:[-84.534,39.286]},geo),'-84.53,39.29');
 assert.equal(addressProximity({},geo),'-80.2,25.8');
 assert.equal(addressProximity({proximity:[181,39]},geo),'-80.2,25.8');
 assert.equal(addressProximity({}, {country:{code:'CA'},longitude:-79.4,latitude:43.7}),null);
 assert.equal(addressProximity({},undefined),null);
});
test('single Mapbox request uses proximity as ranking only, retains explicit remote address',async()=>{
 const original=globalThis.fetch;
 const seen=[];
 globalThis.fetch=async url=>{seen.push(new URL(url));return Response.json({features:[]});};
 try{
  const response=await modern(new Request('https://example.test/.netlify/functions/location-suggest-context',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'1494 Main Street, Miami, FL',proximity:[-84.5,39.3]})}),{geo:{country:{code:'US'},longitude:-80,latitude:25}});
  assert.equal(response.status,200);assert.equal(seen.length,1);
  assert.equal(seen[0].searchParams.get('q'),'1494 Main Street, Miami, FL');
  assert.equal(seen[0].searchParams.get('proximity'),'-84.5,39.3');
  assert.equal(seen[0].searchParams.has('bbox'),false);
  assert.equal(seen[0].searchParams.get('country'),'us');
  assert.equal(response.headers.get('cache-control'),'no-store, private');
  await handler({httpMethod:'POST',headers:{},body:JSON.stringify({query:'1494 Main'})},{geo:{country:{code:'US'},longitude:-80.2,latitude:25.8}});
  assert.equal(seen[1].searchParams.get('proximity'),'-80.2,25.8');
  await handler({httpMethod:'POST',headers:{},body:JSON.stringify({query:'1494 Main'})});
  assert.equal(seen[2].searchParams.has('proximity'),false);
  await handler({httpMethod:'POST',headers:{},body:JSON.stringify({query:'1494'})});
  assert.equal(seen.length,3);
 }finally{globalThis.fetch=original}
});

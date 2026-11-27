import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SignalG2Controller } from '../src/vendor/signal-engine/src/SignalG2Controller.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const assets=path.join(root,'public/signal/assets');
const readJSON=p=>JSON.parse(fs.readFileSync(path.join(assets,p),'utf8'));
const listing=(dir)=>fs.readdirSync(path.join(assets,dir)).filter(f=>f.endsWith('.json'));

test('the actual SIGNAL map is configured as satellite-first, with source-backed maps and six existing tile layers',()=>{
 const signal=fs.readFileSync(path.join(root,'src/components/map/engine/signalConfig.js'),'utf8');
 assert.match(signal,/"v19-night"/);
 assert.match(signal,/"\/signal\/assets\/tiles"/);
 const map=fs.readFileSync(path.join(root,'src/components/map/engine/signalEngine.js'),'utf8');
 assert.match(map,/SignalG2Map/);assert.match(map,/SignalG2Controller/);
 for(const name of ['state','county','place','zcta','h3_coverage_r4','h3_coverage_r6']){
  const f=path.join(assets,`tiles/${name}.pmtiles`);
  assert.ok(fs.statSync(f).size>1000,`${name} tile size`);
  assert.equal(fs.readFileSync(f).subarray(0,7).toString(),'PMTiles',`${name} PMTiles signature`);
 }
});
test('the entire national SIGNAL map asset inventory is present, not a pilot ZIP subset',()=>{
 for(const [d,min] of [['official-cameras/by-prefix',896],['camera/by-prefix',918],['markets/by-prefix',918],['context/by-prefix',918],['boundaries/by-prefix',890],['provider-cells/by-prefix',890]]){
  const count=listing(d).length;
  assert.ok(count>=min,`${d} has only ${count} prefix groups`);
 }
 assert.equal(readJSON('official-cameras/states.json').schema,'signal-g2-state-camera-v1');
 assert.equal(readJSON('official-cameras/cities.json').schema,'signal-g2-city-context-v1');
 assert.ok(fs.statSync(path.join(assets,'usa-outside-mask.geojson')).size>1000);
});
test('SIGNAL G2 controller can focus source-backed markets and real city/state cameras across the country',async()=>{
 const calls=[];
 const fetchImpl=async (url)=>{
  const name=url.replace(/^\/signal\/assets\//,'');
  const file=path.join(assets,name);
  if(!fs.existsSync(file))return {status:404,ok:false};
  return {status:200,ok:true,json:async()=>readJSON(name)};
 };
 const map={initialize:async()=>{},focus:async(obj)=>{calls.push(obj);},home:async()=>{}};
 const ctl=new SignalG2Controller({base:'/signal/assets/',map,fetchImpl});await ctl.start();
 // Stable spread over real national camera files — these aren't special SEO markets.
 const pfx=listing('official-cameras/by-prefix').sort();
 const selection=pfx.filter((_,i)=>i%39===0).slice(0,23);
 let n=0;
 for(const f of selection){
  const j=readJSON(`official-cameras/by-prefix/${f}`);const zip=Object.keys(j.cameras)[0];
  if(!zip)continue;
  const result=await ctl.zip(zip);
  assert.equal(result.found,true,`source map camera ${zip}`);
  n++;
 }
 assert.ok(n>=19);
 const stateCode=Object.keys(readJSON('official-cameras/states.json').by_abbr)[5];
 assert.equal((await ctl.state(stateCode)).found,true);
 const cityKey=Object.keys(readJSON('official-cameras/cities.json').cities).find(x=>x.endsWith('|TX'));
 assert.ok(cityKey);
 const [city,state]=cityKey.split('|');
 assert.equal((await ctl.city(city,state)).found,true);
 assert.ok(calls.length>=n+2);
 assert.ok(calls.every(c=>Array.isArray(c.center)&&c.center.length===2&&c.center.every(Number.isFinite)));
});

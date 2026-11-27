import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { SignalG2Controller } from '../src/vendor/signal-engine/src/SignalG2Controller.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)), '../public/signal/assets');
const mockFetch=async url=>{
  const rest=String(url).replace(/^\/signal\/assets\//,'');
  try {const contents=await readFile(resolve(root,rest),'utf8');return {ok:true,status:200,json:async()=>JSON.parse(contents)};}
  catch {return {ok:false,status:404,json:async()=>({})};}
};
const fixture=()=>{
  const focus=[];const changes=[];
  const map={initialize:async()=>{},focus:async opts=>{focus.push(opts)},home:async()=>{},getMap:()=>({})};
  const ctrl=new SignalG2Controller({base:'/signal/assets/',map,fetchImpl:mockFetch,onSelection:s=>changes.push(s)});
  return {ctrl,focus,changes};
};
test('original city camera remains the first source for a well-known city',async()=>{
  const t=fixture();const r=await t.ctrl.city('Austin','TX');
  assert.equal(r.found,true);assert.equal(r.scope,'city');assert.deepEqual(t.changes.map(x=>x.kind),['city']);
  assert.equal(t.focus.length,1);assert.ok(t.focus[0].center.every(Number.isFinite));
});
test('new source-backed city fallback focuses the actual city rather than national map',async()=>{
  const source=JSON.parse(await readFile(resolve(root,'official-cameras/city-fallback-by-state/TX.json'),'utf8'));
  const key=Object.keys(source.cities)[0];assert.ok(key);
  const [city,state]=key.split('|');
  const t=fixture();const r=await t.ctrl.city(city,state);
  assert.equal(r.found,true);assert.equal(r.scope,'city');
  assert.deepEqual(t.focus[0].center,source.cities[key].center);
  assert.deepEqual(t.changes.map(x=>x.kind),['city']);
});
test('city without source position falls back to real state overview without navigating away',async()=>{
  const t=fixture();const r=await t.ctrl.city('Not a documented locality','PR');
  assert.equal(r.found,true);assert.equal(r.scope,'state');
  const states=JSON.parse(await readFile(resolve(root,'official-cameras/states.json'),'utf8'));
  assert.deepEqual(t.focus[0].center,states.by_abbr.PR.center);
  assert.deepEqual(t.changes.map(x=>x.kind),['city']);
  assert.equal(t.focus[0].purpose,'state');
});
test('ZIP geography is still shown if the map market packet is missing',async()=>{
  const t=fixture();t.ctrl.market.getZip=async()=>null;t.ctrl.context.getZip=async()=>null;
  const r=await t.ctrl.zip('10001');
  assert.equal(r.found,true);assert.equal(r.hasMarketEvidence,false);
  assert.equal(t.focus.length,1);assert.ok(t.focus[0].center.every(Number.isFinite));
});
test('missing city and invalid ZIP cannot fabricate coordinates',async()=>{
  const t=fixture();
  const r=await t.ctrl.city('this city name does not exist','XX');assert.equal(r.found,false);
  await assert.rejects(t.ctrl.zip('12'),/five-digit/i);
  assert.equal(t.focus.length,0);
});

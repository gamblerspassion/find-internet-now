import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { zipLocalIntro, zipLocalMeta, areaLocalIntro, areaLocalMeta } from '../src/content/localEditorialIntro.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const json=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const sample=zip=>{
  const market=json(`public/data/markets/${zip.slice(0,3)}.json`).markets[zip];
  const choice=json(`public/data/editorial/${zip.slice(0,3)}.json`).pages[zip];
  return {market:{zip,city:market.hero?.city||market.area_label,state:market.state,dataStatus:market.network_data_status,areaLabel:market.area_label,source:market,research:{summary:market.local_answer}},choice};
};
test('ZIP 45240 intro uses its actual selected 97.1 / 64.9 neighboring ZIP measurement, not generic text',()=>{
  const {market,choice}=sample('45240');
  const intro=zipLocalIntro(market,choice);
  assert.match(intro,/Forest Park ZIP 45240/);assert.match(intro,/97\.1%/);assert.match(intro,/64\.9%/);assert.match(intro,/ZIP 45218/);
  assert.doesNotMatch(intro,/Main research question:/);
});
test('a real measured fiber/cable gap makes a readable ZIP opening, not a recycled city introduction',()=>{
  const a=sample('60601'),b=sample('90210');
  assert.match(zipLocalIntro(a.market,a.choice),/19\.9%/);
  assert.match(zipLocalIntro(b.market,b.choice),/30\.8%/);
  assert.notEqual(zipLocalIntro(a.market,a.choice),zipLocalIntro(b.market,b.choice));
});
test('network fallback prefers recognizable residential brands over business-only operators',()=>{
  const {market,choice}=sample('10001');const intro=zipLocalIntro(market,choice);
  assert.match(intro,/Spectrum cable/);assert.match(intro,/Verizon fiber/);assert.doesNotMatch(intro,/Lightpath/);
});
test('source-empty ZIP uses its existing fallback rather than made-up local coverage',()=>{
  const {market,choice}=sample('45201');const intro=zipLocalIntro(market,choice);
  assert.match(intro,/does not have a direct market record/);
  assert.doesNotMatch(intro,/\d{1,3}\.\d%/);
});
test('malformed measurements do not yield misleading percentage or speed claims',()=>{
  const {market}=sample('45240');
  const clone={...market,source:{...market.source,findings:[{finding_id:'bad',category:'FIBER_CABLE_ASYMMETRY',measurements:{fiber_pct:170,cable_pct:-2},evidence_refs:['TEST']}],networks:[]}};
  const text=zipLocalIntro(clone,{lead_id:'bad'});
  assert.doesNotMatch(text,/170%|\-2%/);
  assert.ok(text);
});
test('ZIP meta is complete text with a local statistic and without truncating mid-sentence',()=>{
  const {market,choice}=sample('45240');const meta=zipLocalMeta(market,choice);
  assert.match(meta,/97\.1%/);assert.match(meta,/Compare internet plans\.$/);assert.ok(meta.length<=175);
});
test('city introduction pulls real GEO18 higher/lower ZIP measurements',()=>{
  const c=json('public/data/overviews/cities_by_state/OH.json').cities.cincinnati;
  const intro=areaLocalIntro(c,'city');const meta=areaLocalMeta(c,'city');
  assert.match(intro,/45224/);assert.match(intro,/45232/);assert.match(intro,/96\.9%/);
  assert.match(meta,/reported fiber footprints vary/);assert.ok(meta.length<=180);
});
test('state and less-documented city pages receive populated accurate directory introductions',()=>{
  const st=json('public/data/overviews/states/OH.json');const s=areaLocalIntro(st,'state');
  assert.match(s,/Ohio/);assert.match(s,/43001/);assert.match(s,/43002/);assert.match(s,/FCC-reported patterns/);
  const city=json('public/data/overviews/cities_by_state/OH.json').cities['granville-south'];
  assert.ok(city);assert.match(areaLocalIntro(city,'city'),/Granville South/);
});
test('rendered ZIP, city and state pages use the new evidence-led engine without changing data sources',()=>{
 const zip=fs.readFileSync(path.join(root,'src/pages/Zip/ZipPage.jsx'),'utf8');
 const section=fs.readFileSync(path.join(root,'src/pages/Zip/ZipSections.jsx'),'utf8');
 const area=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(zip,/zipLocalMeta\(market, editorialDecision\)/);
 assert.match(zip,/zipLocalIntro\(market, editorialDecision\)/);
 assert.match(section,/lede=\{editorialIntro \|\| research\.summary\}/);
 assert.match(area,/areaLocalIntro\(overview, kind\)/);
 assert.match(area,/areaLocalMeta\(overview, kind\)/);
});

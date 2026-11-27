import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const ts=createRequire(import.meta.url)('typescript');
const root=path.resolve(import.meta.dirname,'..');
const data=path.join(root,'public/data/city-research');
const J=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const manifest=J('public/data/city-research/manifest.json');
const readState=st=>J(`public/data/city-research/${st}.json`);
const source=p=>fs.readFileSync(path.join(root,p),'utf8');

test('all planned V1 city pages have one research packet, without creating new canonical URLs',()=>{
  assert.equal(manifest.statistics.cities,26702);
  assert.equal(manifest.statistics.city_single_zip,24057);
  assert.equal(manifest.statistics.city_multi_zip,2645);
  assert.equal(manifest.statistics.cities_with_research + manifest.statistics.cities_needing_research,26702);
  assert.equal(manifest.statistics.cities_needing_research,337);
  assert.equal(manifest.statistics.local_zip_ids,6563);
  assert.equal(manifest.statistics.states,51);
  const keys=[];
  for(const f of manifest.files){const payload=readState(f.state);assert.equal(payload.schema,'fin-city-research-v1');assert.equal(Object.keys(payload.cities).length,f.cities);
    keys.push(...Object.keys(payload.cities).map(slug=>`/internet/${f.state.toLowerCase()}/${slug}`));}
  assert.equal(keys.length,new Set(keys).size);
  assert.equal(keys.length,26702);
});

test('Forest Park single residential ZIP inherits its source-backed findings and inline ZIP context',()=>{
  const city=readState('OH').cities['forest-park'];
  const market=J('public/data/markets/452.json').markets['45240'];
  assert.equal(city.residential_zip_count,1);
  assert.equal(city.local_areas.length,1);
  assert.equal(city.local_areas[0].zip,'45240');
  assert.equal(city.local_areas[0].independent,false);
  assert.equal(city.research_status,'SOURCE_BACKED');
  assert.ok(market.findings.some(f=>f.finding_id===city.lead.id));
  assert.deepEqual(city.lead.refs,market.findings.find(f=>f.finding_id===city.lead.id).evidence_refs.slice(0,4));
});

test('multi-ZIP cities do not equate postal-only ZIPs with residential evidence',()=>{
  const city=readState('OH').cities.cincinnati;
  assert.equal(city.residential_zip_count,25);
  assert.ok(city.local_area_count>=25);
  assert.ok(city.research_zip_count>1);
  assert.ok(city.supporting.length>=1);
  assert.ok(city.local_areas.every(x=>/^\d{5}$/.test(x.zip)));
});

test('source-backed findings retain their originating ZIP, category and evidence refs',()=>{
  for(const f of manifest.files){const cities=readState(f.state).cities;
    for(const c of Object.values(cities)){
      assert.ok(c.research_status==='SOURCE_BACKED' || c.research_status==='NEEDS_SOURCE_RESEARCH');
      if(c.research_status==='SOURCE_BACKED')assert.ok(c.lead?.refs?.length>0);
      for(const item of [c.lead,...c.supporting].filter(Boolean)){
        assert.match(item.zip,/^\d{5}$/);
        assert.ok(item.headline && item.detail && item.category && item.refs.length);
        assert.ok(c.local_areas.some(a=>a.zip===item.zip) || c.local_area_count>24);
      }
      for(const s of c.speed_examples)assert.ok(s.down_mbps>0 && s.zip && s.technology);
    }
  }
});

test('city route loads research and map avoids linking merged ZIPs to duplicate articles',()=>{
  const loader=source('src/data/routeLoaders.js');
  const view=source('src/pages/Area/AreaPages.jsx');
  const research=source('src/components/research/CityResearchSections.jsx');
  assert.match(loader,/getCityResearch\(st, slug\)/);
  assert.match(view,/<CityResearchSections/);
  assert.match(research,/area\.independent\s*\?\s*<Link to=\{`\/zip\/\$\{area\.zip\}`\}/);
  assert.match(research,/onSelectZip\?\.\(area\.zip\)/);
  assert.match(research,/content\.lead/);
  assert.match(research,/speed_examples/);
  const worker=source('workers/fin-site-data/index.js');
  assert.ok(worker.includes('city-research\\/(?:[A-Z]{2}|manifest)'));
});

test('new React source parses correctly as JSX, without installed CRACO',()=>{
  for(const file of ['src/components/research/CityResearchSections.jsx','src/pages/Area/AreaPages.jsx']){
    const result=ts.transpileModule(source(file),{compilerOptions:{jsx:ts.JsxEmit.Preserve,target:ts.ScriptTarget.ES2022},reportDiagnostics:true,fileName:file});
    const errors=(result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
    assert.deepEqual(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,' ')),[],file);
  }
});

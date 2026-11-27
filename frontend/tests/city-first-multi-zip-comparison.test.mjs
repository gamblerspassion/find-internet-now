import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const dir = path.resolve('public/data/city-research');
const states = fs.readdirSync(dir).filter(f=>/^[A-Z]{2}\.json$/.test(f));
const data = states.flatMap(file=>Object.values(JSON.parse(fs.readFileSync(path.join(dir,file),'utf8')).cities));

test('all city records have research packets; every multi-ZIP city includes its detailed ZIP network source',()=>{
  assert.equal(data.length,26702);
  const multi = data.filter(c=>c.residential_zip_count>1);
  assert.equal(multi.length,2645);
  assert.ok(multi.every(c=>Array.isArray(c.zip_profiles) && Array.isArray(c.comparisons) && 'comparison_summary' in c));
  assert.equal(multi.filter(c=>c.comparisons.length>0).length,2052);
});

test('ZIP-to-ZIP comparisons are dated, distinct, measured and do not sum overlapping networks',()=>{
  for(const c of data){
    const ids=new Set((c.local_areas||[]).map(a=>a.zip));
    for(const p of c.zip_profiles||[]){
      assert.ok(ids.has(p.zip),`${c.city} ZIP ${p.zip} missing from city source roster`);
      for(const n of Object.values(p.network_examples||{})){
        assert.ok(n.reported_pct>=0 && n.reported_pct<=100);
        assert.ok(n.source_location_universe>=100);
        assert.ok(n.reporter && n.period && n.source_ref);
      }
    }
    for(const q of c.comparisons||[]){
      assert.ok(q.lower.zip!==q.higher.zip);
      assert.ok(ids.has(q.lower.zip) && ids.has(q.higher.zip));
      assert.equal(q.lower.period,q.higher.period);
      assert.equal(q.lower.period,q.period);
      assert.equal(q.lower.technology,q.higher.technology);
      assert.equal(q.lower.technology,q.technology);
      assert.ok(q.difference_pp>=8 && q.difference_pp<=100);
      assert.ok(Math.abs((q.higher.reported_pct-q.lower.reported_pct)-q.difference_pp)<0.02);
      assert.equal(q.source_refs.length,2);
    }
  }
});

test('the React city page includes complete multi-ZIP comparison and retains single-program shopping',()=>{
  const code=fs.readFileSync('src/components/research/CityResearchSections.jsx','utf8');
  const area=fs.readFileSync('src/pages/Area/AreaPages.jsx','utf8');
  assert.match(code,/city-measured-multi-zip-comparisons/);
  assert.match(code,/city-full-zip-network-matrix/);
  assert.match(code,/onSelectZip\?\.\(point\.zip\)/);
  assert.match(code,/reported network footprint/);
  assert.match(area,/selectCityPartnerPrograms/);
  assert.match(area,/cityContent\?\.comparisons/);
});

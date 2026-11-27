import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const dir=path.resolve('public/data/neighborhood-research');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));

test('historical neighborhood research is usable without publishing unverified pages',()=>{
  assert.equal(manifest.publication,false);
  assert.equal(manifest.geometry_review_required,true);
  assert.equal(manifest.stats.candidate_names,10035);
  assert.equal(manifest.stats.state_shards,51);
  let names=0,researched=0;
  for(const f of fs.readdirSync(dir).filter(s=>/^[A-Z]{2}\.json$/.test(s))){
    const d=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));
    assert.equal(d.not_for_publication,true);
    for(const n of Object.values(d.neighborhoods)){
      names++;
      assert.equal(n.publication_status,'RESEARCH_ONLY_NO_ROUTE_OR_INDEXING');
      assert.ok(n.geometry_and_editorial_review_required);
      assert.ok(n.parent_city_url.startsWith('/internet/'));
      assert.ok(n.association_zips.length>0);
      if(n.has_original_zip_research)researched++;
      for(const e of n.zip_research_examples){
        assert.ok(n.association_zips.includes(e.zip));
        assert.ok(e.detail && e.refs.length);
      }
    }
  }
  assert.equal(names,10035);
  assert.equal(researched,9815);
});

test('city pages have the new sticky navigation for offer and research sections',()=>{
  const source=fs.readFileSync('src/pages/Area/AreaPages.jsx','utf8');
  assert.match(source,/city-section-navigation/);
  assert.match(source,/city-zip-comparison/);
  assert.match(source,/hasPartnerPrograms\?'city-shopping-plans':'local-offers'/);
  assert.match(source,/id=\{kind === "city" \? "city-shopping-plans" : undefined\}/);
  assert.match(source,/city-local-areas/);
});

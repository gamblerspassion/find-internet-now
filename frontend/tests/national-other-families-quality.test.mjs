import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {stateEditorialEvidence,stateEvidenceIntro,stateEvidenceMeta,providerStateEvidenceMeta,providerStateEvidenceIntro,providerEvidenceMeta,comparisonEvidenceMeta} from '../src/content/nationalPageFamilyContent.mjs';
import {providerStateCityLink} from '../src/content/providerStateCityLink.mjs';
import {isProviderCityIndexEligible} from '../src/seo/indexEligibility.js';
import {scopeProviderCityRecord,scopeSpectrumIndex} from '../src/content/territoryVisibility.mjs';
import {buildApprovedComparisons} from '../src/content/comparisonSeo.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const source=p=>fs.readFileSync(path.join(root,p),'utf8');
const publication=read('public/data/seo/release-manifest.json');
const approved=p=>publication.decisions[p]?.decision==='INDEX_APPROVED_SOURCE';
const states=fs.readdirSync(path.join(root,'public/data/overviews/states')).filter(x=>/^[A-Z]{2}\.json$/.test(x));

test('55 state pages use two real source-backed ZIP findings and complete unique descriptions',()=>{
  const metadata=new Set();
  assert.equal(states.length,55);
  for(const file of states){
    const o=read(`public/data/overviews/states/${file}`), [a,b]=stateEditorialEvidence(o);
    assert.ok(a && b,`state ${file} needs two independent observations`);
    assert.notEqual(a.zip,b.zip);assert.ok(a.topic&&b.topic);
    const intro=stateEvidenceIntro(o), meta=stateEvidenceMeta(o);
    assert.ok(intro.includes(a.zip)&&intro.includes(b.zip),file);
    assert.ok(meta.includes(a.zip)&&meta.includes(b.zip),file);
    assert.ok(meta.length<=160,`${file} ${meta.length}`);
    assert.ok(!metadata.has(meta),`duplicate state description ${file}`);metadata.add(meta);
  }
});

test('provider-state directories never link to a held local provider page',()=>{
  const counts={parents:0,local:0,city:0,provider:0,held:0}, seen=new Set(), metadata=new Set();
  for(const file of states){
    const st=file.slice(0,2), shard=read(`public/data/provider-states/${file}`), cityIndex=read(`public/data/provider-cities/${file}`);
    const cityApprovals=new Set(read(`public/data/provider-cities/seo-cities/${file}`).slugs);
    for(const [brand,record] of Object.entries(shard.providers)){
      if(!approved(`/providers/${brand}/${st.toLowerCase()}`))continue;
      counts.parents++;
      for(const c of record.cities){
        const item=providerStateCityLink(st,c.city_slug,brand,c.shopper_link_kind);
        const expected=approved(`/internet/${st.toLowerCase()}/${c.city_slug}/${brand}`)?'local_provider':approved(`/internet/${st.toLowerCase()}/${c.city_slug}`)?'city_overview':'provider_overview';
        assert.equal(c.shopper_link_kind,expected,`stale publication link metadata for ${brand}/${st}/${c.city_slug}`);
        assert.equal(Boolean(item.href),true);
        assert.ok(!seen.has(`${brand}|${st}|${c.city_slug}`));seen.add(`${brand}|${st}|${c.city_slug}`);
        assert.notEqual(item.kind,undefined);
        if(item.kind==='approved-provider-city') {
          assert.ok(approved(item.href),item.href);counts.local++;
        } else if(item.kind==='approved-city') {
          assert.ok(approved(item.href),item.href);counts.city++;
        } else {
          assert.equal(item.href,`/providers/${brand}`);counts.provider++;
        }
      }
      const meta=providerStateEvidenceMeta(record,read(`public/data/overviews/states/${file}`).stateName);
      assert.ok(meta.length<=160,`${brand}/${st}: ${meta.length}`);
      assert.ok(!metadata.has(meta),`duplicate provider-state description ${brand}/${st}`);metadata.add(meta);
      assert.ok(meta.includes(brand==='att'?'AT&T':record.brand_name));
      assert.ok(providerStateEvidenceIntro(record,read(`public/data/overviews/states/${file}`).stateName).length>70);
    }
  }
  assert.equal(counts.parents,256);
  assert.equal(counts.local,6819);
  assert.equal(counts.city,2533);
  assert.equal(counts.provider,85);
});

test('all source-approved comparison snippets use measured overlap instead of generic claims',()=>{
  const index=scopeSpectrumIndex(read('public/data/providers/market-zip-index.json'));
  const brands=read('public/data/providers/consumer-brands.json').brands;
  const pairs=buildApprovedComparisons(brands,index);
  assert.equal(pairs.length,18);
  const descriptions=new Set();
  for(const c of pairs){
    const meta=comparisonEvidenceMeta({name:c.nameA},{name:c.nameB},c.sharedCount);
    assert.ok(meta.includes(c.sharedCount.toLocaleString('en-US')));
    assert.ok(meta.length<=160,`${c.a}/${c.b}: ${meta.length}`);
    assert.ok(!descriptions.has(meta));descriptions.add(meta);
  }
});

test('all published provider profiles get source-backed, complete and unique snippets',()=>{
  const brands=read('public/data/providers/consumer-brands.json').brands;
  const idx=scopeSpectrumIndex(read('public/data/providers/market-zip-index.json'));
  const insight=read('public/data/providers/market-insights.json');
  const descriptions=new Set();let n=0;
  for(const [brand,row] of Object.entries(brands)){
    if(!approved(`/providers/${brand}`))continue;
    const operators=row.operator_ids.filter(id=>idx.providers[id]);
    const zips=new Set(operators.flatMap(op=>idx.providers[op].zips));
    const counts={};for(const op of operators)for(const [t,qty] of Object.entries(insight.providers[op]?.technology_zip_counts||{}))counts[t]=Math.max(counts[t]||0,qty);
    const meta=providerEvidenceMeta({name:row.name},{zips:[...zips],states:{OH:1}},{technology_zip_counts:counts});
    assert.ok(meta.length<=160,`${brand}: ${meta.length}`);
    assert.ok(meta.includes(row.name),brand);
    assert.ok(!descriptions.has(meta));descriptions.add(meta);n++;
  }
  assert.equal(n,14);
});

test('customer pages and loaders are wired to new evidence copy and approval-aware navigation',()=>{
  const providerState=source('src/pages/ProviderState/ProviderStatePage.jsx');
  const area=source('src/content/localEditorialIntro.mjs');
  const provider=source('src/pages/Provider/ProviderPages.jsx');
  const compare=source('src/pages/Compare/ComparePage.jsx');
  const loaders=source('src/data/routeLoaders.js');
  assert.match(providerState,/providerStateCityLink\(/);
  assert.match(providerState,/providerStateEvidenceMeta\(/);
  assert.match(providerState,/providerStateEvidenceIntro\(/);
  assert.match(provider,/providerEvidenceMeta\(/);
  assert.match(compare,/comparisonEvidenceMeta\(/);
  assert.match(area,/stateEvidenceIntro\(/);
  assert.match(area,/stateEvidenceMeta\(/);
  assert.match(loaders,/getProviderState\(st,brand\)/);
  assert.doesNotMatch(loaders,/approvedProviderCitySlugs/);
  assert.match(source('scripts/attach-approved-provider-state-navigation.mjs'),/seo\/release-manifest\.json/);
});

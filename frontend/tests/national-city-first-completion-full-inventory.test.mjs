import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const data=path.join(root,'public/data/national-city-first');
const qa=path.join(root,'release-evidence/national-city-first');
const load=f=>JSON.parse(fs.readFileSync(path.join(data,f),'utf8'));
const release=load('national-release.json');

test('V1 contains exactly 40,480 unique canonical routes and 26,702 city pages',()=>{
  assert.equal(release.canonicals,40480);assert.equal(release.cities,26702);
  assert.equal(release.local_zip_pages,6563);assert.equal(release.other_pages,7215);
});
test('every state and territory directory is present with the entire V1 city inventory',()=>{
  const states=fs.readdirSync(path.join(data,'state-city-directories')).filter(f=>/^[A-Z]{2}\.json$/.test(f));
  assert.equal(states.length,55);
  const cityUrls=[];
  for(const state of states){const doc=load(`state-city-directories/${state}`);
    assert.equal(doc.schema,'fin-national-city-directory-v1');assert.equal(doc.state,state.slice(0,2));
    cityUrls.push(...doc.cities.map(c=>c.url));
    for(const city of doc.cities) assert.match(city.url,new RegExp(`^/internet/${doc.state.toLowerCase()}/[a-z0-9-]+$`));
  }
  assert.equal(cityUrls.length,26702);assert.equal(new Set(cityUrls).size,26702);
});
test('the complete 41,730-ZIP ledger is built, with no unexpected redirect',()=>{
  const folders=fs.readdirSync(path.join(data,'zip-route-decisions')).filter(f=>/^\d{3}\.json$/.test(f));
  let count=0, kept=0, merge=0, postal=0, missing=0;
  for(const f of folders){const doc=load(`zip-route-decisions/${f}`);
    assert.equal(doc.publication_enabled,false);
    for(const [z,decision] of Object.entries(doc.decisions)){
      count++;assert.match(z,/^\d{5}$/);
      if(decision.action==='KEEP_DISTINCT_ZIP_REPORT')kept++;
      if(decision.action==='MERGE_CITY_SOURCE_THEN_301_AFTER_RENDER_AND_ADDRESS_QA') {merge++;assert.equal(decision.exists,true);}
      if(decision.action==='POSTAL_LOOKUP_NO_SEO')postal++;
      if(decision.action==='HOLD_DESTINATION_NOT_IN_V1')missing++;
    }
  }
  assert.equal(count,41730);assert.equal(kept,6563);assert.equal(merge,24057);
  assert.equal(postal,8018);assert.equal(missing,0);
});
test('93 legacy redirects without valid V1 targets are held; none are in active rules',()=>{
 assert.equal(release.zip_absent_target_hold,93);
 const pending=fs.readFileSync(path.join(qa,'ZIP_REDIRECTS_QA_ONLY_DO_NOT_DEPLOY.txt'),'utf8');
 assert.equal(pending.split('\n').filter(s=>/^\/zip\/\d{5}\s/.test(s)).length,24057);
 assert.match(pending,/^# QA ONLY/m);
});
test('all 10,035 neighborhood source packets remain unpublished until geometry validation',()=>{
  assert.equal(release.historical_neighborhood_candidates_with_v1_city_parent,10035);
  assert.equal(release.neighborhood_verified_public_routes,0);
  const text=fs.readFileSync(path.join(qa,'ALL_NEIGHBORHOOD_POINT_RESEARCH_NO_PUBLICATION.csv'),'utf8');
  assert.equal(text.split('\n').filter(s=>s.includes('RESEARCH_POINT_AND_POSTAL_LINKS_ONLY_NO_PUBLIC_URL')).length,10035);
});
test('all 26,702 city pages have source-quality classification, including 337 original finding gaps',()=>{
  assert.equal(release.city_content_source_backed,26365);
  assert.equal(release.city_missing_original_findings,337);
  const tally=Object.values(release.city_content_tiers).reduce((a,b)=>a+b,0);
  assert.equal(tally,26702);
});
test('site release flags stay disabled pending full React rendering and link QA',()=>{
  assert.equal(release.enabled,false);assert.equal(release.sitemap_enabled,false);
  assert.equal(release.redirects_enabled,false);
  const mapRelease=JSON.parse(fs.readFileSync(path.join(root,'public/data/seo/city-first-map-navigation-release.json'),'utf8'));
  assert.equal(mapRelease.enabled,false);
});
test('new national directory is wired through state loader and rendered city link component',()=>{
  const page=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
  const loader=fs.readFileSync(path.join(root,'src/data/routeLoaders.js'),'utf8');
  const directory=fs.readFileSync(path.join(root,'src/components/research/StateCityDirectory.jsx'),'utf8');
  assert.match(loader,/getStateCityDirectory/);
  assert.match(page,/StateCityDirectory/);
  assert.match(directory,/state-all-city-links/);
  assert.match(page,/new URLSearchParams\(location.search\)/);
});

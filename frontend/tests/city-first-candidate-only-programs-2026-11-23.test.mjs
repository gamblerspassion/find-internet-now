import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { selectCityPartnerPrograms } from '../src/content/cityPartnerPrograms.mjs';
import { cityEligibility } from '../src/seo/indexEligibility.js';
const root=path.resolve(import.meta.dirname,'..');
const J=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const evidence=(state,slug)=>{
 const x=J(`public/data/commercial/partner-city-by-state/${state}.json`);
 return x.cities[slug]||x.candidateOnlyCities[slug]||{};
};
test('locked V1 candidate-only fallback restores shopping options without rewriting direct FCC-city evidence',()=>{
 const manifest=J('release-evidence/city-first-editorial/candidate-only-programs-manifest.json');
 assert.equal(manifest.stats.rosterCities,26702);
 assert.equal(manifest.stats.candidateOnlyCities,320);
 assert.equal(manifest.stats.candidateOnlyMultiProgramCities,62);
 assert.equal(manifest.stats.candidateOnlySatelliteOnly,258);
 assert.equal(manifest.stats.originalDirectCitiesBefore,manifest.stats.originalDirectCitiesAfter);
 let fallback=0,programs=0;
 for(const file of fs.readdirSync(path.join(root,'public/data/commercial/partner-city-by-state')).filter(x=>/^[A-Z]{2}\.json$/.test(x))){
  const st=file.slice(0,2), source=J('public/data/commercial/partner-city-by-state/'+file);
  assert.equal(source.schema,'fin-partner-city-candidates-v1');
  const cities=J('public/data/overviews/cities_by_state/'+file).cities;
  for(const [slug,brands] of Object.entries(source.candidateOnlyCities||{})){
   assert.equal(source.cities?.[slug],undefined,`Direct rows cannot be supplanted for ${st}/${slug}`);
   assert.ok(cities[slug]);
   const allowed=new Set(cities[slug].zips.map(z=>z.zip));
   const selected=selectCityPartnerPrograms(brands,cities[slug].zips,st);
   assert.ok(selected.length,`Missing option ${st}/${slug}`);
   for(const p of selected){
    assert.ok(p.zips.length>0 && p.zips.every(z=>allowed.has(z)));
    if(p.id==='xfinity')assert.ok(['OH','IN'].includes(st));
    assert.ok((brands[p.brandId]||[]).some(x=>x.programId===p.id&&x.candidateBasis==='ZIP_PROVIDER_CANDIDATE_ONLY'));
    programs++;
   }
   // Candidate-only records are NOT valid source research or an editorial SEO approval.
   assert.notEqual(cities[slug].cityFirstEditorial?.decision,'QUALITY_CANDIDATE');
   fallback++;
  }
 }
 assert.equal(fallback,320);
 assert.ok(programs>=320);
});
test('specific previously empty city pages offer source-candidate programs; single Starlink works',()=>{
 const al=J('public/data/overviews/cities_by_state/AL.json').cities;
 const bon=selectCityPartnerPrograms(evidence('AL','bon-air'),al['bon-air'].zips,'AL');
 assert.deepEqual(bon.map(p=>p.id),['starlink']);
 assert.equal(cityEligibility(al['bon-air'],null,bon).eligible,false);
 const green=selectCityPartnerPrograms(evidence('AL','green-pond'),al['green-pond'].zips,'AL');
 assert.deepEqual(green.map(p=>p.id),['att-fiber','starlink']);
 const ca=J('public/data/overviews/cities_by_state/CA.json').cities;
 const sunset=selectCityPartnerPrograms(evidence('CA','sunset-beach'),ca['sunset-beach'].zips,'CA');
 assert.deepEqual(sunset.map(p=>p.id),['frontier','starlink']);
});
test('city adapter retains authoritative direct source but separately reads candidate-only fallbacks',()=>{
 const adapter=fs.readFileSync(path.join(root,'src/data/adapters/partnerCityMarketAdapter.js'),'utf8');
 assert.match(adapter,/j\.cities\?\.\[slug\] \|\| j\.candidateOnlyCities\?\.\[slug\]/);
 const ci=J('public/data/commercial/partner-city-by-state/OH.json');
 assert.ok(ci.cities['cincinnati']);
 assert.equal(ci.candidateOnlyCities?.cincinnati,undefined);
 const manuscript=J('release-evidence/city-first-editorial/manifest.json');
 assert.equal(manuscript.counters.stagedInOverviews,26364);
});

test('all 338 publication-blocked city routes now have at least one existing shopping program while remaining unapproved',()=>{
 const lines=fs.readFileSync(path.join(root,'release-evidence/city-first-editorial/research-and-program-review-queue.csv'),'utf8').trim().split(/\r?\n/);
 assert.equal(lines.length-1,338);
 let fallbackCount=0;
 for(const line of lines.slice(1)){
   const cells=[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(x=>x[1].replaceAll('""','"'));
   const [url,st]=cells;
   assert.ok(url?.startsWith('/internet/') && st?.length===2);
   const slug=url.split('/').at(-1);
   const doc=J(`public/data/commercial/partner-city-by-state/${st}.json`);
   const city=J(`public/data/overviews/cities_by_state/${st}.json`).cities[slug];
   const offers=selectCityPartnerPrograms(evidence(st,slug),city.zips,st);
   assert.ok(offers.length,`No shopping programs at ${url}`);
   if(doc.candidateOnlyCities?.[slug])fallbackCount++;
   assert.notEqual(city.cityFirstEditorial?.decision,'QUALITY_CANDIDATE');
 }
 assert.equal(fallbackCount,320);
});

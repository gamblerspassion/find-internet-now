import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { isZipIndexEligible, cityEligibility, stateEligibility, providerCityEligibility, providerStateEligibility, isConsumerProviderIndexEligible } from '../src/seo/indexEligibility.js';
import { comparisonEligibility } from '../src/content/comparisonSeo.mjs';
import { stateBrandZipCounts } from '../src/content/stateBrandCoverage.mjs';
import { scopeSpectrumIndex } from '../src/content/territoryVisibility.mjs';
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const data=p=>JSON.parse(fs.readFileSync(path.join(base,'public/data',p),'utf8'));
const txt=p=>fs.readFileSync(path.join(base,p),'utf8');
const manifest=data('seo/release-manifest.json');
const providers=data('providers/consumer-brands.json').brands;
const index=scopeSpectrumIndex(data('providers/market-zip-index.json'));

function actualProviderProfile(id) {
 const ops=(providers[id]?.operator_ids||[]).filter(op=>index.providers[op]);
 return {verifiedNetworkBrand:!!providers[id],sourceOperatorIds:ops,marketZipCount:new Set(ops.flatMap(op=>index.providers[op].zips||[])).size};
}

test('complete source: 918 raw markets, 918 shopping shards, 918 editorial shards, 41,730 searchable ZIP records',()=>{
 const shardCount=group=>fs.readdirSync(path.join(base,'public/data',group)).filter(x=>/^\d{3}\.json$/.test(x)).length;
 for(const group of ['markets','shopping-guidance','editorial'])assert.equal(shardCount(group),918,group);
 assert.equal(data('lookup/locations.json').zips.length,41730);
 assert.equal(manifest.sourceZips,41730);
 assert.equal(manifest.rawMarketShardCount,918);
 assert.equal(manifest.rawZipRowsValidated,41730);
 assert.equal(manifest.rawMarketIntegrityComplete,true);
 assert.equal(manifest.allZipsSearchable,41730);
});

test('the release has a single non-duplicated source-approved route inventory with reproducible decision hash',()=>{
 assert.equal(manifest.schema,'fin.seo-release-manifest.v2');
 const actual=Object.values(manifest.familyPaths).flat();
 assert.deepEqual(manifest.approvedPaths,actual);
 assert.equal(actual.length,manifest.approvedTotal);
 assert.equal(new Set(actual).size,actual.length);
 assert.equal(actual.length,Object.values(manifest.counts).reduce((a,b)=>a+b,0));
 assert.ok(actual.every(p=>manifest.decisions[p]?.decision==='INDEX_APPROVED_SOURCE'));
 assert.equal(createHash('sha256').update(JSON.stringify({approved:manifest.familyPaths,decisions:manifest.decisions})).digest('hex'),manifest.sourceDecisionHash);
 assert.equal(manifest.publicPublicationAuthorized,false);
});

test('ZIP: actual approved source evidence passes; missing decision or findings fails closed',()=>{
 const zip='45240';const raw=data('markets/452.json').markets[zip];const shop=data('shopping-guidance/452.json').markets[zip];const ed=data('editorial/452.json').pages[zip];
 const page={dataStatus:raw.network_data_status,findings:raw.findings};
 assert.equal(isZipIndexEligible(page,shop,ed),true);
 assert.equal(manifest.decisions['/zip/'+zip].decision,'INDEX_APPROVED_SOURCE');
 for(const bad of [null,{...ed,selected:[]},{...ed,evidence_fingerprint:''},{...ed,decision:'EDITORIAL_REVIEW'}])
   assert.equal(isZipIndexEligible(page,shop,bad),false);
 assert.equal(isZipIndexEligible({...page,findings:[]},shop,ed),false);
 assert.equal(isZipIndexEligible({...page,dataStatus:'CONTEXT_ONLY'},shop,ed),false);
});

test('city: a strong local answer is approved; a weak or missing answer is held',()=>{
 const cities=data('overviews/cities_by_state/OH.json').cities;
 const result=cityEligibility(cities.cincinnati);
 assert.equal(result.eligible,true);
 assert.ok(result.evidenceZips?.length>=1);
 assert.equal(cityEligibility({...cities.cincinnati,geo18Comparison:null,cityNetworkComparison:null,cityLocalChoice:null,cityZipNetworkSnapshot:[]}).eligible,false);
 assert.equal(cityEligibility({...cities.cincinnati,cityEditorialQuality:null}).eligible,false);
});

test('state: different, cited ZIP findings qualify; an aggregation alone does not',()=>{
 const ohio=data('overviews/states/OH.json');
 const yes=stateEligibility(ohio);
 assert.equal(yes.eligible,true);
 assert.ok(yes.evidenceZips.every(zip=>ohio.marketIntelligence.exampleLocalFindings.some(x=>x.zip===zip)));
 assert.equal(stateEligibility({...ohio,marketIntelligence:{...ohio.marketIntelligence,exampleLocalFindings:[]}}).eligible,false);
 assert.equal(stateEligibility({...ohio,marketIntelligence:{...ohio.marketIntelligence,directEvidenceZipCount:0}}).eligible,false);
});

test('provider city: direct mapped local answers qualify, raw names and weak footprints cannot',()=>{
 const p=manifest.familyPaths.provider_city[0];const [, ,st,city,brand]=p.split('/');
 const record=data(`provider-cities/${st.toUpperCase()}.json`).cities[city].brands[brand];
 assert.equal(providerCityEligibility(record).eligible,true);
 assert.equal(providerCityEligibility({...record,operator_ids:[]}).eligible,false);
 assert.equal(providerCityEligibility({...record,reported_zips:[]}).eligible,false);
});

test('provider state: requires documented within-city or independent multi-city ZIP evidence',()=>{
 const p=manifest.familyPaths.provider_state[0];const [, ,brand,st]=p.split('/');
 const record=data(`provider-states/${st.toUpperCase()}.json`).providers[brand];
 const profile=actualProviderProfile(brand);
 assert.equal(isConsumerProviderIndexEligible(profile),true);
 assert.equal(providerStateEligibility(record,profile).eligible,true);
 assert.equal(providerStateEligibility({...record,within_city_variations:[],multi_city_source_evidence:[],multi_city_overlap_evidence:[]},profile).eligible,false);
 assert.equal(providerStateEligibility({...record,index_candidate:false},profile).eligible,false);
});

test('comparison: a curated overlapping pair has independently sourced plan differences',()=>{
 const p=manifest.familyPaths.comparison[0];const [, ,pair]=p.split('/');const [a,b]=pair.split('-vs-');
 assert.equal(comparisonEligibility(a,b,40).eligible,true);
 assert.equal(comparisonEligibility(b,a,40).eligible,false);
 assert.equal(comparisonEligibility(a,b,0).eligible,false);
 assert.deepEqual(comparisonEligibility(a,b,50,[],[]),{eligible:true,reason:'reported_overlap_address_check_no_comparable_price_examples'});
});

test('state consumer-brand count is a set union of true ZIP identities, never arithmetic of operator totals',()=>{
 const overview={zips:[{zip:'45240'},{zip:'45202'},{zip:'45201'}]};
 const brands={example:{operator_ids:['first','second']}};
 const idx={providers:{first:{zips:['45240','45202']},second:{zips:['45240','45201']}}};
 assert.deepEqual(stateBrandZipCounts(overview,brands,idx),{example:3});
 assert.deepEqual(stateBrandZipCounts(overview,brands,{providers:{first:{zips:['00000']},second:{zips:[]}}}),{example:0});
});

test('actual page templates expose the eligibility decisions and lead evidence in shopper-visible components',()=>{
 const checks={
  'src/pages/Zip/ZipPage.jsx':['isZipIndexEligible','zipLocalIntro'],
  'src/pages/Area/AreaPages.jsx':['isCityIndexEligible','isStateIndexEligible','state-evidence-below-shopping','city-measured-contrast'],
  'src/pages/ProviderCity/ProviderCityPage.jsx':['isProviderCityIndexEligible','localProviderAnswer'],
  'src/pages/ProviderState/ProviderStatePage.jsx':['isIndexCandidate','provider-state-source-comparisons'],
  'src/pages/Compare/ComparePage.jsx':['isComparisonIndexEligible','compare-price-cards']
 };
 for(const [file,terms] of Object.entries(checks))for(const term of terms)
   assert.ok(txt(file).includes(term),`${file}: ${term}`);
 const ssr=txt('src/ssr/entry-server.jsx');const prerender=txt('scripts/prerender.mjs');
 assert.ok(ssr.includes('seo/release-manifest.json'));
 assert.ok(ssr.includes('approvedPaths:plan.candidatePaths'));
 assert.ok(ssr.includes('approval.approvedPaths.length!==expanded.candidatePaths.length'));assert.ok(ssr.includes('approval.approvedPaths.some((p,i)=>p!==expanded.candidatePaths[i])'));assert.ok(ssr.includes('approval.sourceShortlistSha256!==digest'));
 assert.ok(prerender.includes('result.head.canonical!==expectedCanonical'));
 assert.ok(prerender.includes('ok!==(release?.approvedTotal ?? retained.candidateTotal)'));
 assert.ok(prerender.includes('release?.paths || await ssr.collectPaths()'));
});

test('R2 public data package includes all required categories and the worker accepts the shared manifest',()=>{
 const compiler=txt('scripts/prepare-public-r2-release.py');const worker=txt('workers/fin-site-data/index.js');
 for(const category of ["'markets'","'shopping-guidance'","'editorial'","'seo'"])assert.ok(compiler.includes(category),category);
 assert.ok(worker.includes('release-manifest'));
 assert.ok(worker.includes('city-first-map-navigation-release'));
});

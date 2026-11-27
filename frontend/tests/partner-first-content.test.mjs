import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);const ts=require('typescript');const root=path.resolve(import.meta.dirname,'..');
function loadShopping(){const p=path.join(root,'src/data/adapters/shoppingAdapter.ts');const js=ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const module={exports:{}};vm.runInNewContext(js,{exports:module.exports,module,require:(id)=>id.startsWith('../commercial/') ? require('../src/data/commercial/'+id.split('/').at(-1)) : id.startsWith('../../content/') ? require('../src/content/'+id.split('/').at(-1)) : require(id)});return module.exports}
function loadLocal(){const code=fs.readFileSync(path.join(root,'src/content/providerCityContent.js'),'utf8').replaceAll('export function','function')+'\nmodule.exports={localProviderAnswer};';const module={exports:{}};vm.runInNewContext(code,{module,exports:module.exports});return module.exports}
test('partner candidates rank first without being sold as plans or fake household coverage',()=>{
 const {buildProviderOptions}=loadShopping();const n=(id,t,p)=>({providerId:id,providerName:id,technology:t,reportedCoveragePct:p,maxDownMbps:200});
 const market={zip:"45240",state:"OH",dataStatus:"DIRECT",networks:[n('random-provider','fiber',99),n('spectrum','cable',80),n('att_air','fixed_wireless',97),n('0006945950','fixed_wireless',90),n('att','fiber',65)]};
 const offers={offers:[],featuredProviderId:null};const brands={att:{name:'AT&T',operator_ids:['att','att_air']},spectrum:{name:'Spectrum',operator_ids:['spectrum']},tmobile:{name:'T-Mobile Home Internet',operator_ids:['0006945950']}};
 const candidates={candidates:[{provider:'AT&T Fiber',provider_id:'att',technology:'fiber',address_qualified:false,status:'area_candidate'},{provider:'Spectrum',provider_id:'spectrum',technology:'cable',address_qualified:false,status:'area_candidate'},{provider:'T-Mobile Home Internet',provider_id:'0006945950',technology:'licensed fixed wireless (code 71)',address_qualified:false,status:'area_candidate'}]};
 const p=buildProviderOptions(market,offers,{},brands,candidates);
 assert.deepEqual(Array.from(p.slice(0,3),x=>x.providerId),['att','spectrum','0006945950']);
 assert.equal(p[0].offer,null);assert.equal(p[0].partnerCandidateName,'AT&T Fiber');
 assert.equal(p.find(x=>x.providerId==='random-provider').partnerCandidate,false);
 assert.equal(p.find(x=>x.providerId==='0006945950').partnerCandidate,true); // Active candidate, not qualified for checkout.
 assert.equal(p.find(x=>x.providerId==='att_air').partnerCandidate,false);
});
test('local provider content uses actual recorded geographic evidence, not invented plan prices',()=>{
 const {localProviderAnswer}=loadLocal();
 const fact=localProviderAnswer({brand_name:'ExampleNet',city:'Sampleville',local_zip_difference:{technology:'fiber',difference_points:26,higher_zip:'12345',higher_pct:78,lower_zip:'12346',lower_pct:52},local_zip_difference_source_counts:{higher:{reported_locations:78,source_location_universe:100},lower:{reported_locations:52,source_location_universe:100}},technologies:['fiber']});
 assert.match(fact,/78%/);assert.match(fact,/52%/);assert.match(fact,/12345/);assert.doesNotMatch(fact,/\$/);
 assert.equal(localProviderAnswer({brand_name:'X',city:'Y',technologies:['cable']}),null);
});
test('existing content engine remains connected to all national market and provider-city page families',()=>{
 const zip=fs.readFileSync(path.join(root,'src/pages/Zip/ZipSections.jsx'),'utf8');
 const provider=fs.readFileSync(path.join(root,'src/pages/ProviderCity/ProviderCityPage.jsx'),'utf8');
 const area=fs.readFileSync(path.join(root,'src/pages/Area/AreaPages.jsx'),'utf8');
 assert.match(zip,/blueprint\?\.lead_research/);assert.match(zip,/market\.findings/);
 assert.match(provider,/localProviderAnswer\((r|displayRecord)\)/);
 assert.match(area,/overview\.marketIntelligence\.exampleLocalFindings/);
});

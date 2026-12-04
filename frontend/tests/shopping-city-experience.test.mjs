import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import {routingRules} from '../scripts/static-hosting-lib.mjs';
import {planAfterMarketEdit} from "../src/content/requestOfferScope.mjs";
const require=createRequire(import.meta.url);
const ts=require('typescript')
const root=path.resolve(import.meta.dirname,'..');
const source=p=>fs.readFileSync(path.join(root,p),'utf8');

function loadShoppingAdapter(){
  const js=ts.transpileModule(source('src/data/adapters/shoppingAdapter.ts'),{fileName:'shoppingAdapter.ts',compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const module={exports:{}};
  vm.runInNewContext(js,{exports:module.exports,module,require:(id)=>id.startsWith('../commercial/') ? require('../src/data/commercial/'+id.split('/').at(-1)) : id.startsWith('../../content/') ? require('../src/content/'+id.split('/').at(-1)) : require(id)});
  return module.exports;
}

test('ZIP provider results favor recognizable wired services, but preserve map identity and honest offer states',()=>{
  const {buildProviderOptions}=loadShoppingAdapter();
  const network=(id,technology,pct)=>({providerId:id,providerName:id,technology,reportedCoveragePct:pct,maxDownMbps:1000,maxUpMbps:250});
  const market={networks:[network('wireless-raw','fixed_wireless',99),network('spectrum','cable',75),network('fiber-local','fiber',64),network('0006945950','fixed_wireless',98)]};
  const registry={spectrum:{name:'Spectrum'},'0006945950':{name:'T-Mobile Home Internet'},'fiber-local':{name:'Local Fiber'}};
  const brands={spectrum:{name:'Spectrum',operator_ids:['spectrum']},tmobile:{name:'T-Mobile Home Internet',operator_ids:['0006945950']}};
  const offers={offers:[],status:'none',featuredProviderId:null};
  const options=buildProviderOptions(market,offers,registry,brands);
  assert.deepEqual([...options.map(o=>o.providerId)],['spectrum','fiber-local','0006945950','wireless-raw']);
  assert.equal(options[2].name,'T-Mobile Home Internet');
  assert.equal(options[2].consumerBrandId,'tmobile');
  assert.equal(options[2].offer,null);
  assert.equal(options.some(o=>o.featured),false);
});

test('different connection products retain distinct source identities and current offers are always first',()=>{
  const {buildProviderOptions}=loadShoppingAdapter();
  const networks=[{providerId:'att',providerName:'AT&T',technology:'fiber',reportedCoveragePct:50,maxDownMbps:300},
    {providerId:'att_air',providerName:'AT&T',technology:'fixed_wireless',reportedCoveragePct:95,maxDownMbps:300}];
  const brands={att:{name:'AT&T',operator_ids:['att','att_air']}};
  let options=buildProviderOptions({networks},{offers:[],featuredProviderId:null}, {}, brands);
  assert.equal(options[0].providerId,'att');
  assert.equal(options[1].name,'AT&T Internet Air');
  assert.equal(options[1].providerId,'att_air');
  const offer={providerId:'att_air',sellable:true,plans:[{planId:'valid-current'}]};
  options=buildProviderOptions({networks},{offers:[offer],featuredProviderId:'att_air'}, {}, brands);
  assert.equal(options[0].providerId,'att_air');
  assert.equal(options[0].offer,offer);
});

test('city shopping uses actual provider-city data, not raw company IDs, and offers full navigation',()=>{
  const code=source('src/pages/Area/AreaPages.jsx');
  assert.match(code,/data-testid="city-shopping-brands"/);
  assert.match(code,/cityBrands/);
  assert.match(code,/city-brand-\$\{b\.brand_id\}/);
  assert.match(code,/localBrands\.map/);
  assert.match(code,/selectCityShoppingBrands\(cityBrands\)/);
  assert.match(code,/to=\{cityBrandHref\(b\)\}/);
  assert.match(code,/isProviderCityIndexEligible\(brand\)/);
  assert.match(code,/isProviderCityIndexEligible\(b\)/);
  assert.match(code,/`\/providers\/\$\{brand\.brand_id\}`/);
});

test('all publicly reachable informational routes have SSR loaders and static assets retain priority',()=>{
  const code=source('src/data/routeLoaders.js');
  for(const required of ['"/technology"','"/about"','"/how-it-works"','"/methodology"','"/contact"','"/privacy"','"/terms"'])assert.ok(code.includes(required),required);
  assert.match(code,/fiber\|cable\|fixed-wireless\|dsl\|satellite/);
  const net=fs.readFileSync(path.resolve(root,'../netlify.toml'),'utf8');
  // Hosting rules now originate from the build generator, not netlify.toml.
  assert.doesNotMatch(net,/\[\[redirects\]\]/);
  const install=source('scripts/install-static-hosting.mjs');
  assert.match(install,/FIN_STATIC_DELIVERY!=='1'\)\{atomicWrite\(path.join\(build,'_redirects'\),routingRules\(\)\)/);
  assert.match(install,/atomicWrite\(path.join\(next,'_redirects'\),routingRules\(true\)\)/);
  for(const mode of [false,true]) {
    const rules=routingRules(mode).trim().split('\n');
    assert.equal(rules.at(-1),'/* /.netlify/functions/fin-render?path=/:splat 200');
    for(const endpoint of ['speed-measurement','internet-inquiry','location-resolve','order-request']) assert.ok(rules.includes(`/api/${endpoint} /.netlify/functions/${endpoint} 200!`));
    if(mode) assert.equal(rules.filter(r=>r.endsWith('200!')).length,4);
  }
});

test('online request clears ZIP-scoped plan selections but retains explicit provider-profile snapshot choices',()=>{
  const form=source('src/components/checkout/OnlineRequestDialog.jsx');
  assert.match(form,/planId:planOnLocationEdit\(f,f.state,e.target.value/);
  assert.match(form,/planId:planOnLocationEdit\(f,e.target.value.toUpperCase\(\).slice\(0,2\)\)/);
  const offer={sellable:false,plans:[{planId:'snapshot',sellable:false,isDemo:false}]};
  const base={initialState:'OH',initialPlanId:'snapshot',planId:'snapshot',offer,state:'OH'};
  assert.equal(planAfterMarketEdit({...base,initialZip:'45240'}),'');
  assert.equal(planAfterMarketEdit({...base,initialZip:''}),'snapshot');
  assert.equal(planAfterMarketEdit({...base,state:'IN'}),'');
  assert.match(form,/initialPlanId/);
  assert.match(form,/request_received/);
});

test('the shipped app provides native provider-city, city, ZIP, comparison and online request routes',()=>{
  const code=source('src/App.js');
  for(const route of ['internet/:state/:city/:brand','internet/:state/:city','zip/:zip','providers/:providerId','compare/:pair'])assert.ok(code.includes(route),route);
  const city=source('src/pages/ProviderCity/ProviderCityPage.jsx');
  assert.match(city,/OnlineRequestDialog/);
  const zip=source('src/pages/Zip/ZipPage.jsx');
  assert.match(zip,/OnlineRequestDialog/);
});

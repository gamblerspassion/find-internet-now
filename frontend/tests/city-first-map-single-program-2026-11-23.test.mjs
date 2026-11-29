import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cityEligibility } from '../src/seo/indexEligibility.js';
import { selectCityPartnerPrograms } from '../src/content/cityPartnerPrograms.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = p => fs.readFileSync(path.join(root,p),'utf8');
const data = p => JSON.parse(source('public/'+p));

const oneZip = { city:'Test City',state:'OH',citySlug:'test-city',zips:[{zip:'12345'}],
  seoIndexCandidate:false,marketIntelligence:{exampleLocalFindings:[{zip:'12345',headline:'Locally researched network finding'}]}};

test('one-ZIP city with reviewed single-program answer passes; no minimum two ZIPs or providers',()=>{
  const c={...oneZip,cityFirstEditorial:{decision:'QUALITY_CANDIDATE',sourceZips:['12345'],programIds:['starlink']}};
  assert.deepEqual(cityEligibility(c).evidenceZips,['12345']);
  assert.equal(cityEligibility(c).eligible,true);
  assert.equal(cityEligibility({...c,zips:[]}).eligible,false);
  assert.equal(cityEligibility({...c,cityFirstEditorial:{...c.cityFirstEditorial,decision:'PENDING_RENDER_QA'}}).eligible,false);
  assert.equal(cityEligibility({...c,marketIntelligence:{exampleLocalFindings:[]}}).eligible,false);
});

test('one ZIP can produce one Starlink card, with its tracked link',()=>{
  const selection=selectCityPartnerPrograms({starlink:[{programId:'starlink',brandId:'starlink',rank:12,zips:['12345']}]},[{zip:'12345'}],'OH');
  assert.equal(selection.length,1);
  assert.equal(selection[0].id,'starlink');
  assert.ok(selection[0].checkoutHref?.startsWith('https://starlink.com/residential?'));
});

test('T-Mobile Home Internet is visible even when original catalog has featuredInSearch false',()=>{
  const p=selectCityPartnerPrograms({tmobile:[{programId:'t-mobile-home-internet',brandId:'tmobile',rank:10,zips:['12345']}]},[{zip:'12345'}],'OH');
  assert.equal(p.length,1);assert.equal(p[0].name,'T-Mobile Home Internet');
});

test('T-Mobile Fiber and Home Internet are separately eligible offerings, not a two-provider gate',()=>{
  const p=selectCityPartnerPrograms({
    metronet:[{programId:'t-mobile-fiber',brandId:'metronet',rank:3,zips:['12345']}],
    tmobile:[{programId:'t-mobile-home-internet',brandId:'tmobile',rank:10,zips:['12345']}]
  },[{zip:'12345'}],'OH');
  assert.deepEqual(p.map(x=>x.id),['t-mobile-fiber','t-mobile-home-internet']);
});

test('one AT&T Internet Air program and one AT&T Fiber program use distinct program records',()=>{
  const p=selectCityPartnerPrograms({att:[
    {programId:'att-fiber',brandId:'att',rank:2,zips:['12345']},
    {programId:'att-internet-air',brandId:'att',rank:11,zips:['12345']}
  ]},[{zip:'12345'}],'OH');
  assert.deepEqual(p.map(x=>x.id),['att-fiber','att-internet-air']);
});

test('Xfinity nationwide scope preserves priority and requires matching ZIP evidence',()=>{
  const e={xfinity:[{programId:'xfinity',brandId:'xfinity',rank:9,zips:['12345']}],
    frontier:[{programId:'frontier',brandId:'frontier',rank:4,zips:['12345']}]};
  assert.deepEqual(selectCityPartnerPrograms(e,['12345'],'IL').map(x=>x.id),['frontier','xfinity']);
  assert.deepEqual(selectCityPartnerPrograms(e,['99999'],'IL'),[]);
  assert.equal(selectCityPartnerPrograms(e,['12345'],'CA').find(p=>p.id==='xfinity').rank,9);
  assert.deepEqual(selectCityPartnerPrograms(e,['12345'],'IN').map(x=>x.id),['frontier','xfinity']);
});

test('all 26,702 planned city pages have a source camera; 4,476 get ZIP-context outline ids',()=>{
  const folder='data';
  const register=source('research_inputs/city-first/FIN_LOCKED_SITE_V1_CANONICAL_PAGE_REGISTER_40480.csv');
  const planned=register.split(/\r?\n/).filter(line=>/CITY_(SINGLE|MULTI)_ZCTA/.test(line));
  assert.equal(planned.length,26702);
  const outlinePath='signal/assets/region-ids/city-zcta-ids/';
  let count=0;
  for(const st of fs.readdirSync(path.join(root,'public',outlinePath)).filter(x=>x.endsWith('.json'))){
    const j=data(`${outlinePath}${st}`);
    assert.equal(j.schema,'fin-city-source-zcta-list-v1');
    for(const zips of Object.values(j.cities)){
      assert.ok(zips.length>0);assert.ok(zips.every(z=>/^\d{5}$/.test(z)));count++;
    }
  }
  assert.equal(count,4476);
});

test('source-level map integration retains truthful geography and satellite engine',()=>{
  const region=source('src/components/map/region/resolveRegionOutline.mjs');
  const engine=source('src/components/map/engine/signalEngine.js');
  const area=source('src/pages/Area/AreaPages.jsx');
  assert.match(region,/"zcta-list"/);
  assert.doesNotMatch(region,/legend:|ZIP-area outline|Local area boundary|State boundary/);
  assert.match(engine,/fin-region-outline-\$\{layerType\}/);
  assert.match(engine,/"literal", zips/);
  assert.match(area,/<AreaShopping/);
  assert.match(source('src/components/providers/AreaShopping.jsx'),/<CityPartnerOffers compact/);
  assert.match(area,/city-standalone-programs/);
});

test('real one-ZIP city source offers AT&T Internet Air, Spectrum and Starlink through existing commercial index',()=>{
  const city=data('data/overviews/cities_by_state/OH.json').cities['forest-park'];
  const evidence=data('data/commercial/partner-city-by-state/OH.json').cities['forest-park'];
  assert.equal(city.zips.length,1);
  assert.deepEqual(selectCityPartnerPrograms(evidence,city.zips,'OH').map(x=>x.id),
    ['spectrum','att-internet-air','starlink']);
});

test('city map navigation only activates ZIP-to-city destinations after a release switch',async()=>{
  const release=data('data/seo/city-first-map-navigation-release.json');
  assert.equal(release.enabled,false);
  assert.equal(release.pendingZipRouteCount,24057);
  const original=globalThis.fetch;
  const assetBase=path.join(root,'public');
  globalThis.fetch=async url=>{
    const p=path.join(assetBase,url.replace(/^\//,''));
    return fs.existsSync(p)?{ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}:{ok:false};
  };
  try{
    const {cityFirstZipMapDestination}=await import('../src/content/cityFirstMapRouting.mjs');
    assert.equal(await cityFirstZipMapDestination('01005'),'/zip/01005');
    assert.equal(await cityFirstZipMapDestination('45240'),'/zip/45240');
  } finally {globalThis.fetch=original;}
  const map=source('src/components/map/MapCanvas.jsx');
  const area=source('src/pages/Area/AreaPages.jsx');
  assert.match(map,/onZipClick: \(zip\) =>/);
  assert.match(map,/cbs\.current\.onZipClick/);
  assert.match(area,/onClearZip=\{\(\)\s*=>\s*setSelectedZip\(null\)\}/);
  assert.match(area,/setSelectedZip\(normalized\)/);
});

test('release-gated map navigation follows the canonical city for a consolidated single-ZIP town',async()=>{
  const original=globalThis.fetch;
  const assetBase=path.join(root,'public');
  globalThis.fetch=async url=>{
    if(url==='/data/seo/city-first-map-navigation-release.json')
      return {ok:true,json:async()=>({schema:'fin-city-first-map-navigation-release-v1',enabled:true})};
    const p=path.join(assetBase,url.replace(/^\//,''));
    return fs.existsSync(p)?{ok:true,json:async()=>JSON.parse(fs.readFileSync(p,'utf8'))}:{ok:false};
  };
  try{
    const {cityFirstZipMapDestination}=await import('../src/content/cityFirstMapRouting.mjs?release-test-enabled');
    assert.equal(await cityFirstZipMapDestination('45240'),'/internet/oh/forest-park?zip=45240');
    assert.equal(await cityFirstZipMapDestination('90210'),'/zip/90210');
    assert.equal(await cityFirstZipMapDestination('invalid'),'/find');
  }finally{globalThis.fetch=original;}
});

test('only verified current program prices appear on new city offer cards',()=>{
  const src=source('src/components/providers/CityPartnerOffers.jsx');
  assert.match(src,/p\.programId === program\.id && p\.isHistoricalExample !== true/);
  assert.match(src,/program\.checkoutHref/);
  assert.match(src,/Get \{program\.name\} options/);
});

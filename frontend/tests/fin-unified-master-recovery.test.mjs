import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {providerVisualTheme} from '../src/content/providerVisualTheme.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const release=JSON.parse(read('public/data/seo/release-manifest.json'));
test('one V14 renderer is used on every ZIP result; customer address is preserved',()=>{
 const s=read('src/pages/Zip/ZipHero.jsx');
 assert.match(s,/<StaticShoppingMap zip=\{market\.zip\}/);
 assert.match(s,/getAddressDisplayDraft\(market.zip\)/);
 assert.match(s,/Internet Providers at \{searchedAddress\}/);
 assert.doesNotMatch(s,/<MarketMap/);
 assert.ok(s.indexOf('zip-map-column')>s.indexOf('zip-shopping-results'));
 const css=read('src/index.css'); assert.match(css,/grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
});
test('V14 dark satellite widget and ZIP mint outline live in actual public assets',()=>{
 const w=read('public/zip-map/map-widget.html');
 for(const x of ['zip-mint-outline','#61e4c3','SAT_ESRI','selected_zip','maplibregl.Map'])assert.ok(w.includes(x),x);
 assert.ok(fs.existsSync(path.join(root,'src/components/map/ResidentialZipMap.jsx')));
});
test('all national ZIPs load within V14 same-style registry including non-residential postal context',()=>{
 const registry=JSON.parse(read('public/signal/radar/zip_registry_41730.json'));
 const files=fs.readdirSync(path.join(root,'public/zip-map/zip-index')).filter(n=>n.endsWith('.json.gz'));
 assert.equal(files.length,918);
 let count=0,postal=0;
 for(const f of files){const r=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,'public/zip-map/zip-index',f))));for(const [zip,v] of Object.entries(r)){
  assert.ok(Object.hasOwn(registry,zip)); assert.ok(['zcta','postal','point','approx-city-center'].includes(v[2]));
  if(v[2]!=='zcta') {postal++; assert.ok(Array.isArray(v[4])&&v[4].length===2);} count++;
 }}
 assert.equal(count,41730);
 assert.ok(postal>=8634);
});
test('city and state shopping appear left of SIGNAL regional maps with authoritative geographic outlines',()=>{
 const page=read('src/pages/Area/AreaPages.jsx');const map=read('src/components/map/RegionalMap.jsx');
 assert.match(page,/fin-area-hero/);assert.match(page,/city-brand-links/);
 assert.match(page,/state-provider-shortlist/);assert.match(page,/fin-area-map/);assert.match(page,/<StaticShoppingMap/);
 assert.match(map,/getRouteGeographicFrame/);assert.match(map,/MapCanvas/);
});
test('provider-city page retains brand hero, plans, source ZIP evidence, alternatives and right-side map',()=>{
 const page=read('src/pages/ProviderCity/ProviderCityPage.jsx');
 for(const token of ['fin-provider-city-hero','providerBrandCssVars(r.brand_id)','fin-map-hero','provider-city-map-region','RegionalProviderPlans','local_coverage_examples','alternatives','OnlineRequestDialog'])assert.ok(page.includes(token),token);
});
test('provider-state page retains brand hero, source city/ZIP evidence, right-side SIGNAL map, order flow',()=>{
 const page=read('src/pages/ProviderState/ProviderStatePage.jsx');
 for(const token of ['fin-provider-state-hero','providerBrandCssVars(record.brand_id)','fin-map-hero','provider-state-map-region','StaticShoppingMap','multi_city_source_evidence','OnlineRequestDialog'])assert.ok(page.includes(token),token);
});
test('national provider page retains source shopping sections and search, not empty hero mockup',()=>{
 const page=read('src/pages/Provider/ProviderPages.jsx');
 for(const x of ['fin-provider-hero','providerBrandCssVars(profile.id)','ProviderPlanCards','ProviderBuyingGuide','ProviderComparisons','ProviderFaq','LocationSearch','provider-state-directory','OnlineRequestDialog'])assert.ok(page.includes(x),x);
});
test('branded local plan cards load existing logos from provider identifier',()=>{
 const s=read('src/components/providers/LocalOfferCards.jsx');
 assert.match(s,/ProviderMark profile=\{\{id:b.id,name:b.name\}\}/);
 assert.match(s,/providerBrandCssVars\(b.id\)/);
 assert.match(s,/onChoose\(b, plan.planId\)/);
});
test('provider palette differentiates major brands',()=>{
 for(const x of ['att','spectrum','xfinity','verizon','frontier','brightspeed','optimum','kinetic','metronet','tmobile','starlink']){
  const a=providerVisualTheme(x);assert.match(a.accent,/^#[0-9a-f]{6}$/);assert.match(a.deep,/^#[0-9a-f]{6}$/);
 }
 assert.notEqual(providerVisualTheme('verizon').deep,providerVisualTheme('xfinity').deep);
});
test('comparison pages contain full source-backed content and branded VS hero and index',()=>{
 const c=read('src/pages/Compare/ComparePage.jsx');
 for(const s of ['MatchupHero','MatchupSpeedBars','MatchupCorner','comparisonEvidenceMeta','fin-matchup-discovery-card','ProviderMark','OnlineRequestDialog','faqs','sharedCount'])assert.ok(c.includes(s),s);
 assert.ok(fs.existsSync(path.join(root,'src/pages/Compare/CompareMatchup.css')));
});
test('sales-first directory with logo.dev preserves complete A-Z and featured shopping programs',()=>{
 const p=read('src/pages/Provider/ProviderPages.jsx');
 for(const s of ['provider-directory-featured-list','provider-directory-letters','provider-directory-list','featuredDirectoryProviders','ProviderMark'])assert.ok(p.includes(s),s);
 const data=JSON.parse(read('public/data/providers/national-directory.json'));
 assert.equal(data.providers.length,350);
});
test('same source keeps all earlier approved SEO routes and all consumer provider profiles',()=>{
 assert.equal(release.approvedTotal,42184);
 for(const [k,n] of Object.entries({zip:32488,city:2481,provider_city:6849,provider_state:256,provider:14,comparison:18}))assert.equal(release.counts[k],n,k);
});
test('checkout and partner pricing source retained intact and address search exists',()=>{
 const req=read('src/components/checkout/OnlineRequestDialog.jsx');const map=read('src/pages/Zip/ZipHero.jsx');
 assert.match(req,/orderRequestEndpoint/);assert.match(map,/onCheck=\{onCheck\}/);
 assert.ok(fs.existsSync(path.join(root,'src/content/providerPlans.mjs')));
});

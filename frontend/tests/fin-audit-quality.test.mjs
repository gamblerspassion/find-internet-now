import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {providerVisualTheme} from '../src/content/providerVisualTheme.mjs';
import {comparisonBrandTheme} from '../src/content/comparisonVisualTheme.mjs';
import {getProviderPlanExamples} from '../src/content/providerPlans.mjs';
import {providerLogoSources} from '../src/data/providers/logoDev.mjs';
const src = file => fs.readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
const manifest=JSON.parse(fs.readFileSync(new URL('../public/data/seo/release-manifest.json',import.meta.url),'utf8'));
const brands=['att','spectrum','xfinity','frontier','brightspeed','verizon','tmobile','metronet','optimum','kinetic','altafiber','starlink','hughesnet','viasat'];

test('all established provider identities have matching colors on national, local and comparison pages',()=>{
 for(const id of brands) assert.equal(providerVisualTheme(id).accent.toLowerCase(),comparisonBrandTheme(id).accent.toLowerCase(),id);
});
test('every established provider maps to a real logo candidate',()=>{
 for(const id of brands){const sources=providerLogoSources({id,name:id});assert.ok(sources.length>0,id);assert.match(sources[0],/^(https:\/\/|\/)/,id);}
});
test('the provider showcase CSS is loaded after main Tailwind styles',()=>{
 const index=src('index.js');assert.ok(index.indexOf('import "@/index.css"')<index.indexOf('import "./styles/provider-showcase.css"'));
});
test('branded city/state cards keep consumer logo identities and source-backed destinations',()=>{
 const area=src('pages/Area/AreaPages.jsx');
 assert.match(area,/ProviderMark profile=\{\{id:b\.brand_id,name:b\.brand_name\}\}/);
 assert.match(area,/ProviderMark profile=\{\{id:b\.brandId,name:b\.brandName\}\}/);
 assert.match(area,/const cityBrandHref = brand => isProviderCityIndexEligible\(brand\)/);
 assert.match(area,/isProviderCityIndexEligible\(b\) \? 'Local details →' : 'Provider overview →'/);
});
test('all local providers remain accessible while initial hero highlights only four',()=>{
 const area=src('pages/Area/AreaPages.jsx');
 assert.match(area,/localBrands\.slice\(0,4\)/);
 assert.match(area,/localBrands\.slice\(4\)/);
 assert.match(area,/localBrands\.length>4 && <details/);
 assert.match(area,/city-more-provider-links/);
});
test('state hero shows six brands, the remainder accessible without creating dead end pages',()=>{
 const area=src('pages/Area/AreaPages.jsx');
 assert.match(area,/stateBrands\.slice\(0,6\)/);
 assert.match(area,/stateBrands\.slice\(6\)/);
 assert.match(area,/state-more-provider-links/);
});
test('local plan requests and provider-city/state examples use their actual state',()=>{
 const local=src('components/providers/LocalOfferCards.jsx');
 assert.match(local,/state \? getProviderPlanExamples\(b\.id, state\)/);
 const area=src('pages/Area/AreaPages.jsx');assert.match(area,/brands=\{shopperBrands\} state=\{overview\.state\}/);
 assert.match(src('pages/ProviderCity/ProviderCityPage.jsx'),/getProviderPlanExamples\(r\.brand_id,r\.state,localProgram\?\.technology\)/);
 assert.match(src('pages/ProviderState/ProviderStatePage.jsx'),/getProviderPlanExamples\(record\.brand_id,record\.state\)/);
});
test('Ohio-only published Kinetic plan never appears as published in California',()=>{
 assert.equal(getProviderPlanExamples('kinetic','OH').find(p=>!p.isHistoricalExample)?.priceMonthly,24.99);
 assert.equal(getProviderPlanExamples('kinetic','CA').find(p=>!p.isHistoricalExample),undefined);
});
test('ZIP results still use one V14-style map renderer with provider shopping and ordering',()=>{
 const zip=src('pages/Zip/ZipHero.jsx');
 assert.match(zip,/<StaticShoppingMap zip=\{market\.zip\}/);
 assert.doesNotMatch(zip,/<MarketMap/);
 assert.match(zip,/ProviderList options=\{options\}/);
 assert.match(zip,/onCheck=\{onCheck\}/);
});
test('the source-approved release index is duplicate-free across all page families',()=>{
 const paths=Object.values(manifest.familyPaths).flat();
 assert.equal(paths.length,42184);
 assert.equal(new Set(paths).size,paths.length);
 assert.equal(manifest.status,'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA');
});

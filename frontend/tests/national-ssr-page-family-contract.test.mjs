import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
const base=path.resolve(import.meta.dirname,'../public/data');
const read=(p)=>JSON.parse(fs.readFileSync(path.join(base,p),'utf8'));

test('all national candidate URLs are accepted by the deployed HTML SSR route gate',()=>{
 const seo=JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname,'../reports/SEO_PUBLICATION_AUDIT.json'),'utf8'));
 const families={
   zip:read('lookup/locations.json').zips.map(z=>`/zip/${z.zip}`),
   city:read('provider-cities/seo-eligibility.json').cityPaths,
   provider_city:read('provider-cities/seo-eligibility.json').providerCityPaths,
   provider_state:read('provider-states/manifest.json').paths,
   provider:Object.keys(read('providers/consumer-brands.json').brands).map(x=>`/providers/${x}`),
   state:Object.keys(read('provider-cities/manifest.json').by_state).map(x=>`/internet/${x.toLowerCase()}`),
 };
 for(const [family,paths] of Object.entries(families))for(const page of paths){
   assert.ok(validPublicPagePath(page),`SSR rejects ${family} page: ${page}`);
 }
 assert.equal(families.provider_state.length,read('provider-states/manifest.json').paths.length);
 assert.equal(read('seo/release-manifest.json').familyPaths.provider_state.length,seo.totals.selectedProviderStates);
 assert.equal(families.provider_city.length,seo.totals.selectedProviderCities);
 assert.equal(families.city.length,seo.totals.selectedCities);
 assert.equal(families.zip.length,seo.totals.sourceZips);
});

test('SSR rejects unknown family structures, unsafe URLs, malformed ZIPs and extra segments',()=>{
 for(const page of ['/providers/frontier/oh/cincinnati','/providers/frontier/OH','/providers/frontier/new-york','/internet/oh/cincinnati/frontier/unexpected', '/zip/1234','/zip/123456','/zip/abcde','/data/private.json','/secrets','/providers/../../secret','//providers/frontier/oh','/providers/frontier/oh/extra','/admin']){
   assert.equal(validPublicPagePath(page),false,page);
 }
 for(const page of ['/providers/frontier/oh','/providers/att/tx','/providers/spectrum/fl','/providers/optimum/nj']){
  assert.equal(validPublicPagePath(page),true,page);
 }
});

test('ZIP prerender uses precisely the same editorial eligibility as publication and on-page SEO',()=>{
 const source=fs.readFileSync(path.resolve(import.meta.dirname,'../src/ssr/entry-server.jsx'),'utf8');
 const zip=fs.readFileSync(path.resolve(import.meta.dirname,'../src/pages/Zip/ZipPage.jsx'),'utf8');
 assert.match(source,/seo\/release-manifest\.json/);
 assert.match(source,/approvedPaths:plan.candidatePaths/);
 assert.match(zip,/isZipIndexEligible\(market, shoppingIntelligence, editorialDecision\)/);
});

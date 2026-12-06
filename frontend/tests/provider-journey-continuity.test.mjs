import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shoppingSearchDestination } from '../src/content/shoppingSearchDestination.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');

test('regional searches retain brand and national provider sales open direct branded requests',()=>{
  assert.equal(shoppingSearchDestination('/zip/45240',{providerId:'brightspeed'}),'/zip/45240?provider=brightspeed');
  assert.equal(shoppingSearchDestination('/zip/45240',{providerId:'att',intent:'moving'}),'/zip/45240?intent=moving&provider=att');
  assert.equal(shoppingSearchDestination('/zip/45240?source=nearby',{providerId:'frontier'}),'/zip/45240?source=nearby&provider=frontier');
  assert.equal(shoppingSearchDestination('/internet/oh/forest-park',{providerId:'frontier'}),'/internet/oh/forest-park');
  assert.equal(shoppingSearchDestination('/zip/45240',{providerId:'BAD PROVIDER'}),'/zip/45240');
  const search=read('src/components/search/LocationSearch.jsx');
  assert.match(search,/preferredProvider \|\| sourceParams\.get\("provider"\)/);
  assert.match(search,/shoppingSearchDestination\(s\.href, \{ providerId: brand, intent \}\)/);
  assert.doesNotMatch(search,/Help me find internet|checkout\/DeferredRequestDialog/); // Branded search navigation remains; the removed help form is not a provider order.
  const city=read('src/pages/ProviderCity/ProviderCityPage.jsx');
  const state=read('src/pages/ProviderState/ProviderStatePage.jsx');
  const profile=read('src/pages/Provider/ProviderPages.jsx');
  assert.match(city,/testPrefix="provider-city-search" preferredProvider=\{r\.brand_id\}/);
  assert.match(state,/testPrefix="provider-state-search" preferredProvider=\{record\.brand_id\}/);
  const sales=profile.slice(profile.indexOf("export function ProviderPage()"));
  assert.doesNotMatch(sales,/<LocationSearch/);
  assert.match(sales,/<ProviderPlanCards[^>]*onChoose=\{choose\}/);
  assert.match(sales,/providerId=\{profile\.id\}/);
  assert.match(sales,/initialPlanId=\{request\.planId\}/);
});

test('Spectrum context stays within Cincinnati/Dayton region without affecting others',()=>{
  assert.equal(shoppingSearchDestination('/zip/45240',{providerId:'spectrum'}),'/zip/45240?provider=spectrum');
  assert.equal(shoppingSearchDestination('/zip/78250',{providerId:'spectrum'}),'/zip/78250');
  assert.equal(shoppingSearchDestination('/zip/43215',{providerId:'spectrum'}),'/zip/43215');
  assert.equal(shoppingSearchDestination('/zip/78250',{providerId:'att'}),'/zip/78250?provider=att');
  const zip=read('src/pages/Zip/ZipPage.jsx');
  assert.match(zip,/isBrandInSalesMarket\(requestedBrand, market\.state, market\.zip\)/);
});

test('comparison table activates the clicked provider immediately rather than just updating URL',()=>{
  const sections=read('src/pages/Zip/ZipSections.jsx');
  assert.match(sections,/page="zip-local-comparison"/);
  assert.match(sections,/selectProvider\(id, true\); onCheck\?\.\(id\)/);
  assert.match(sections,/zip-local-compare-check-\$\{o\.providerId\}/);
  assert.doesNotMatch(sections,/to=\{`\/zip\/\$\{market\.zip\}\?provider=/);
  const card=read('src/components/providers/ProviderCard.jsx');
  assert.match(card,/onCheck=\{pid => \{ choose\(\); onCheck\?\.\(pid\); \}\}/);
});

test('changing provider query on the same ZIP reselects the requested provider',()=>{
  const selection=read('src/hooks/useSelection.js');
  const zip=read('src/pages/Zip/ZipPage.jsx');
  assert.match(selection,/case "route"/);
  assert.match(selection,/\[zip, routeKey, initialProviderId, explicitSelection\]/);
  assert.match(zip,/routeKey=\{`\$\{market\.zip\}:\$\{requestedBrand\}`\}/);
  assert.match(zip,/explicitSelection=\{Boolean\(matchingRequested\)\}/);
  assert.match(zip,/const preselected = scopedBrand \? matchingRequested/);
  assert.match(zip,/matchingRequested/);
});

test('unmatched requested brands retain a visible next action without replacing them with another network',()=>{
  const zip=read('src/pages/Zip/ZipPage.jsx');
  const hero=read('src/pages/Zip/ZipHero.jsx');
  assert.match(zip,/const brandId = option\?\.consumerBrandId \|\| \(providerId === scopedBrand \? scopedBrand : ""\)/);
  assert.match(zip,/providerPageRequestOffer\(brandId, providerName, programPlans\)/);
  assert.match(zip,/const programPlans = programId \? brandPlans\.filter/);
  assert.match(hero,/data-testid="zip-requested-provider-check"/);
  assert.match(zip,/options\.indexOf\(matchingRequested\) >= 3/);
  assert.match(zip,/requestedBrand=\{requestedBrand\}/);
  assert.match(hero,/onCheck\?\.\(requestedProviderActionId \|\| requestedBrand\)/);
});

test('provider-state bottom CTA opens branded form instead of abandoning state/provider on /find',()=>{
  const state=read('src/pages/ProviderState/ProviderStatePage.jsx');
  assert.match(state,/data-testid="provider-state-bottom-check"/);
  assert.match(state,/onClick=\{\(\) => choose\(null,''\)\}/);
  assert.doesNotMatch(state,/<Link to="\/find"/);
  assert.match(state,/providerId=\{record\.brand_id\} state=\{record\.state\}/);
});

test('compact sticky section CTA uses existing provider action only after a provider is engaged',()=>{
  const nav=read('src/pages/Zip/ZipSections.jsx');
  const selection=read('src/hooks/useSelection.js');
  assert.match(nav,/selection\.providerEngaged \? options\.find/);
  assert.match(nav,/page="zip-sticky-nav"/);
  assert.match(nav,/max-w-\[46vw\]/);
  assert.match(nav,/data-testid="zip-section-nav-links"/);
  assert.match(selection,/providerEngaged: Boolean\(providerId && explicitSelection\)/);
  assert.match(selection,/providerEngaged: Boolean\(a\.providerId \?\? s\.providerId\)/);
  assert.match(nav,/testId="zip-sticky-provider-action"/);
});

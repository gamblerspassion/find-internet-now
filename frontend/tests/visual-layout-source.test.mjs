import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root = new URL('../', import.meta.url);
const src = rel => fs.readFileSync(new URL(rel, root),'utf8');
const data = rel => JSON.parse(src(`public/data/${rel}`));

test('ZIP first viewport uses the approved 51/49 split, real SIGNAL and offer-first mobile', () => {
  const hero=src('src/pages/Zip/ZipHero.jsx');
  const css=src('src/index.css');
  assert.match(css,/grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
  assert.match(css,/fin-results-map \{[^}]*height: 288px/);
  assert.match(css,/fin-results-provider-card/);
  assert.match(hero,/<StaticShoppingMap zip=\{market\.zip\}/);
  assert.doesNotMatch(hero,/zip-expand-map/);
  assert.ok(hero.indexOf('zip-map-column')>hero.indexOf('zip-shopping-results'));
  assert.match(hero,/initialLimit=\{6\}/);
  assert.doesNotMatch(hero,/<BottomSheet/);
});

test('one compact source-backed offer row, without card research; all networks reachable',()=>{
  const card=src('src/components/providers/ProviderCard.jsx');
  const list=src('src/components/providers/ProviderList.jsx');
  assert.match(card,/ProviderMark/);
  assert.match(card,/ProviderAction/);
  assert.match(card,/fin-results-provider-name/);
  assert.doesNotMatch(card,/onViewCoverage|onCompare|Why this provider appears/);
  assert.match(list,/shownFeatured = featured;/);assert.doesNotMatch(list,/collapsed=\{/);
  assert.match(list,/additional-reported-networks/);
  assert.match(list,/Other internet providers/);
  assert.match(list,/isFeaturedOption/);
  assert.match(src("src/content/localShoppingExperience.mjs"),/partnerCandidate/);
});

test('City, state and provider-city pages use compact real brand panels and the shared SIGNAL map', () => {
  const area=src('src/pages/Area/AreaPages.jsx');
  const local=src('src/pages/ProviderCity/ProviderCityPage.jsx');
  const provider=src('src/pages/Provider/ProviderPages.jsx');
  assert.match(area,/state-provider-shortlist/);
  assert.match(area,/city-brand-links/);
  assert.match(area,/partnerBrandRank/);
  assert.match(area,/city-zip-directory/);
  assert.match(area,/<StaticShoppingMap/);
  assert.match(local,/provider-city-signal-map/);
  assert.match(local,/<StaticShoppingMap/);
  assert.match(local,/localProviderAnswer/);
  assert.match(provider,/provider-city-directory-search/);
  assert.match(provider,/provider-national-tech-summary/);
});

test('Original SIGNAL engine stays the default and satellite remains selected', () => {
  const map=src('src/components/map/engine/signalEngine.js');
  const regional=src('src/components/map/RegionalMap.jsx');
  const zipmap=src('src/components/map/MarketMap.jsx');
  assert.match(map,/SignalG2Map/);
  assert.match(map,/SignalG2Controller/);
  assert.match(regional,/basemap="satellite"/);
  assert.match(zipmap,/basemap = "satellite"/);
  for (const k of ['zcta','state','place','county','h3_coverage_r4','h3_coverage_r6']) {
    assert.ok(fs.statSync(new URL(`public/signal/assets/tiles/${k}.pmtiles`,root)).size>100,`missing tile ${k}`);
  }
});

test('Verizon Fios and 5G service labels are distinct and grounded in real operator records', () => {
  const shopping=src('src/data/adapters/shoppingAdapter.ts');
  const registry=data('providers/registry.json').providers;
  const b=data('commercial-candidates/100.json').markets['10001'];
  assert.equal(registry['0003469442'].name,'Verizon');
  assert.ok(registry['0003469442'].technologies.includes('fiber'));
  assert.ok(b.candidates.some(c=>c.provider==='Verizon Fios'));
  assert.match(shopping,/id === "0003469442"[\s\S]+?"Verizon Fios"/);
  assert.match(shopping,/"Verizon 5G Home Internet"/);
});

test('ZIP source-backed research and local provider insights were preserved', () => {
  const zip=src('src/pages/Zip/ZipSections.jsx');
  const local=src('src/pages/ProviderCity/ProviderCityPage.jsx');
  assert.match(zip,/<ShoppingInsights/);
  assert.match(zip,/lead_research/);
  assert.match(zip,/research\.faqs/);
  assert.match(zip,/SpeedSection/);
  assert.match(zip,/NearbySection/);
  assert.match(local,/local-differences/);
});

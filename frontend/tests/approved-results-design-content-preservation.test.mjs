import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
const src = name => readFileSync(new URL('../src/'+name, import.meta.url),'utf8');
const data = name => readFileSync(new URL('../public/data/'+name, import.meta.url));
const sha = buffer => createHash('sha256').update(buffer).digest('hex');

test('approved desktop/mobile ZIP first screen uses one shopping design with the noninteractive satellite display',()=>{
  const hero=src('pages/Zip/ZipHero.jsx');
  const list=src('components/providers/ProviderList.jsx');
  const card=src('components/providers/ProviderCard.jsx');
  const action=src('components/providers/ProviderAction.jsx');
  const map=src('components/map/static/StaticShoppingMap.jsx');
  const widget=readFileSync(new URL('../public/zip-map/map-widget.html',import.meta.url),'utf8');
  const css=src('index.css');
  assert.ok(hero.indexOf('zip-location-header') < hero.indexOf('zip-map-column'));
  assert.ok(hero.indexOf('zip-map-column') > hero.indexOf('zip-shopping-results'));
  assert.match(hero, /<StaticShoppingMap zip=\{market\.zip\}/);
  assert.match(css, /fin-results-ui \{ display: grid/);
  assert.match(css, /grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
  assert.match(css, /fin-results-map \{[^}]*height: 288px/);
  assert.match(css, /fin-results-order-button \{[^}]*#1669ff/);
  assert.match(list, /featured = visible\.filter\(isOrderable\)/);
  assert.match(list, /additional = visible\.filter/);
  assert.match(card, /ProviderMark/);
  assert.match(card, /ProviderAction/);
  assert.match(action, /const label = `Order \$\{name\}`/);
  assert.match(action, /provider_checkout_handoff/);
  assert.doesNotMatch(card, /Why this provider appears|onCompare|onViewCoverage|Past advertised from/);
  assert.doesNotMatch(map, /<iframe|<MapControls|<MapCanvas/);
  assert.match(map, /loadOutline/); assert.match(map, /outlineFrame/);
  assert.match(widget, /selected_zip/);
  assert.match(widget, /SAT_ESRI/);
});

test('historical prices cannot become order-card headline prices',()=>{
  const card=src('components/providers/ProviderCard.jsx');
  const price=src('components/providers/providerPriceSummary.mjs');
  assert.match(card, /!price.historical/);
  assert.match(card, /providerPriceSummary\(option, state, researchOnly\)/);
  assert.match(card, /!researchOnly \|\| price.informationalOnly/);
  assert.match(card, /currentPrice \?/);
  assert.match(price, /shoppingPrice/);
  assert.match(src('data/commercial/shoppingPriceCatalog.mjs'),/offer\?\.sellable===true/);
  assert.doesNotMatch(card, /Archived example|not a current quote/);
});

test('existing order intake remains provider-selected and does not claim confirmed carrier order',()=>{
  const zip=src('pages/Zip/ZipPage.jsx');
  const form=src('components/checkout/OnlineRequestDialog.jsx');
  assert.match(zip, /onCheck=\{onCheck\}/);
  assert.match(zip, /<OnlineRequestDialog/);
  assert.match(form, /siteConfig.orderRequestEndpoint/);
  assert.match(form, /request_received/);
  assert.match(form, /Your request was sent/);
  assert.match(form, /Request service — \$\{selectedProviderName\}/);
});

test('ZIP research and sitemap modules are preserved; city-first eligibility has an explicit reviewed exception',()=>{
  const pre = {
    'seo/sitemap.ts':'716b5f7937eaf7511dd1ef50eed8ec1ba46910c737ce3a5874e96b50a5deda39'
  };
  for(const [name,hash] of Object.entries(pre)) assert.equal(sha(src(name)),hash,`${name} changed unexpectedly`);
  assert.match(src('seo/indexEligibility.js'),/cityFirstEditorial/);
  assert.doesNotMatch(src('seo/indexEligibility.js'),/city.zips.length < 2/);
  const zip=src('pages/Zip/ZipPage.jsx');
  assert.match(zip,/<ZipSections/);
  const sections=src('pages/Zip/ZipSections.jsx');
  for(const required of ['ShoppingInsights','NearbySection','SpeedSection','research.faqs','research.buyingGuidance','market.findings','HeadToHeadSection','research.citations','research.methodology','id="sources"']) assert.ok(sections.includes(required));
});

test('national evidence and SIGNAL assets are complete, not a reduced mockup',()=>{
  for(const family of ['markets','shopping-guidance','editorial']) {
    const files=readdirSync(new URL(`../public/data/${family}/`,import.meta.url)).filter(f=>f.endsWith('.json'));
    assert.equal(files.length,918,`${family} must retain all 918 national shards`);
  }
  const lookup=JSON.parse(data('lookup/locations.json'));
  assert.equal(Object.keys(lookup.zips || {}).length,41730,'all national ZIPs must remain searchable');
  assert.ok(statSync(new URL('../public/signal/assets/tiles/h3_coverage_r4.pmtiles',import.meta.url)).size>100);
  assert.ok(statSync(new URL('../public/signal/assets/tiles/zcta.pmtiles',import.meta.url)).size>100);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { providerPriceSummary } from '../src/components/providers/providerPriceSummary.mjs';
const src = path => readFileSync(new URL('../src/'+path, import.meta.url), 'utf8');

test('dated Internet4All snapshots never become headline prices; current partner offers can', () => {
  const historical = providerPriceSummary({offer:{sellable:false, plans:[
    {priceMonthly:50,verifiedAt:'2026-10-24'}, {priceMonthly:30,verifiedAt:'2026-10-24'}]}});
  assert.equal(historical, null);
  const partner = providerPriceSummary({partnerProgram:{id:'att-fiber'},offer:{sellable:false}});
  assert.equal(partner.amount, 35);
  assert.equal(partner.sourceKind, 'provider_public_website');
  assert.equal(partner.historical, false);
  const local = providerPriceSummary({offer:{sellable:true,plans:[{priceMonthly:45}]}});
  assert.equal(local.amount,45);
  assert.equal(local.historical,false);
  assert.equal(providerPriceSummary({offer:null,partnerProgram:null}),null);
});
test('partner-only public starting prices never leak into FCC-only network cards', () => {
  const card = src('components/providers/ProviderCard.jsx');
  const candidate = src('components/providers/CommercialCandidatesPanel.jsx');
  assert.match(card,/providerPriceSummary\(option, state, researchOnly\)/);assert.match(card,/!researchOnly \|\| price.informationalOnly/);
  assert.match(candidate,/getPartnerStartingPrice\(program.id, market\?\.state\)/);
  assert.doesNotMatch(card,/Archived example|Past advertised from/);
  assert.match(card,/visible-price/);
});
test('approved mobile shopping hierarchy, with current prices only on the offer card', () => {
  const hero=src('pages/Zip/ZipHero.jsx');
  const card=src('components/providers/ProviderCard.jsx');
  const list=src('components/providers/ProviderList.jsx');
  assert.match(hero,/zip-mobile-change-location/);
  assert.match(hero,/zip-evidence-mobile/);
  assert.ok(hero.indexOf('zip-map-column') > hero.indexOf('zip-shopping-results'));
  assert.ok(hero.indexOf('<ProviderList') < hero.indexOf('data-testid="zip-evidence-mobile"'));
  assert.match(card,/providerPriceSummary\(option, state, researchOnly\)/);
  assert.match(card,/!price\.historical/);
  assert.match(card,/visible-price/);
  assert.match(card,/check-current-price/);
  assert.doesNotMatch(card,/Why this provider appears|Past advertised from/);
  assert.ok(list.indexOf('<ShoppingFilters') < list.indexOf('featured.map'));
  assert.match(src('pages/Zip/ZipPage.jsx'),/options.indexOf\(matchingRequested\) >= 3/);
});

test('regional SIGNAL satellite engine remains available; ZIP results use the separate satellite iframe',()=>{
  const market=src('components/map/MarketMap.jsx');
  const hero=src('pages/Zip/ZipHero.jsx');
  assert.match(hero, /<StaticShoppingMap/);
  assert.doesNotMatch(hero, /<MarketMap/);
  const registry=src('components/map/engine/registry.js');
  const engine=src('components/map/engine/signalEngine.js');
  assert.match(market,/basemap = "satellite"/);
  assert.match(registry,/signalEngine/);
  assert.match(engine,/SignalG2Map/);
});

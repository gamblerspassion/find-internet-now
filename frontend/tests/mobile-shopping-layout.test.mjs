import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initialProviderPreviewCount, nextProviderExtraCount } from '../src/components/providers/providerDisplay.mjs';
const source = name => fs.readFileSync(new URL(`../src/${name}`, import.meta.url),'utf8');

test('mobile first-view featured choices stay short; reported networks and filters remain accessible', () => {
  assert.equal(initialProviderPreviewCount(false,6),3);
  assert.equal(initialProviderPreviewCount(true,6),6);
  assert.equal(nextProviderExtraCount(0,18,3),6);
  const list=source('components/providers/ProviderList.jsx');
  assert.match(list,/shownFeatured = featured\.slice\(0, baseLimit \+ extraVisible\)/);
  assert.match(list,/featured = visible\.filter\(isOrderable\)/);
  assert.match(list,/additional = visible\.filter/);
  assert.match(list,/Show more featured providers/);
  assert.match(list,/additional-reported-networks/);
  assert.match(list,/<ShoppingFilters/);
  assert.ok(list.indexOf("<ShoppingFilters")<list.indexOf("featured.map"));
  assert.match(list,/matchMedia\("\(min-width: 640px\)"\)/);
});

test('ZIP page renders location, offers, map before preserving all source research below',()=>{
  const hero=source('pages/Zip/ZipHero.jsx');
  const zip=source('pages/Zip/ZipPage.jsx');
  const sections=source('pages/Zip/ZipSections.jsx');
  const css=fs.readFileSync(new URL('../src/index.css',import.meta.url),'utf8');
  assert.ok(hero.indexOf('data-testid="zip-location-header"') < hero.indexOf('data-testid="zip-map-column"'));
  assert.ok(hero.indexOf('data-testid="zip-map-column"') > hero.indexOf('data-testid="zip-shopping-results"'));
  assert.ok(hero.indexOf('<ProviderList') < hero.indexOf('data-testid="zip-evidence-mobile"'));
  assert.match(css,/fin-results-ui.*display: grid/);
  assert.match(css,/grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
  assert.match(css,/fin-results-map \{[^}]*height: 288px/);
  assert.doesNotMatch(css,/fin-results-shopping[^}]*overflow-y: auto/);
  assert.doesNotMatch(hero,/zip-expand-map/);
  assert.match(zip,/<ZipSections/);
  for(const marker of ['<ShoppingInsights','<SpeedSection','<NearbySection','id="sources"']) assert.ok(sections.includes(marker));
});

test('provider ordering uses one consistent Order name CTA and avoids competing card buttons',()=>{
  const action=source('components/providers/ProviderAction.jsx');
  const card=source('components/providers/ProviderCard.jsx');
  const css=fs.readFileSync(new URL('../src/index.css',import.meta.url),'utf8');
  assert.match(action,/const label = `Order \$\{name\}`/);
  assert.match(action,/option\.checkoutHref/);
  assert.match(action,/onCheck\?\.\(option\.providerId\)/);
  assert.match(card,/ProviderAction/);
  assert.doesNotMatch(card,/Why this provider appears|onCompare|onViewCoverage/);
  assert.match(css,/fin-results-order-button/);
});

test('homepage collapses state directories and technology/speed guidance instead of deleting source information',()=>{
  const home=source('pages/Home/Home.jsx');
  const hero=source('pages/Home/HomeHero.jsx');
  const footer=source('components/layout/SiteFooter.jsx');
  assert.match(home,/home-mobile-state-directory/);
  assert.match(home,/home-tech-mobile-accordions/);
  assert.match(home,/home-compact-learning/);
  assert.match(home,/All technology guides/);
  assert.match(home,/research/);
  assert.match(home,/i >= 4 \? "hidden sm:block"/);
  assert.match(footer,/footer-mobile-state-directory/);
  assert.match(hero,/h-\[260px\]/);
  assert.match(hero,/national-network-hero\.webp/);
});


test('homepage static visual does not present fake zoom/layer controls',()=>{
  const home=source('pages/Home/HomeHero.jsx');
  assert.match(home,/home-static-map-image/);
  assert.match(home,/Illustrative network visualization/);
  assert.doesNotMatch(home,/HomeMapChrome|home-map-zoom|home-map-layers-toggle/);
  // The underlying geographic research remains accessible elsewhere in the site.
  assert.match(source('pages/Explore/ExplorePage.jsx'),/MapCanvas/);
});

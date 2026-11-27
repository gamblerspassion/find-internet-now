import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const src=p=>readFileSync(join(root,'src',p),'utf8');
test('city shows genuine commercial program cards in LEFT HERO next to right map',()=>{
  const area=src('pages/Area/AreaPages.jsx');
  const head=area.indexOf('<section className={`fin-area-hero');
  const map=area.indexOf('className="fin-area-map',head);
  const heroOffers=area.indexOf('<CityPartnerOffers compact',head);
  assert.ok(head>=0 && heroOffers>head && map>head && heroOffers<map);
  assert.match(area,/activeCityPrograms/);
  assert.match(area,/cityPrograms\.length === 0 && <LocalOfferCards/);
  assert.doesNotMatch(area,/cityPrograms\.length > 0\s*\? <CityPartnerOffers place=/);
});
test('compact city provider cards use single-program and plan-specific checkout paths',()=>{
  const code=src('components/providers/CityPartnerOffers.jsx');
  for(const key of ['if (compact)','fin-city-hero-offer','program.checkoutHref','p.programId === program.id && p.isHistoricalExample !== true','onChoose(selected, display.planId']) assert.ok(code.includes(key),key);
});
test('ZIP hero retains left results/right map at desktop',()=>{
  const css=src('index.css');
  assert.match(css,/fin-results-ui \{ grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
  assert.match(css,/fin-results-shopping \{ order: unset; grid-column: 1; grid-row: 2;/);
  assert.match(css,/fin-results-map-column \{ order: unset; grid-column: 2; grid-row: 1 \/ span 2;/);
});
test('global location search exists on every page, and ZIP search respects canonical release gate',()=>{
  const header=src('components/layout/SiteHeader.jsx');
  const search=src('components/search/LocationSearch.jsx');
  assert.match(header,/global-location-search/);
  assert.match(header,/LocationSearch variant="compact"/);
  assert.match(search,/cityFirstZipMapDestination\(s.zip\)/);
  assert.match(search,/shoppingSearchDestination\(resolvedHref/);
});

test('multi-ZIP city leads lower-page research with sourced within-city comparisons',()=>{
  const code=src('components/research/CityResearchSections.jsx');
  assert.ok(code.indexOf('count > 1 && <CityZipNetworkComparison') > 0);
  assert.ok(code.indexOf('count > 1 && <CityZipNetworkComparison') < code.indexOf('id="city-research"'));
  assert.match(code,/city-comparison-source-links/);
});

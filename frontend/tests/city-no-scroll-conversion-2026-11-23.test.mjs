import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {cityOfferCategory, availableCityOfferFilters, filterCityOffers} from '../src/content/cityOfferTechnology.mjs';
import {shopEvent} from '../src/analytics/shopEvents.mjs';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const source=p=>readFileSync(join(root,'src',p),'utf8');
const programs=[
 {id:'t-mobile-fiber',rank:1},{id:'frontier',rank:2},{id:'att-fiber',rank:4},
 {id:'spectrum',rank:7},{id:'xfinity',rank:8},
 {id:'t-mobile-home-internet',rank:10},{id:'att-internet-air',rank:11},
 {id:'starlink',rank:12},
];
test('city shopping filters separate wired, cable, 5G home and satellite without re-ranking',()=>{
 assert.deepEqual(programs.map(cityOfferCategory),['wired','wired','wired','cable','cable','wireless','wireless','satellite']);
 assert.deepEqual(availableCityOfferFilters(programs).map(x=>x.label),['All','Fiber & wired','Cable','5G home','Satellite']);
 assert.deepEqual(filterCityOffers(programs,'wired').map(p=>p.id),['t-mobile-fiber','frontier','att-fiber']);
 assert.deepEqual(filterCityOffers(programs,'wireless').map(p=>p.id),['t-mobile-home-internet','att-internet-air']);
 assert.deepEqual(filterCityOffers(programs,'all'),programs);
});
test('one provider still has one shopping card and no redundant technology filter',()=>{
 for(const p of [programs[0],programs[5],programs[7]]) {
  assert.deepEqual(availableCityOfferFilters([p]),[]);
  assert.deepEqual(filterCityOffers([p],'all'),[p]);
 }
});
test('city hero has offers left of map and unobtrusive floating search; ZIP hero uses the same search and desktop geometry',()=>{
 const area=source('pages/Area/AreaPages.jsx');
 const cityOffers=source('components/providers/CityPartnerOffers.jsx');
 const css=source('styles/provider-showcase.css');
 const zipHero=source('pages/Zip/ZipHero.jsx');
 const start=area.indexOf('<section className={`fin-area-hero');
 const offer=area.indexOf('<CityPartnerOffers compact',start);
 const map=area.indexOf('className="fin-area-map',start);
 assert.ok(start>=0&&offer>start&&map>start&&offer<map);
 assert.ok(area.indexOf('<MapHeroLocationSearch',start)>start && area.indexOf('<MapHeroLocationSearch',start)<map);
 const shared=source('components/search/MapHeroLocationSearch.jsx');
 assert.match(shared,/fin-city-change-location/);
 assert.match(shared,/fin-city-location-popover/);
 assert.match(area,/selectedZip=\{selectedZip\} onClearZip/);
 assert.match(cityOffers,/className="fin-city-hero-offer-list"/);
 assert.match(cityOffers,/>Start Order <ArrowRight/);assert.match(cityOffers,/aria-label=\{`Start order — \$\{program.name\}`\}/);
 assert.match(cityOffers,/onChoose\(selected, display\.planId/);
 assert.match(cityOffers,/program\.checkoutHref/);
 assert.match(css,/\.fin-city-location-popover\s*\{position:absolute/);
 assert.match(css,/\.fin-area-hero\.fin-city-shopping-hero\s*\{height:clamp/);
 assert.match(css,/\.fin-city-shopping-hero \.fin-city-hero-offer-list\s*\{max-height:clamp/);
 assert.match(css,/\.fin-city-offer-filter:focus-visible/);
 assert.match(zipHero,/data-testid="zip-hero"/);
 assert.match(zipHero,/fin-results-shopping/);
 assert.match(zipHero,/fin-results-map-column/);
});
test('no new customer-facing map legends or city-map captions are introduced',()=>{
 const area=source('pages/Area/AreaPages.jsx');
 const css=source('styles/provider-showcase.css');
 const out=source('components/providers/CityPartnerOffers.jsx');
 for(const token of ['ZIP-area outline','Local area boundary','Nearby ZIP-area outlines']){
  assert.ok(!area.includes(token)&&!out.includes(token)&&!css.includes(token));
 }
});

test('city hero conversion events capture safe category and order source',()=>{
 const event=shopEvent('city_offer_filter',{category:'wireless',page:'city-hero'});
 assert.equal(event.step,'city_offer_filter');
 assert.equal(event.category,'wireless');
 const order=shopEvent('request_opened',{page:'city-hero',programId:'t-mobile-home-internet',providerId:'tmobile'});
 assert.equal(order.programId,'t-mobile-home-internet');
 assert.equal(order.page,'city-hero');
 assert.equal(Object.hasOwn(order,'address'),false);
});

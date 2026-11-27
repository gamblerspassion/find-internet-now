import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const pages=['Area/AreaPages','Area/NamedLocalAreaPage','Zip/ZipHero','ProviderCity/ProviderCityPage','ProviderState/ProviderStatePage'];
for(const page of pages)test(`${page}: shared heading, actual map, shopping and expandable search`,()=>{
 const s=read(`src/pages/${page}.jsx`);
 assert.match(s,/fin-map-hero-header/);assert.match(s,/fin-map-hero-map/);assert.match(s,/fin-map-hero-shopping/);
 assert.match(s,/<MapHeroLocationSearch/);assert.match(s,/<LocationSearch variant="compact"/);assert.match(s,/<StaticShoppingMap/);
 assert.ok(s.indexOf('fin-map-hero-header')<s.indexOf('fin-map-hero-shopping')&&s.indexOf('fin-map-hero-shopping')<s.indexOf('fin-map-hero-map'));
});
test('neighborhood retains original map identity, scope, cards, checkout, research and anchor',()=>{
 const s=read('src/pages/Area/NamedLocalAreaPage.jsx');
 for(const token of ['areaSlug={area}','citySlug={city}','zip={scopedZip || null}','focusZip','<CityPartnerOffers','<OnlineRequestDialog','<NeighborhoodDecisionResearch','<NeighborhoodGeographicContext','id="named-area-address-check"','id="named-area-plans"'])assert.ok(s.includes(token),token);
 assert.doesNotMatch(s,/fin-community-intro|LocationSearch variant="hero"|onPinClick=|onZipClick=/);
});
test('one desktop map geometry and one mobile source order; search is not hidden at desktop',()=>{
 const s=read('src/styles/provider-showcase.css');
 assert.match(s,/\.fin-map-hero[^\n]*\{grid-template-columns:minmax\(0,51%\) minmax\(0,49%\)/);
 assert.match(s,/\.fin-map-hero \.fin-map-hero-map \{grid-column:2;grid-row:1\/span 2/);
 const x=read('src/pages/Zip/ZipHero.jsx');assert.doesNotMatch(x,/className="fin-results-location-change"/);
});
test('home keeps static hero, explorer keeps real full-screen map with compact search',()=>{
 const home=read('src/pages/Home/HomeHero.jsx');assert.doesNotMatch(home,/<MapCanvas|<RegionalMap|<MapHeroLocationSearch/);
 const explore=read('src/pages/Explore/ExplorePage.jsx');assert.match(explore,/<MapCanvas/);assert.match(explore,/<MapHeroLocationSearch/);assert.match(explore,/onSelect=\{onSelect\}/);
});

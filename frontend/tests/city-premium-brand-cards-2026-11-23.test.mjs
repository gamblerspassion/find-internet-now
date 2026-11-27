import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {cityProgramLogo,cityPriceParts,LOCAL_CITY_PROGRAM_LOGOS} from '../src/content/cityOfferBranding.mjs';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(join(root,p),'utf8');
test('city uses real local official-brand artwork whenever known',()=>{
 for(const id of ['t-mobile-fiber','t-mobile-home-internet','att-fiber','att-internet-air','starlink','spectrum','xfinity']){
  const path=cityProgramLogo({id});
  assert.ok(path.startsWith('/provider-logos/'));
  assert.ok(existsSync(join(root,'public',path)));
 }
 assert.equal(cityProgramLogo({id:'unknown-provider'}),'');
 assert.ok(Object.keys(LOCAL_CITY_PROGRAM_LOGOS).length>=10);
});
test('large prices format precisely, only for present positive prices',()=>{
 assert.deepEqual(cityPriceParts(50),{whole:'50',cents:''});
 assert.deepEqual(cityPriceParts(44.99),{whole:'44',cents:'.99'});
 assert.equal(cityPriceParts(undefined),null);
 assert.equal(cityPriceParts(''),null);
});
test('featured city offer presents real brands and hero pricing, preserves map layout and order flow',()=>{
 const card=read('src/components/providers/CityPartnerOffers.jsx');
 const styles=read('src/styles/provider-showcase.css');
 const area=read('src/pages/Area/AreaPages.jsx');
 assert.match(card,/size="hero"/);
 assert.match(card,/cityProgramLogo\(program\)/);
 assert.match(card,/cityPriceParts\(display\.price\?\.amount\)/);
 assert.match(card,/fin-city-hero-featured-badge/);
 assert.match(card,/FEATURED/);
 assert.match(card,/fin-city-price-value/);
 assert.match(card,/onChoose\(selected, display\.planId/);
 assert.match(card,/program\.checkoutHref/);
 assert.match(styles,/\.fin-premium-card \.fin-city-price-value strong/);
 assert.match(styles,/\.fin-city-shopping-hero \.fin-city-hero-offer\.is-featured/);
 assert.match(styles,/\.fin-city-hero-offer-logo img/);
 assert.ok(area.indexOf('<CityPartnerOffers compact')<area.indexOf('className="fin-area-map'));
});

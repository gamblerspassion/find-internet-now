import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {offerRailState,nextOfferRailScroll,cityCheckoutZip} from '../src/content/localShoppingPresentation.mjs';
import {filterCityOffers} from '../src/content/cityOfferTechnology.mjs';
import {customerPlanPrice,customerPlanTerms} from '../src/content/customerPlanPresentation.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('offer rail exposes additional cards and reaches the final card without reordering',()=>{
 for (const height of [160,220,320,590]) {
  for(const count of [1,2,3,6,12]) {
   const scrollHeight=Math.max(height,count*112);
   let scrollTop=0,steps=0;
   while(offerRailState({scrollTop,clientHeight:height,scrollHeight}).more){
    const next=nextOfferRailScroll({scrollTop,clientHeight:height,scrollHeight});assert.ok(next>scrollTop);scrollTop=next;assert.ok(++steps<30);
   }
   assert.ok(scrollTop+height>=scrollHeight-2);assert.equal(nextOfferRailScroll({scrollTop,clientHeight:height,scrollHeight}),0);
  }
 }
 const programs=[{id:'frontier'},{id:'spectrum'},{id:'starlink'}];assert.deepEqual(filterCityOffers(programs,'all'),programs);
 const jsx=read('src/components/providers/CityPartnerOffers.jsx');assert.match(jsx,/visiblePrograms.map\(program/);assert.match(jsx,/aria-controls="city-offer-rail"/);assert.match(jsx,/list.scrollTop = nextOfferRailScroll\(list\)/);assert.match(jsx,/onChoose\(selected, display\.planId\)/);
});
test('city checkout preserves only validated ZIP context, not arbitrary URL inputs or state-level ZIPs',()=>{
 const zips=[{zip:'45240'},{zip:'45208'},{zip:'01234'}];
 for(const z of zips)assert.equal(cityCheckoutZip('city',z.zip,zips),z.zip);
 for(const z of ['99999','45240x','',null,45240])assert.equal(cityCheckoutZip('city',z,zips),'');
 assert.equal(cityCheckoutZip('state','45240',zips),'');
 const jsx=read('src/pages/Area/AreaPages.jsx');assert.match(jsx,/zip=\{cityCheckoutZip\(kind, selectedZip, overview.zips\)\}/);assert.match(jsx,/city-research-address-check/);assert.match(jsx,/activeCityPrograms = kind === 'city' && selectedZip\s*\? selectCityPartnerPrograms\(partnerCityEvidence, \[selectedZip\], overview.state,\s*localNetworkRows\)\s*:\s*cityPrograms/);assert.match(jsx,/const selectedZip = kind === "city" && overview.zips.some\(z => z.zip === chosenZip\) \? chosenZip : null/);assert.match(jsx,/const cityPrograms = kind === 'city' \? selectCityPartnerPrograms\(partnerCityEvidence, overview.zips, overview.state,\s*localNetworkRows\) : \[\]/);
});
test('named-area research has stable shopping jump targets and a clear selected ZIP control',()=>{
 const jsx=read('src/pages/Area/NamedLocalAreaPage.jsx');assert.match(jsx,/selectedZip=\{scopedZip\} onClearZip=\{\(\)=>focusZip\(''\)\}/);assert.match(jsx,/href="#named-area-plans"/);assert.match(jsx,/href="#named-area-address-check"/);assert.match(jsx,/id="named-area-plans"/);assert.match(jsx,/id="named-area-address-check"/);assert.ok(jsx.indexOf('named-area-shopping-nav')<jsx.indexOf('<NeighborhoodDecisionResearch'));
 const css=read('src/index.css');assert.match(css,/\.fin-local-shopping-nav \{position:sticky/);assert.match(css,/\.fin-local-shopping-link,\.fin-local-shopping-primary \{[^}]*min-height:44px/);
});
test('existing plan price and terms remain visible in order review and local cards',()=>{
 assert.equal(customerPlanPrice(44.99),'$44.99/mo');assert.equal(customerPlanPrice(null),'');assert.equal(customerPlanTerms('Archived October retail plan listing; check current address-specific terms. AutoPay required.'),'AutoPay required.');
 const form=read('src/components/checkout/OnlineRequestDialog.jsx');assert.match(form,/customerPlanPrice\(selected.priceMonthly\)/);assert.match(form,/customerPlanTerms\(selected.terms\)/);assert.match(form,/canSubmitRequest\(\{step,busy,completeContact,consent:form.consent\}\)/);
 const cards=read('src/components/providers/LocalOfferCards.jsx');assert.match(cards,/customerPlanTerms\(plan.terms\)/);assert.doesNotMatch(cards,/line-clamp-2/);
});

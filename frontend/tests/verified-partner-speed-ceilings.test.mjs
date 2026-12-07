import test from 'node:test';
import assert from 'node:assert/strict';
import {getPartnerPublishedSpeedMbps, getPartnerStartingPrice, VERIFIED_PROVIDER_MAX_DOWNLOAD_MBPS} from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import {featuredSpeedOverride} from '../src/content/featuredSpeedLabel.mjs';
import {wirelessPartnerMerchandising} from '../src/data/commercial/wirelessPartnerMerchandising.mjs';
import {readFileSync} from 'node:fs';

test('verified provider-wide residential speed labels, without any new priced plans',()=>{
 const expected={
  't-mobile-fiber':5000,frontier:7000,kinetic:2000,'att-fiber':5000,
  brightspeed:8000,'verizon-fios':5000,spectrum:2000,optimum:8000,xfinity:2000,
  't-mobile-home-internet':498,starlink:400,'verizon-5g-home':1000
 };
 assert.deepEqual(VERIFIED_PROVIDER_MAX_DOWNLOAD_MBPS,expected);
 for(const [id,maximum] of Object.entries(expected)){
  assert.equal(getPartnerPublishedSpeedMbps(id,'OH'),maximum,id);
 }
 assert.equal(getPartnerPublishedSpeedMbps('kinetic','OH','dsl'),null,
   'Never promote fiber tiers on copper cards');
 assert.equal(getPartnerPublishedSpeedMbps('frontier','OH','dsl'),null);
 assert.equal(getPartnerPublishedSpeedMbps('att-internet-air','OH'),null,
   'Internet Air typical 90-300 Mbps is not a fixed plan max');
 assert.equal(featuredSpeedOverride('spectrum','CA'),null,
   'Spectrum uses the same 2-Gig verified published maximum in all card paths');
 assert.deepEqual(featuredSpeedOverride('t-mobile-home-internet'),{label:'Up to 498 Mbps'});
 assert.equal(wirelessPartnerMerchandising('starlink').benefit,'Up to 400+ Mbps');
});
test('all three existing card paths consume shared published speed source',()=>{
 const read=f=>readFileSync(f,'utf8');
 for(const file of [
  'src/components/providers/ProviderCard.jsx',
  'src/components/providers/CityPartnerOffers.jsx',
  'src/components/providers/CommercialCandidatesPanel.jsx',
 ]){
  const s=read(file);
  if(file.includes('CityPartnerOffers'))assert.match(s,/featuredOfferPresentation/);
  else assert.match(s,/getPartnerPublishedSpeedMbps/);
 }
 const presentation=read('src/content/featuredOfferPresentation.mjs');
 assert.match(presentation,/getPartnerPublishedSpeedMbps/);
 // The price function stays independent; updating provider maxima never
 // manufactures prices or checkout plans.
 assert.equal(getPartnerStartingPrice('t-mobile-fiber','OH').amount,35);
 assert.equal(getPartnerStartingPrice('xfinity','OH').amount,45);
});

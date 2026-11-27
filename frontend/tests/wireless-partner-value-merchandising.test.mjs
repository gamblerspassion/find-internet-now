import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wirelessPartnerMerchandising } from '../src/data/commercial/wirelessPartnerMerchandising.mjs';
import { getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';
import { getProgramById } from '../src/data/commercial/partnerCatalog.mjs';
const source = file => readFileSync(new URL('../src/'+file, import.meta.url), 'utf8');

test('AT&T Internet Air and Starlink lead with benefits instead of technical peak speeds', () => {
 for(const id of ['att-internet-air','starlink']) {
  const v=wirelessPartnerMerchandising(id);
  assert.ok(v?.benefit, id);
  assert.ok(v.detail.length > 8, id);
  assert.doesNotMatch(v.benefit, /\d+\s*(?:Mbps|Gbps)/i, id);
 }
 assert.match(wirelessPartnerMerchandising('att-internet-air').detail, /self-setup/i);
 assert.equal(wirelessPartnerMerchandising('t-mobile-home-internet'), null);
 assert.match(wirelessPartnerMerchandising('starlink').detail, /SpaceX/i);
 assert.equal(wirelessPartnerMerchandising('att-fiber'), null);
});
test('T-Mobile Home Internet and AT&T Internet Air precede Starlink',()=>{
 assert.ok(getProgramById('att-internet-air').rank < getProgramById('starlink').rank);
 assert.ok(getProgramById('t-mobile-home-internet').rank < getProgramById('att-internet-air').rank);
 assert.equal(getProgramById('t-mobile-home-internet').featuredInSearch, true);
 assert.equal(getProgramById('starlink').checkout.type, 'tracked_provider_handoff');
});
test('starting prices reflect public main pages, without requiring a CT-only Air offer',()=>{
 assert.equal(getPartnerStartingPrice('att-internet-air','CA').amount,55);
 assert.equal(getPartnerStartingPrice('att-internet-air','OH').amount,55);
 // The saved T-Mobile Home Internet price catalog remains intact.
 assert.equal(getPartnerStartingPrice('t-mobile-home-internet','OH').amount,50);
 assert.equal(getPartnerStartingPrice('starlink','CA').amount,55);
 assert.match(getPartnerStartingPrice('t-mobile-home-internet','OH').terms, /AutoPay/i);
});
test('both main and extra partner card systems use value-first merch, price, and Order CTA',()=>{
 const card=source('components/providers/ProviderCard.jsx');
 const other=source('components/providers/CommercialCandidatesPanel.jsx');
 for(const s of [card,other]) {
  assert.match(s,/wirelessPartnerMerchandising/);
  assert.match(s,/is-value-led/);
  assert.match(s,/Starting at/);
 }
 assert.match(source('components/providers/ProviderAction.jsx'), /Order \${name}/);
 assert.match(other,/Order \{name}/);
 assert.match(card,/Advertised plans up to/);
 assert.match(card,/Reported speeds up to/);
 assert.match(other,/Speeds up to/);
});

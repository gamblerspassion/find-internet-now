import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleCommercialCandidates } from '../src/content/zipShoppingChoices.mjs';
import { getProgramById, PARTNER_PROGRAMS } from '../src/data/commercial/partnerCatalog.mjs';
import { wirelessPartnerMerchandising } from '../src/data/commercial/wirelessPartnerMerchandising.mjs';
import { getPartnerStartingPrice } from '../src/data/commercial/currentPartnerPriceGuide.mjs';

const list = [
 { provider:'Starlink', provider_id:'starlink' },
 { provider:'T-Mobile Home Internet', provider_id:'tmobile_home' },
 { provider:'AT&T Internet Air', provider_id:'att_air' },
];
test('Active T-Mobile Home Internet, AT&T Internet Air and Starlink retain their approved order', () => {
 const sorted = visibleCommercialCandidates({candidates:list});
 assert.deepEqual(sorted.map(c=>c.provider), ['T-Mobile Home Internet','AT&T Internet Air','Starlink']);
 assert.equal(getProgramById('t-mobile-home-internet').featuredInSearch, true);
 assert.equal(getProgramById('t-mobile-fiber').featuredInSearch, true);
 assert.ok(PARTNER_PROGRAMS.some(p => p.id === 't-mobile-home-internet'));
});
test('AT&T Internet Air and Starlink have distinct, positive consumer propositions', () => {
 const air = wirelessPartnerMerchandising('att-internet-air');
 const starlink = wirelessPartnerMerchandising('starlink');
 assert.match(air.benefit, /Unlimited data/i);
 assert.match(air.detail, /setup/i);
 assert.match(starlink.eyebrow, /Next-generation/i);
 assert.equal(starlink.benefit, 'Up to 400+ Mbps');
 assert.match(starlink.detail, /SpaceX/i);
 assert.doesNotMatch(starlink.benefit + starlink.detail, /rural|outside traditional|remote area/i);
 assert.equal(wirelessPartnerMerchandising('t-mobile-home-internet'), null);
 assert.equal(getPartnerStartingPrice('att-internet-air','OH').amount,55);
 assert.equal(getPartnerStartingPrice('starlink','OH').amount,55);
});
test('unrelated partner data remains in candidate list and duplicate matches stay filtered',()=>{
 const data={candidates:[{provider:'Frontier'},{provider:'Starlink'},{provider:'AT&T Internet Air'}]};
 assert.deepEqual(visibleCommercialCandidates(data,['Frontier']).map(c=>c.provider),['AT&T Internet Air','Starlink']);
});

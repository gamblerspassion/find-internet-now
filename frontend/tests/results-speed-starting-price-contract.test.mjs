import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PARTNER_PROGRAMS } from '../src/data/commercial/partnerCatalog.mjs';
import { getPartnerStartingPrice, getPartnerPublishedSpeedMbps } from '../src/data/commercial/currentPartnerPriceGuide.mjs';

const source = name => readFileSync(new URL(`../src/components/providers/${name}`, import.meta.url), 'utf8');

test('results cards distinguish advertised plan speeds from network reports and label starting prices', () => {
 const card = source('ProviderCard.jsx');
 const candidates = source('CommercialCandidatesPanel.jsx');
 for (const s of [card, candidates]) {
  assert.match(s, /(?:Speeds up to|Advertised plans up to)/);
  assert.match(s, /Starting at/);
  assert.doesNotMatch(s, /metric-eyebrow">From/);
 }
 assert.match(card, /Reported speeds up to/);
 assert.match(card, /published!=null \? fmtMbps\(published\)/);
 assert.match(card, /getPartnerPublishedSpeedMbps/);
 assert.match(card, /down === "—" \? "See available speeds" : down/);
 assert.match(candidates, /getPartnerPublishedSpeedMbps/);
});

test('all partner programs have a published starting-price reference and speed is never invented', () => {
 for (const program of PARTNER_PROGRAMS) {
  const state = program.id === 'att-internet-air' ? 'CT' : program.id === 'kinetic' ? 'OH' : 'NY';
  assert.ok(getPartnerStartingPrice(program.id, state)?.amount > 0, program.id);
  const speed = getPartnerPublishedSpeedMbps(program.id, state);
  assert.ok(speed === null || (Number.isFinite(speed) && speed > 0), program.id);
 }
 assert.equal(getPartnerPublishedSpeedMbps('att-internet-air','CA'), null);
 assert.equal(getPartnerStartingPrice('att-internet-air','CA').amount,55);
 assert.equal(getPartnerPublishedSpeedMbps('verizon-fios','NY'),5000);
 assert.equal(getPartnerPublishedSpeedMbps('t-mobile-fiber','NY'),5000);
});

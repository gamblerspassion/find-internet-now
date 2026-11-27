import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logoDevImage, providerLogoSources } from '../src/data/providers/logoDev.mjs';
import { PROVIDER_LOGO_DOMAINS, PROVIDER_LOGO_BLOCKED_IDS } from '../src/data/providers/logoBrandCorrections.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const reg = JSON.parse(fs.readFileSync(path.join(root,'public/data/providers/registry.json'),'utf8')).providers;
const token = 'pk_testPublicToken123456789';
function url(id) { return logoDevImage({ id, name: reg[id].name, token }); }

test('four previously failed top providers are resolved to their own official/company domains', () => {
  assert.match(url('0014817357'), /img\.logo\.dev\/segra\.com\?/);
  assert.match(url('0003645843'), /img\.logo\.dev\/vtelwireless\.com\?/);
  assert.match(url('0003765617'), /img\.logo\.dev\/armstrongonewire\.com\?/);
  assert.match(url('0015573256'), /img\.logo\.dev\/gobertram\.com\?/);
});
test('CenturyLink does not load empty Lumen logo or use Lumen domain', () => {
  const p = reg['0018626853'];
  const sources=providerLogoSources({id:'0018626853',name:p.name,logoUrl:p.logo_url},'',token);
  assert.ok(!sources.includes('/provider-logos/lumen-logo.webp'));
  assert.match(sources[0], /centurylink\.com/);
  // Lumen's own branded asset may remain; it must never be substituted for CenturyLink.
});
test('Metronet/T-Mobile Fiber uses the current consumer-facing local logo before CDN', () => {
  const p=reg.metronet;
  const sources=providerLogoSources({id:'metronet',name:'Metronet / T-Mobile Fiber',logoUrl:p.logo_url},'',token);
  assert.equal(sources[0],'/provider-logos/tmobile-fiber-logo.webp');
  assert.ok(!sources.includes('/provider-logos/metronet-logo.webp'));
  assert.match(sources[1],/t-mobile\.com/);
});
test('merged firms retain the matching brand identity, not a different customer logo', () => {
  assert.match(url('0028957306'),/point-broadband\.com/);
  assert.match(url('0004381380'),/gpcom\.com/);
  assert.match(url('0018092593'),/vcn\.com/);
  assert.match(url('0007690258'),/clearwavefiber\.com/);
  assert.match(url('0002930980'),/watchcomm\.net/);
});
test('ambiguous holding entities fail closed to initials instead of unrelated logos', () => {
  for(const id of Object.keys(PROVIDER_LOGO_BLOCKED_IDS)){
    assert.equal(url(id),'');
    assert.deepEqual(providerLogoSources({id,name:reg[id].name,logoUrl:reg[id].logo_url},'',token),[]);
  }
});
test('curated logo mappings do not alter national data or sales routes', () => {
  assert.equal(Object.keys(reg).length,2773);
  assert.ok(Object.keys(PROVIDER_LOGO_DOMAINS).length>=65);
  const code=fs.readFileSync(path.join(root,'src/data/providers/logoBrandCorrections.mjs'),'utf8');
  assert.ok(!code.includes('commission')); // only a comment mentions sales, no source data tables
  assert.equal(/sk_[A-Za-z0-9_-]{12,}/.test(code),false);
});

import test from 'node:test';import assert from 'node:assert/strict';
import {providerCheckoutPresentation,checkoutContrast,checkoutThemeIds} from '../src/content/providerCheckoutTheme.mjs';
import {PARTNER_PROGRAMS} from '../src/data/commercial/partnerCatalog.mjs';
import {providerProfilePresentation} from '../src/content/providerVisualTheme.mjs';
test('every active checkout provider and secondary theme has readable text and meaningful control contrast',()=>{
 const ids=[...new Set([...checkoutThemeIds,...PARTNER_PROGRAMS.map(p=>p.brandId),''])];
 for(const id of ids){const t=providerCheckoutPresentation(id);
  for(const bg of [t.surface,t.field,t.panel])for(const fg of [t.ink,t.muted])assert.ok(checkoutContrast(bg,fg)>=4.5,id+' text '+bg+' '+fg);
  for(const bg of [t.field,t.surface])assert.ok(checkoutContrast(bg,t.border)>=3,id+' field border');
  assert.ok(checkoutContrast(t.field,t.focus)>=3,id+' focus');
  assert.ok(checkoutContrast(t.accent,t.style['--request-action-ink'])>=4.5,id+' accent text');
  assert.ok(checkoutContrast(t.identityAccent,t.identityStyle['--fin-identity-ink'])>=4.5,id+' identity action');
  assert.ok(checkoutContrast(t.ready,'#ffffff')>=4.5,id+' ready action');
  assert.ok(checkoutContrast(t.readyHover,'#ffffff')>=4.5,id+' ready hover');
  assert.ok(checkoutContrast(t.identitySurface,'#ffffff')>=4.5,id+' identity heading');
 }
});
test('all thirteen programs have a named checkout theme, aliases use their parent brand',()=>{
 for(const p of PARTNER_PROGRAMS)assert.ok(checkoutThemeIds.includes(p.brandId),p.id);
 assert.equal(providerCheckoutPresentation('verizon').surface,'#141414');
 assert.equal(providerCheckoutPresentation('verizon-fios').accent,providerCheckoutPresentation('verizon').accent);
 assert.equal(providerCheckoutPresentation('t-mobile-fiber').accent,providerCheckoutPresentation('tmobile').accent);
 assert.equal(providerCheckoutPresentation('att-internet-air').accent,providerCheckoutPresentation('att').accent);
 assert.equal(providerCheckoutPresentation('verizon').identitySurface,providerProfilePresentation('verizon').style['--fin-profile-surface']);
});

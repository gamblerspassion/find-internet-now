
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('checkout location fields present City and State before ZIP and final valid submit turns green',()=>{
 const form=src('components/checkout/OnlineRequestDialog.jsx');
 const ci=form.indexOf('>City<input value={form.city}'),st=form.indexOf('>State<input value={form.state}'),zip=form.indexOf('>ZIP<input value={form.zip}');
 assert.ok(ci>=0&&ci<st&&st<zip);
 assert.ok(form.includes('fin-request-submit-ready'));assert.ok(form.includes('!busy&&form.consent&&completeContact'));
 const css=src('components/checkout/OnlineRequestDialog.css');assert.ok(css.includes('fin-request-submit-ready:not(:disabled)'));assert.ok(css.includes('#0a965c'));
});
test('identity trigger and popup inherit selected provider colors',()=>{
 const form=src('components/checkout/OnlineRequestDialog.jsx'),modal=src('components/checkout/IdentityEntryPreview.jsx'),css=src('components/checkout/OnlineRequestDialog.css');
 assert.ok(form.includes('identityStyle={identityStyle}'));assert.ok(modal.includes('className="fin-identity-modal" style={identityStyle}'));
 assert.ok(modal.includes('fin-identity-trigger-copy'));assert.ok(css.includes('--fin-identity-accent'));
 assert.ok(modal.includes('Identity Verification'));
});
test('email source summary is readable and does not list tracking diagnostics',()=>{
 const f=readFileSync(new URL('../../netlify/functions/internet4all-sheet.mjs',import.meta.url),'utf8');
 assert.ok(f.includes('Find Internet Now service request. '));assert.ok(f.includes('Additional opt-in services:'));
 assert.ok(f.includes('Internet service only.'));assert.ok(!f.includes('message:`Submission source:'));assert.ok(f.includes('Submission source: FindInternetNow'));
});

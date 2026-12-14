
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const src=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('checkout location fields present City and State before ZIP and final valid submit turns green',()=>{
 const form=src('components/checkout/OnlineRequestDialog.jsx');
 const ci=form.indexOf('>City<input value={form.city}'),st=form.indexOf('>State<select value={form.state}'),zip=form.indexOf('>ZIP<input value={form.zip}');
 assert.ok(ci>=0&&ci<st&&st<zip);
 assert.ok(form.includes('fin-request-submit-ready'));assert.ok(form.includes('!busy&&form.consent&&completeContact'));
 const css=src('components/checkout/OnlineRequestDialog.css');assert.ok(css.includes('fin-request-submit-ready:not(:disabled)'));assert.ok(css.includes('#0a965c'));
});
test('identity trigger and popup inherit selected provider colors',()=>{
 const form=src('components/checkout/OnlineRequestDialog.jsx'),modal=src('components/checkout/IdentityEntryPreview.jsx'),css=src('components/checkout/OnlineRequestDialog.css');
 assert.ok(form.includes('identityStyle={identityStyle}'));assert.ok(modal.includes('className="fin-identity-modal fin-identity-viewport"'));assert.ok(modal.includes("...identityStyle,...viewport"));
 assert.ok(modal.includes('fin-identity-bar'));assert.ok(css.includes('--fin-identity-accent'));
 assert.ok(modal.includes('Identity Verification'));
});
test('email source summary is readable and does not list tracking diagnostics',()=>{
 const f=readFileSync(new URL('../../netlify/functions/internet4all-sheet.mjs',import.meta.url),'utf8');
 assert.ok(f.includes('Find Internet Now service request. '));assert.ok(f.includes('Additional opt-in services:'));
 assert.ok(f.includes('Internet service only.'));assert.ok(!f.includes('message:`Submission source:'));assert.ok(f.includes('Submission source: FindInternetNow'));
});

test('approved v4 form layout, native state select and floating date picker',()=>{
 const form=src('components/checkout/OnlineRequestDialog.jsx'),date=src('components/checkout/PreferredInstallDate.jsx'),modal=src('components/checkout/IdentityEntryPreview.jsx'),css=src('components/checkout/OnlineRequestDialog.css');
 for(const name of ['fin-request-address-grid','fin-request-contact-grid','fin-request-location-grid','fin-request-date-grid'])assert.ok(form.includes(name));
 assert.ok(form.includes('placeholder="(___) ___-____"'));assert.ok(!form.includes('placeholder="(513) 555-0123"'));
 assert.ok(form.includes('US_STATES.map'));assert.ok(form.includes('data-testid="request-state"'));
 assert.ok(date.includes('<Popover.Portal>'));assert.ok(date.includes('side="top"'));assert.ok(date.includes('avoidCollisions={true}'));
 assert.ok(modal.includes('fin-identity-bar'));assert.ok(css.includes('background:#d5b569!important'));assert.ok(css.includes('min-height:32px'));
});

test('mobile refinement prevents keyboard auto-open, keeps valid selected plan, and shows all ready actions green',()=>{
 const f=src('components/checkout/OnlineRequestDialog.jsx'),m=src('components/checkout/IdentityEntryPreview.jsx'),c=src('components/checkout/OnlineRequestDialog.css');
 assert.ok(f.includes('resolveRequestPlan(eligiblePlans,form.planId,planMatchesRequestState(planPreference?.plan,form.state)?planPreference:null,selectedProviderId)'));
 assert.ok(f.includes('step===1&&stepOneReady'));assert.ok(!f.includes('Please recommend a plan'));assert.ok(!f.includes('(masked)'));assert.ok(!f.includes('(opt.)'));
 assert.ok(m.includes('window.visualViewport'));assert.ok(m.includes('onOpenAutoFocus'));assert.ok(c.includes('background:#baf0d1!important'));assert.ok(f.includes('fin-success-done'));assert.ok(f.includes('fin-review-refined'));
});

test('mobile review is compact, apartment field is blank, and raw delivery errors stay internal',()=>{const f=src('components/checkout/OnlineRequestDialog.jsx'),css=src('components/checkout/OnlineRequestDialog.css'),search=src('components/search/LocationSearch.jsx');assert.ok(!f.includes('placeholder="Apt 2"'));assert.ok(f.includes('fin-request-confirming'));assert.ok(css.includes('.fin-request-confirming .fin-request-consent'));assert.ok(!f.includes('err.message||"We could not send'));assert.ok(search.indexOf('{showPanel && (')<search.indexOf('<button type="submit" disabled={resolving}'));});

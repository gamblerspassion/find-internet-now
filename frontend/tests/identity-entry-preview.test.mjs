import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {formatPreviewIdentity,completePreviewIdentity} from '../src/content/identityEntryPreview.mjs';
test('identity entry uses a visible, validated input and never enables test-only messaging',()=>{
 assert.equal(formatPreviewIdentity('000123456'),'000-12-3456');
 assert.equal(completePreviewIdentity('000-12-3456'),true);
 assert.equal(completePreviewIdentity('000-12-345'),false);
 const modal=fs.readFileSync(new URL('../src/components/checkout/IdentityEntryPreview.jsx',import.meta.url),'utf8');
 assert.match(modal,/type="text"/);
 assert.doesNotMatch(modal,/Test mode|dummy digits|type="password"/);
});
test('entry clears the visible control and attaches verified digits only to the service request',()=>{
 const modal=fs.readFileSync(new URL('../src/components/checkout/IdentityEntryPreview.jsx',import.meta.url),'utf8');
 assert.match(modal,/onComplete\(digits\)/);
 assert.doesNotMatch(modal,/fetch\(|localStorage|sessionStorage/);
 assert.match(modal,/onComplete\(digits\)/);
 const form=fs.readFileSync(new URL('../src/components/checkout/OnlineRequestDialog.jsx',import.meta.url),'utf8');
 assert.match(form,/identity_entry_complete:identityRequired\?identityComplete:false/);
 assert.match(form,/ssn:confirmedSsn\.current/);
 assert.match(form,/confirmedSsn\.current=""/);
 assert.match(form,/await fetch\(siteConfig\.orderRequestEndpoint/);
 assert.match(form,/setIdentityComplete\(false\)/);
 assert.doesNotMatch(form,/localIdentityPreview|result\?\.preview|Test only|request-preview-complete/);
});

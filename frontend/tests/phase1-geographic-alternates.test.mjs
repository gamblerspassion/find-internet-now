import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {VERIFIED_GEOGRAPHIC_ALTERNATES,canonicalLaunchPaths} from '../src/seo/verifiedGeographicAlternates.mjs';
test('all seven alternate routes remain in locked source inventory, with an independently qualified preferred destination',()=>{
 const m=JSON.parse(fs.readFileSync(new URL('../public/data/seo/locked-city-first-manifest.json',import.meta.url),'utf8'));
 const all=m.sourceReviewEligiblePaths,after=canonicalLaunchPaths(all);
 assert.equal(all.length-after.length,7);
 for(const [a,b] of Object.entries(VERIFIED_GEOGRAPHIC_ALTERNATES)){assert.ok(all.includes(a));assert.ok(after.includes(b));assert.ok(!after.includes(a));}
 assert.throws(()=>canonicalLaunchPaths(all.filter(p=>p!==Object.values(VERIFIED_GEOGRAPHIC_ALTERNATES)[0])));
});

import {makePublicationPolicy} from '../src/seo/publicationPolicy.mjs';
test('production honors the complete authorized route inventory while retaining historical geographic alternate evidence',()=>{
 const [alternate,preferred]=Object.entries(VERIFIED_GEOGRAPHIC_ALTERNATES)[0];
 const origin='https://findinternetnow.com';
 const approval={schema:'fin.publication-approval.v1',status:'APPROVED',publicPublicationAuthorized:true,renderedQaPassed:true,editorialQaPassed:true,orderQaPassed:true,siteOrigin:origin,sourceShortlistSha256:'a'.repeat(64),approvedPaths:[alternate,preferred]};
 const policy=makePublicationPolicy(approval,origin,'public');
 assert.equal(policy(alternate).noindex,false);assert.equal(policy(preferred).noindex,false);assert.equal(policy(preferred,true).noindex,false);assert.equal(policy('/zip/00000').noindex,true);assert.equal(makePublicationPolicy(approval,origin,'staging')(preferred).noindex,true);
});

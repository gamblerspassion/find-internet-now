import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reportedProviderOrderUrl} from '../src/content/reportedProviderOrderUrl.mjs';
test('outside-provider retail links use exact curated identities and fail safely',()=>{
 assert.equal(reportedProviderOrderUrl({providerId:'hughesnet',name:'HughesNet'}),'https://www.hughesnet.com/home-satellite-internet-plans');
 assert.equal(reportedProviderOrderUrl({name:'Xiber LLC'}),'https://xiber.com/residential/residents');
 assert.equal(reportedProviderOrderUrl({providerId:'0001520980',name:'Hawaiian Telcom'}),'https://hawaiiantel.com/');
 assert.equal(reportedProviderOrderUrl({name:'Unverified provider',website:'https://unverified.example'}),null);
});
test('ZIP and city research cards retain fallback and open external order links separately',()=>{
 for(const path of ['ProviderCard.jsx','AreaReportedProviders.jsx']){const src=readFileSync(new URL('../src/components/providers/'+path,import.meta.url),'utf8');assert.match(src,/href=\{outsideOrderUrl\} target="_blank" rel="noopener noreferrer"/);assert.match(src,/Order Now/);assert.match(src,/View coverage/);}
});

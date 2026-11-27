import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assertRenderedContent,renderedContentInventory} from '../scripts/html-crawl-contract.mjs';
import {evaluateCurrentSourceReview} from '../scripts/current-source-review.mjs';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('expanded content is counted in initial DOM, including real collapsed links and prices',()=>{
 const html='<h1>Internet providers</h1><article data-fin-disclosure-item="" hidden data-testid="provider-a"><strong data-testid="provider-a-price">$39/mo</strong><a href="/zip/45240?provider=a&amp;intent=move">Local plans</a></article>';
 assert.deepEqual(assertRenderedContent(html,{ids:['provider-a','provider-a-price'],links:['/zip/45240?provider=a&intent=move']}),{expectedElements:2,expectedLinks:1});
});
test('preload JSON and scripts cannot substitute for provider results or links',()=>{
 const html='<h1>Internet providers</h1><script>const x=\'<a href="/zip/45240" data-testid="provider-a">\';</script>';
 assert.equal(renderedContentInventory(html).ids.size,0);
 assert.throws(()=>assertRenderedContent(html,{ids:['provider-a'],links:['/zip/45240']}),/Missing initial HTML content/);
});
test('a missing provider price or local link fails the body audit',()=>{
 assert.throws(()=>assertRenderedContent('<article data-testid="provider-a"></article>',{ids:['provider-a','provider-a-price']}),/provider-a-price/);
 assert.throws(()=>assertRenderedContent('<article data-testid="provider-a"></article>',{links:['/internet/oh/cincinnati']}),/cincinnati/);
});
test('bare SPA shell is fail-closed and server output has exactly one robots directive',()=>{
 const template=read('public/index.html');assert.match(template,/<meta name="robots" content="noindex,nofollow"\s*\/?>/);
 const output=renderHtmlDocument(template,{html:'<h1>Internet providers</h1>',head:{title:'Internet providers',description:'Local plans',canonical:'https://example.invalid/',noindex:false},preload:{}});
 assert.equal([...output.matchAll(/<meta name="robots"/g)].length,1);assert.match(output,/name="robots" content="index,follow"/);
});
test('current source reevaluation keeps held candidates in the inventory without publishing them',()=>{
 const p='/internet/oh/test/areas/sample';const m={candidatePaths:[p],familyPaths:{neighborhood:[p]},sourceReviewEligiblePaths:[p],lookupOnlyPaths:[]};
 const r=evaluateCurrentSourceReview(m,k=>k==='seo/release-manifest.json'?{approvedPaths:[p]}:null);
 assert.deepEqual(r.manifest.candidatePaths,[p]);assert.deepEqual(r.manifest.sourceReviewEligiblePaths,[]);assert.deepEqual(r.manifest.lookupOnlyPaths,[p]);assert.deepEqual(r.newlyHeld,[p]);
});
test('all modified disclosure families render the full initial list, with accessible customer disclosure',()=>{
 for(const [p,pattern] of [ ['src/components/providers/ProviderList.jsx',/featured\.map\(/],['src/components/providers/CommercialCandidatesPanel.jsx',/allCandidates\.map\(/],['src/components/providers/ProviderShoppingSections.jsx',/group\.plans\.map\(/],['src/components/research/StateCityDirectory.jsx',/matches\.map\(/],['src/pages/Provider/ProviderPages.jsx',/filtered\.map\(/],['src/pages/ProviderCity/ProviderCityPage.jsx',/zips\.map\(/],['src/pages/ProviderState/ProviderStatePage.jsx',/record\.cities\.map\(/],['src/pages/Area/AreaPages.jsx',/allMajor\.map\(/]])assert.match(read(p),pattern,p);
 assert.match(read('src/components/providers/ProviderCard.jsx'),/hidden=\{collapsed\}/);assert.match(read('src/index.css'),/\[data-fin-disclosure-item\]\[hidden\]/);
});
test('empty, hidden ancestor, inert and inline-hidden results cannot pass actual content audit',()=>{
 for(const body of ['<p data-testid="offer"></p>','<div hidden><p data-testid="offer">Example $39/mo</p></div>','<p inert data-testid="offer">Example $39/mo</p>','<p style="display:none" data-testid="offer">Example $39/mo</p>','<p aria-hidden="true" data-testid="offer">Example $39/mo</p>'])assert.throws(()=>assertRenderedContent(body,{ids:['offer']}),/Missing initial HTML/);
 assert.throws(()=>assertRenderedContent('<p data-testid="offer">Example $139/mo</p>',{textById:{offer:['Example','$39','/mo']}}),/text mismatches/);
 assert.doesNotThrow(()=>assertRenderedContent('<p data-testid="offer">Example $39.00/mo</p>',{textById:{offer:['Example','$39','/mo']}}));
});

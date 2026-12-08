import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {assertCrawlerDocument,assertRenderedContent,renderedContentInventory} from '../scripts/html-crawl-contract.mjs';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
import {releaseCrawlerFiles} from '../scripts/publication-release.mjs';
const template=fs.readFileSync('public/index.html','utf8');
const canonical='https://fin-audit.invalid/zip/45240';
const render=(noindex=false)=>renderHtmlDocument(template,{html:'<main><h1>Internet providers</h1><article data-fin-disclosure-item="" hidden data-testid="provider-a"><strong data-testid="provider-a-price">$39/mo</strong><a href="/providers/a">Provider A</a></article></main>',head:{title:'Local internet providers',description:'Compare plans and prices',canonical,noindex},preload:{privateTest:'<a href="/fake">Fake</a>'}});
test('assembled public and staging documents have exact canonical and robots metadata',()=>{
 assert.deepEqual(assertCrawlerDocument(render(),{canonical,noindex:false}),{h1:1,internalLinks:1});
 assert.deepEqual(assertCrawlerDocument(render(true),{canonical,noindex:true}),{h1:1,internalLinks:1});
 assert.throws(()=>assertCrawlerDocument(render(true),{canonical,noindex:false}),/robots/);
 assert.throws(()=>assertCrawlerDocument(render(),{canonical:canonical+'/wrong',noindex:false}),/canonical/);
});
test('crawler audit rejects duplicate or crawler-specific blocking metadata',()=>{
 for(const extra of ['<meta name="googlebot" content="noindex">','<meta name="bingbot" content="nofollow">','<meta name="OAI-SearchBot" content="nosnippet">'])assert.throws(()=>assertCrawlerDocument(render().replace('</head>',extra+'</head>'),{canonical,noindex:false}),/restriction/);
 assert.throws(()=>assertCrawlerDocument(render().replace('</head>',`<link rel="canonical" href="${canonical}"></head>`),{canonical,noindex:false}),/canonical/);
});
test('comments, inert templates, raw text and data attributes cannot impersonate provider cards or links',()=>{
 const html=`<h1>Plans</h1><!-- <a href="/fake" data-testid="fake">Fake</a> --><template><a href="/fake" data-testid="fake">Fake</a></template><textarea><a href="/fake">Fake</a></textarea><div data-href="/fake" data-foo='data-testid="fake"'></div><a data-href="/fake" href='/real?x=1&amp;y=2' data-testid='real'>Real</a>`;
 const inv=renderedContentInventory(html);assert.deepEqual([...inv.ids],['real']);assert.deepEqual([...inv.links],['/real?x=1&y=2']);
 assert.throws(()=>assertRenderedContent(html,{ids:['fake'],links:['/fake']}),/Missing initial HTML/);
});
test('public robots permits standard and AI crawlers and leaves render resources open, while staging is closed',()=>{
 const publicRules=releaseCrawlerFiles({origin:'https://fin-audit.invalid',paths:['/','/zip/45240']})['robots.txt'];
 assert.deepEqual(publicRules.match(/^User-agent:.*$/gm),['User-agent: *']);
 assert.match(publicRules,/^Allow: \/$/m);
 assert.deepEqual(publicRules.match(/^Sitemap: .*$/gm),[
  'Sitemap: https://fin-audit.invalid/sitemap-1.xml',
  'Sitemap: https://fin-audit.invalid/sitemap-2.xml'
 ]);
 const blocked=publicRules.match(/^Disallow: (.*)$/gm).map(x=>x.slice(10));
 for(const path of ['/','/zip/45240','/internet/oh','/providers/verizon','/static/js/main.js','/static/css/main.css','/data/markets/452.json','/signal/style.json','/api/location-resolve'])assert.ok(!blocked.some(p=>path.startsWith(p)),path);
 for(const path of ['/api/order-request','/api/internet-inquiry','/.netlify/functions/order-request'])assert.ok(blocked.some(p=>path.startsWith(p)),path);
 assert.equal(fs.readFileSync('public/robots.txt','utf8'),releaseCrawlerFiles(null)['robots.txt']);
});
test('both build paths validate complete public inventory before sitemap emission; static prerender also checks rendered cohort',()=>{
 for(const name of ['build-national.mjs','prerender.mjs']){const s=fs.readFileSync('scripts/'+name,'utf8');assert.ok(s.indexOf('assertPublicationBuild()')>=0);assert.ok(s.indexOf('assertPublicationBuild()')<s.lastIndexOf('releaseCrawlerFiles('));}
 const prerender=fs.readFileSync('scripts/prerender.mjs','utf8');assert.ok(prerender.indexOf("'--release'")>=0&&prerender.indexOf("'--release'")<prerender.lastIndexOf('releaseCrawlerFiles('));
 const policy=fs.readFileSync('scripts/check-phase7-publication.mjs','utf8');assert.match(policy,/productionPublicationPlan\(root\)/);assert.match(policy,/release\.approvedTotal!==plan\.candidateTotal/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
import {loadRouteOnce,cacheableRouteResult} from '../src/data/client/resourceRequests.mjs';
const source=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const shell='<!doctype html><html lang="en"><head><title>Shell</title><meta content="old" NAME="DESCRIPTION"><meta name="robots" content="noindex"><link href="https://old.example/" rel="canonical"><meta content="old" property="og:title"><meta name="viewport" content="width=device-width"><script defer src="/app.js"></script></head><body><div id="root"></div></body></html>';
const head={title:'Fiber $& $` $\' <fast> & "clear"',description:'Internet $45 & more',canonical:'https://findinternetnow.com/zip/45240',noindex:false};
test('shared HTML renderer emits one authoritative metadata set, literal pricing text, real content and safe preload',()=>{
 const html='<h1>Internet in Forest Park</h1><p>From $& per month</p><a href="/providers/att">AT&amp;T</a><script type="application/ld+json">{"@type":"WebPage"}</script>';
 const preload={zip:{name:'</script><script>bad()</script>',price:'$&',separator:'\u2028\u2029'}};
 const document=renderHtmlDocument(shell,{html,head,preload});
 assert.equal((document.match(/<title>/g)||[]).length,1);
 assert.equal((document.match(/name="description"/gi)||[]).length,1);
 assert.equal((document.match(/rel="canonical"/gi)||[]).length,1);
 assert.equal((document.match(/property="og:title"/gi)||[]).length,1);
 assert.match(document,/content="index,follow"/);assert.match(document,/\$&amp; \$` \$' &lt;fast&gt;/);
 assert.ok(document.includes(html));assert.ok(document.includes('/app.js'));assert.ok(document.includes('name="viewport"'));
 const script=document.match(/<script id="fin-route-preload" type="application\/json">([\s\S]*?)<\/script>/)[1];
 assert.equal(JSON.stringify(JSON.parse(script)),JSON.stringify(preload));assert.ok(!script.includes('</script>'));
});
test('staging HTML cannot inherit index metadata; missing page data or broken root fails closed',()=>{
 const html=renderHtmlDocument(shell,{html:'<h1>Local internet</h1>',head:{...head,canonical:'',noindex:true},preload:{}});
 assert.match(html,/content="noindex,nofollow"/);assert.doesNotMatch(html,/rel="canonical"|og:url|old\.example/);
 assert.throws(()=>renderHtmlDocument(shell,{html:'',head}));assert.throws(()=>renderHtmlDocument(shell.replace('id="root"','id="broken"'),{html:'<h1>Local</h1>',head}));
});
test('prerender and SSR share the identical HTML function',()=>{
 assert.match(source('scripts/prerender.mjs'),/renderHtmlDocument\(template,result\)/);assert.match(source('scripts/ssr-function-entry.mjs'),/renderHtmlDocument\(TEMPLATE,rendered\)/);
});
test('route loaders coalesce concurrent work and permit retry on failure',async()=>{
 let release, calls=0;
 const loader=()=>{calls++;return new Promise(r=>release=r);};
 const a=loadRouteOnce('same',loader),b=loadRouteOnce('same',loader);assert.equal(a,b);await Promise.resolve();assert.equal(calls,1);release({value:1});assert.deepEqual(await a,{value:1});
 await assert.rejects(loadRouteOnce('retry',()=>{throw new Error('offline');}));assert.equal(await loadRouteOnce('retry',()=>42),42);assert.equal(cacheableRouteResult({market:{status:'error'}}),false);assert.equal(cacheableRouteResult({market:{status:'partial'}}),true);
});
test('closed order forms are not eagerly imported by any page or search component',()=>{
 const files=['pages/Zip/ZipPage.jsx','pages/Area/AreaPages.jsx','pages/Area/NamedLocalAreaPage.jsx','pages/ProviderCity/ProviderCityPage.jsx','pages/ProviderState/ProviderStatePage.jsx','pages/Compare/ComparePage.jsx','pages/Provider/ProviderPages.jsx'];
 for(const file of files){assert.match(source('src/'+file),/checkout\/DeferredRequestDialog/);assert.doesNotMatch(source('src/'+file),/checkout\/OnlineRequestDialog/);}
 const search=source('src/components/search/LocationSearch.jsx');assert.doesNotMatch(search,/checkout\/(?:DeferredRequestDialog|OnlineRequestDialog)/); // Search is suggestions only; ordering remains on provider/results pages.
 const wrapper=source('src/components/checkout/DeferredRequestDialog.jsx');assert.match(wrapper,/import\("\.\/OnlineRequestDialog"\)/);assert.match(wrapper,/if \(!open \|\| Form\) return/);assert.match(wrapper,/<Form \{\.\.\.props\} \/>/);assert.match(wrapper,/Try again/);
});

import {pageGroupForPath} from '../src/pageGroup.mjs';
test('all locked route families resolve to the correct initial browser chunk',()=>{
 const manifest=JSON.parse(source('public/data/seo/locked-city-first-manifest.json'));
 const expected={zip:'zip',city:'area',neighborhood:'neighborhood',provider:'provider',provider_city:'providerCity',provider_state:'providerState',comparison:'compare'};
 for(const [family,group] of Object.entries(expected))for(const route of manifest.familyPaths[family])assert.equal(pageGroupForPath(route),group,route);
 const groups={'/':'home','/find':'explore','/explore':'explore','/moving':'intent','/lower-bill':'intent','/disconnected':'intent','/internet/oh':'area','/providers':'provider','/compare':'compare','/research':'research','/research/example':'research','/technology/fiber':'static','/privacy':'static','/unknown':'static','/internet/NY/New-York/':'area'};
 for(const [route,group] of Object.entries(groups))assert.equal(pageGroupForPath(route),group,route);
 assert.equal(manifest.candidatePaths.length,55781);
});
test('browser only imports page modules on demand; server retains synchronous rendering with the same routes',()=>{
 const app=source('src/App.js'),client=source('src/clientPages.jsx'),server=source('src/ssr/pageComponents.js'),entry=source('src/index.js');
 assert.doesNotMatch(app,/from ["'][^"']*\/pages\//);assert.match(client,/await loadGroup\(group\)/);assert.match(client,/id===group\?first\[name\]:deferredPage/);
 assert.equal((client.match(/import\(\/\* webpackChunkName: 'fin-route-[A-Za-z]+' \*\/ '\.\/pages\//g)||[]).length,14);
 assert.match(client,/toolsStudies:.*ToolsAndStudies/);
 assert.match(server,/import ToolsAndStudies from/);
 assert.match(client,/providerExpansion:.*ProviderExpansionPage/);
 assert.equal((server.match(/from "@\/pages\//g)||[]).length,14);
 assert.match(server,/import ProviderExpansionPage from/);
 assert.ok(entry.indexOf('await prepareClientPages')<entry.indexOf('ReactDOM.hydrateRoot'));
 assert.match(source('src/ssr/entry-server.jsx'),/<App pages=\{serverPages\}/);
});

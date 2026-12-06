import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createVisualResourceCache} from '../src/components/map/static/visualResourceCache.mjs';
import {createVisualRenderer,warmVisualSource,clearVisualResourceCaches} from '../src/components/map/static/visualRenderer.mjs';
import {matchingZipRows,matchingCities,locationSearchIndex} from '../src/data/client/locationSearchIndex.mjs';
import {homeHeroMobile,homeHeroDesktop} from '../src/content/homeHeroImages.mjs';
import {renderHtmlDocument} from '../src/ssr/htmlDocument.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const rows=JSON.parse(read('public/data/lookup/locations.json')).zips.map(z=>({...z,zip:String(z.zip).padStart(5,'0'),state:z.state.toUpperCase()}));
const oldCities=q=>{const cities=new Map();for(const z of rows){const key=`${z.city}|${z.state}`;if(z.city.toLowerCase().includes(q)||`${z.city}, ${z.state}`.toLowerCase().startsWith(q))cities.set(key,[...(cities.get(key)||[]),z]);}return [...cities.entries()].slice(0,5).map(([key,zs])=>({key,count:zs.length,center:zs[0].center??null}));};
test('national search index preserves original ZIP and city results, order, counts and first center',()=>{
 assert.equal(rows.length,41730);for(const prefix of ['0','00','7','701','97208','995','999','00000'])assert.deepEqual(matchingZipRows(rows,prefix),rows.filter(z=>z.zip.startsWith(prefix)).slice(0,6));
 for(const q of ['p','port','portland','portland, m','new','new orleans','new york','boise','miami','a','saint','st.','san','ñ','not-a-real-city','detroit'])assert.deepEqual(matchingCities(rows,q).map(({key,count,center})=>({key,count,center})),oldCities(q),q);
 assert.equal(locationSearchIndex(rows),locationSearchIndex(rows));assert.equal(locationSearchIndex(rows).byZip.size,41730);
});
test('cache coalesces requests, expires, evicts by weight and does not retain failures',async()=>{
 let clock=0,calls=0;const c=createVisualResourceCache({maxEntries:2,maxWeight:10,ttlMs:50,now:()=>clock});
 const load=async()=>({value:++calls,weight:5});const a=c.get('a',load),b=c.get('a',load);assert.equal(a,b);assert.equal(await a,1);assert.equal(await c.get('a',load),1);
 await c.get('b',load);await c.get('c',load);assert.deepEqual(c.stats(),{entries:2,pending:0,weight:10});assert.equal(await c.get('a',load),4);clock=100;assert.equal(await c.get('a',load),5);
 await assert.rejects(c.get('bad',async()=>{throw Error('offline')}));assert.equal(await c.get('bad',load),6);
 await c.get('oversized',async()=>({value:'big',weight:11}));assert.ok(c.stats().weight<=10);let release;const pending=c.get('late',()=>new Promise(r=>release=r));await Promise.resolve();c.clear();release({value:1,weight:1});await pending;assert.deepEqual(c.stats(),{entries:0,pending:0,weight:0});
});
test('real renderer shares style and decoded tile requests across independent render instances',async()=>{
 const original=globalThis.fetch;let requests=[];clearVisualResourceCaches();
 try{globalThis.fetch=async u=>{requests.push(u);return u.endsWith('/styles/liberty')?Response.json({sources:{main:{type:'vector',tiles:['https://example.test/{z}/{x}/{y}.pbf'],maxzoom:14}}}):new Response(new Uint8Array([]));};
 const frame={zoom:10,center:[-90,30]};await warmVisualSource();const a=createVisualRenderer(600,500),b=createVisualRenderer(600,500);const [r1,r2]=await Promise.all([a.vectors(frame),b.vectors(frame)]);assert.ok(r1.complete&&r2.complete&&r1.requested>0);assert.equal(requests.length,1+r1.requested);const n=requests.length;await createVisualRenderer(600,500).vectors(frame);assert.equal(requests.length,n);assert.deepEqual(r1,r2);
 }finally{clearVisualResourceCaches();globalThis.fetch=original;}
});
test('rendered page hints only request relevant resources and preserve HTML and noindex',()=>{
 const shell=read('public/index.html'),head={title:'Internet',description:'Local plans',noindex:true};const render=html=>renderHtmlDocument(shell,{html,head,preload:{}});
 const h=render('<h1>Internet</h1><img data-testid="home-static-map-image" src="/images/national-network-hero.webp">');
 assert.equal((h.match(/rel="preload" as="image"/g)||[]).length,2);assert.ok(h.includes(homeHeroMobile.srcSet));assert.ok(h.includes(homeHeroDesktop.srcSet));assert.doesNotMatch(h,/preconnect[^>]*tiles.openfreemap/);assert.match(h,/noindex,nofollow/);
 for(const marker of ['class="fin-static-shopping-map"','data-testid="find-map"','data-testid="explore-map"']){const s=render(`<div ${marker}></div><h1>Local internet</h1><a href="/providers">Providers</a>`);assert.match(s,/preconnect[^>]*server.arcgisonline/);assert.match(s,/preconnect[^>]*tiles.openfreemap/);assert.doesNotMatch(s,/imagesrcset/);assert.match(s,/<a href="\/providers">Providers<\/a>/);}
 assert.doesNotMatch(render('<h1>Provider profile</h1>'),/imagesrcset|preconnect[^>]*(tiles.openfreemap|server.arcgisonline)/);assert.doesNotMatch(shell,/emergent-main\.js/);assert.match(read('src/index.js'),/process.env.NODE_ENV === "development"/);assert.doesNotMatch(shell,/posthog|ap\.emergent\.sh/i);
});
test('all responsive image candidates exist and are smaller than the original, which remains available',()=>{
 for(const i of [homeHeroMobile,homeHeroDesktop]){const paths=i.srcSet.split(', ').map(x=>x.split(' ')[0]);const bytes=paths.map(p=>fs.statSync(new URL('../public'+p,import.meta.url)).size);assert.ok(bytes.slice(0,-1).every(x=>x<bytes.at(-1)));assert.ok(bytes.at(-1)>200000);}
});

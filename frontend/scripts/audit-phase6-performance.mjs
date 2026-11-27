/** Offline CPU/request-budget audit. Does not claim real page load or Core Web Vitals. */
import fs from 'node:fs';import {performance} from 'node:perf_hooks';import {gzipSync} from 'node:zlib';import {matchingCities,matchingZipRows,locationSearchIndex} from '../src/data/client/locationSearchIndex.mjs';
const rows=JSON.parse(fs.readFileSync(new URL('../public/data/lookup/locations.json',import.meta.url))).zips.map(z=>({...z,zip:String(z.zip).padStart(5,'0'),state:z.state.toUpperCase()}));
const oldCity=q=>{const cities=new Map();for(const z of rows){const key=`${z.city}|${z.state}`;if(z.city.toLowerCase().includes(q)||`${z.city}, ${z.state}`.toLowerCase().startsWith(q))cities.set(key,[...(cities.get(key)||[]),z]);}return [...cities.entries()].slice(0,5);};
const qs=['p','po','por','port','portland','new','new o','san','miami','boise','a','b','detroit','saint','tampa','not-a-city'];
const measure=fn=>{const t=performance.now();for(let i=0;i<12;i++)for(const q of qs)fn(q);return +(performance.now()-t).toFixed(2);};
const t=performance.now();locationSearchIndex(rows);const setup=+(performance.now()-t).toFixed(2);oldCity('port');matchingCities(rows,'port');
const oldMs=measure(oldCity),newMs=measure(q=>matchingCities(rows,q));
const sourceFiles=['src/index.css','src/styles/provider-showcase.css','src/styles/tokens.css','src/components/map/static/visualRenderer.mjs','src/components/map/static/visualResourceCache.mjs','src/components/map/static/StaticShoppingMap.jsx','src/components/map/static/outlineFrame.mjs','src/components/map/static/outlineCatalog.mjs'];
const sourceSizes=sourceFiles.map(file=>{const b=fs.readFileSync(new URL('../'+file,import.meta.url));return {file,bytes:b.length,gzipBytes:gzipSync(b).length}});
console.log(JSON.stringify({scope:'local Node CPU microbenchmark and unbundled source sizes, not compiled browser timings',zipRows:rows.length,queries:qs.length*12,oneTimeIndexMs:setup,oldCityMs:oldMs,newCityMs:newMs,sourceSizes},null,2));

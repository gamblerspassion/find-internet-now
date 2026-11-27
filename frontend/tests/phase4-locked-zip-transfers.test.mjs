import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {phase4DestinationLinks,phase4RouteZips,extendZipResearch} from '../src/content/phase4ZipTransfer.mjs';
import {consolidatedZipResearch} from '../src/content/consolidatedZipResearch.mjs';
const D='public/data/',j=p=>JSON.parse(fs.readFileSync(D+p,'utf8'));
const plan=j('seo/locked-city-first-manifest.json');
test('all lookup ZIPs receive an explicit locked-plan content decision; replacement research destinations are bidirectionally reconciled',()=>{
 const cities=new Set(plan.familyPaths.city),areas=new Set(plan.familyPaths.neighborhood),independent=new Set(plan.familyPaths.zip),reverse=new Map(),seen=new Set();
 for(const f of fs.readdirSync(D+'national-city-first/zip-content-transfers')){const doc=j('national-city-first/zip-content-transfers/'+f);for(const p of Object.keys(doc.routes)){assert.ok(cities.has(p)||areas.has(p));const z=phase4RouteZips(doc,doc.state,p);assert.deepEqual(z,doc.routes[p]);reverse.set(p,new Set(z));}}
 let replacements=0,merges=0,kept=0,pairs=0;const forward=new Set();
 for(const f of fs.readdirSync(D+'national-city-first/zip-route-decisions')){const doc=j('national-city-first/zip-route-decisions/'+f);assert.equal(doc.publication_enabled,false);for(const [zip,r] of Object.entries(doc.decisions)){
  assert.ok(!seen.has(zip));seen.add(zip);const d=r.phase4ContentDisposition;assert.ok(d?.mode);assert.equal(d.lookupPreserved,true);assert.equal(d.redirectAuthorized,false);if(r.seoRole==='NAMED_GEOGRAPHY_REVIEW_AND_ZIP_LOOKUP')replacements++;if(r.seoRole==='CITY_CONTENT_AND_ZIP_LOOKUP'){merges++;assert.equal(d.primaryCityOrZip,r.plannedCanonicalTarget);}if(d.mode==='KEEP_INDEPENDENT_ZIP_REPORT'){kept++;assert.ok(independent.has('/zip/'+zip));assert.equal(d.primaryCityOrZip,'/zip/'+zip);}
  for(const c of phase4DestinationLinks(r,zip)){assert.ok(c.kind==='city'?cities.has(c.url):areas.has(c.url));assert.ok(reverse.get(c.url)?.has(zip));assert.equal(c.href,c.canFocusZip?`${c.url}?zip=${zip}`:c.url);assert.ok(!forward.has(c.url+':'+zip));forward.add(c.url+':'+zip);pairs++;}
  if(d.primaryCityOrZip&&d.mode!=='KEEP_INDEPENDENT_ZIP_REPORT')assert.ok(d.choices.some(c=>c.kind==='city'&&c.url===d.primaryCityOrZip));
 }}
 assert.equal(seen.size,41730);assert.equal(replacements,2918);assert.equal(merges,24057);assert.equal(kept,3645);assert.equal(pairs,[...reverse.values()].reduce((s,v)=>s+v.size,0));
});
test('research transfers are additive, ZIP-scoped, and do not invent a geographic or shopping target',async()=>{
 const zip='01013',raw=j('markets/010.json').markets[zip],before={city:'Chicopee',zips:[{zip:'01020',findings:[{headline:'Preserved'}]}]};const orig=JSON.stringify(before);const calls=[];
 const r=await extendZipResearch({existing:before,name:'Chicopee',zips:[zip,zip,'01020','bad'],getRaw:async z=>{calls.push(z);return raw;}});
 assert.equal(JSON.stringify(before),orig);assert.deepEqual(calls,[zip]);assert.equal(r.zips[0],before.zips[0]);assert.deepEqual(r.zips[1],consolidatedZipResearch(raw,zip,'Chicopee').zips[0]);assert.ok(r.zips[1].findings.length||r.zips[1].networkExamples.length||r.zips[1].speeds.length);
 assert.deepEqual(phase4DestinationLinks({phase4ContentDisposition:{lookupPreserved:true,choices:[{name:'Bad',kind:'city',url:'https://evil.example/'},{name:'Named',kind:'neighborhood',url:'/internet/ma/chicopee/areas/north-chicopee',canFocusZip:false}]}},zip).map(c=>c.href),['/internet/ma/chicopee/areas/north-chicopee']);
 assert.deepEqual(phase4RouteZips({schema:'fin-locked-zip-content-transfers-v1',state:'MA',routes:{'/internet/oh/test':[zip]}},'MA','/internet/oh/test'),[]);
});
test('actual city and neighborhood loaders render transferred research, ZIP results keep the existing shopping hero, and redirects are deferred',()=>{
 const s=p=>fs.readFileSync(p,'utf8');assert.match(s('src/data/routeLoaders.js'),/transferredZipResearch=area\?await extendZipResearch/);assert.match(s('src/pages/Area/NamedLocalAreaPage.jsx'),/content=\{res\.data\.transferredZipResearch\}/);assert.match(s('src/data/routeLoaders.js'),/existing:existingDeepDive/);assert.ok(s('src/pages/Zip/ZipPage.jsx').indexOf('<ZipHero')<s('src/pages/Zip/ZipPage.jsx').indexOf('<GeographicDestinationLinks'));assert.equal(j('seo/city-first-map-navigation-release.json').enabled,false);assert.equal(plan.candidateTotal,55781);
});

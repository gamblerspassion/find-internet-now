import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
import {neighborhoodAnchor,visibleAreaPeer,areaPairContrast,comparableAreaRows} from '../src/content/namedAreaNetworkDecision.mjs';
import {zipResearchTradeoff} from '../src/content/zipResearchTradeoffs.mjs';
const root=path.resolve(import.meta.dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p)));
test('named area comparisons require measured geometry or corroborated point, never historical postal association',()=>{
 assert.equal(neighborhoodAnchor({associatedZips:['12345']},{researchZips:['12345']}),null);
 const g={scope:'MAPPED_NEIGHBORHOOD_ZCTA',zipIntersections:[{zip:'12345',sharePct:20},{zip:'12346',sharePct:80}]};
 assert.deepEqual(neighborhoodAnchor({},{geographicContext:g}),{zip:'12346',basis:'LARGEST_MAPPED_INTERSECTION',sharePct:80});
 assert.equal(neighborhoodAnchor({phase2StandaloneCityGuide:'/internet/ny/town'},{geographicContext:g}),null);
 assert.equal(neighborhoodAnchor({},{geographicContext:{...g,scope:'MAPPED_CENSUS_PLACE_ZCTA'}}),null);
});
test('upload comparison uses distinct technologies from same reporting period and filters territory',()=>{
 const s=(operator,technology,down,up,period='2025-12-31')=>({operator,technology,down,up,period,locations:10});
 const fiber=s('FiberCo','fiber',1000,1000),cable=s('CableCo','cable',2000,40);
 const result=zipResearchTradeoff({zip:'12345',speeds:[fiber,cable,s('New','dsl',100,1,'2026-06-30')]});assert.equal(result.high,fiber);assert.equal(result.low,cable);assert.equal(result.downloadTradeoff,true);
 assert.equal(zipResearchTradeoff({zip:'12345',speeds:[fiber,s('Spectrum','cable',2000,40)]}),null);
 assert.equal(zipResearchTradeoff({zip:'12345',speeds:[fiber,s('CableCo','cable',2000,40,'2026-06-30')]}),null);
 const archivePeriod='FCC 2025-12 reporting; imported 2026-11';assert(zipResearchTradeoff({zip:'12345',speeds:[{...fiber,period:archivePeriod},{...cable,period:archivePeriod}]}));
});
test('every saved named peer comparison matches original source and locked city geography',()=>{
 const plan=read('public/data/seo/locked-city-first-manifest.json'),allowed=new Set(plan.familyPaths.neighborhood),groups=new Map(),market=new Map();
 for(const route of allowed){const [, ,st,city,,slug]=route.split('/'),key=`${st.toUpperCase()}/${city}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push([route,slug]);}
 function raw(zip){let p=zip.slice(0,3);if(!market.has(p))market.set(p,read(`public/data/markets/${p}.json`).markets);return market.get(p)[zip];}
 let count=0;for(const [key,items] of groups){const d=read(`public/data/phase3-neighborhoods/by-city/${key}.json`),f=path.join(root,`public/data/named-local-areas/by-city/${key}.json`),old=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)).areas||{}:{};
  for(const [route,slug] of items){const v=d.areas[slug],r=v.research.phase5PeerComparison;if(!r)continue;count++;assert(visibleAreaPeer(r));assert.equal(visibleAreaPeer(r,r.peer.zip),null);assert.equal(r.anchor.route,route);assert(allowed.has(r.peer.route));assert.equal(r.peer.route.split('/').slice(0,4).join('/'),route.split('/').slice(0,4).join('/'));const pv=d.areas[r.peer.slug];
   for(const [a,record] of [[v,r.anchor],[pv,r.peer]]){const actual=neighborhoodAnchor(old[record.slug]||a.draft||{},a.research);assert.equal(actual.zip,record.zip);assert.equal(actual.basis,record.basis);assert.equal(actual.sharePct,record.sharePct);}
   const z=[r.anchor.zip,r.peer.zip],rows=new Map(z.map(x=>[x,comparableAreaRows(raw(x))]));assert.deepEqual(areaPairContrast(...z,rows),r.contrast);
  }
 }assert.equal(count,13479); // Current 16223-route locked manifest, not historical 16332-route QA.assert.equal(allowed.size,16223);assert.equal(plan.candidateTotal,55781);
});
test('new content stays after shopping hero and offers a return to current plan selector',()=>{
 const s=fs.readFileSync(path.join(root,'src/pages/Area/NamedLocalAreaPage.jsx'),'utf8');assert(s.indexOf('id="named-area-plans"')<s.indexOf('<NamedAreaPeerComparison'));const c=fs.readFileSync(path.join(root,'src/components/research/NamedAreaPeerComparison.jsx'),'utf8');assert.match(c,/shoppingZips.includes\(anchor.zip\)/);assert.match(c,/href="#named-area-address-check"/);
});

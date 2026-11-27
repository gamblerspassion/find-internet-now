import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SignalG2Controller } from '../src/vendor/signal-engine/src/SignalG2Controller.mjs';
const root=resolve(fileURLToPath(new URL('../public/signal/assets/',import.meta.url)));
const src=p=>readFileSync(new URL(`../src/${p}`,import.meta.url),'utf8');
const fetchAsset=async url=>{
 const file=resolve(root,String(url).replace(/^\/signal\/assets\//,''));
 try {const data=JSON.parse(await readFile(file,'utf8'));return {ok:true,status:200,json:async()=>data};}
 catch{return {ok:false,status:404,json:async()=>null};}
};
function controllerWith(focus=async()=>{}) {
 const calls=[];const map={initialize:async()=>{},home:async()=>{},focus:async view=>{calls.push(view);await focus(view);}};
 return {ctrl:new SignalG2Controller({base:'/signal/assets/',map,fetchImpl:fetchAsset}),calls};
}

test('actual ZIP boundary and city-scale camera are passed to SIGNAL for 90210, 10001 and 45240',async()=>{
 for(const zip of ['90210','10001','45240']){
  const {ctrl,calls}=controllerWith();await ctrl.start();
  const result=await ctrl.zip(zip);
  assert.equal(result.found,true,zip);assert.equal(result.scope,'zip',zip);
  assert.equal(result.hasOfficialPolygon,true,zip);
  assert.equal(calls.length,1);
  assert.equal(calls[0].zoom,11,zip);
  assert.ok(Array.isArray(calls[0].bounds)&&calls[0].bounds.length===4,zip);
  assert.equal(calls[0].boundary?.properties?.zcta,zip);
  assert.ok(['Polygon','MultiPolygon'].includes(calls[0].boundary.geometry.type));
  assert.ok(calls[0].center.every(Number.isFinite));
 }
});
test('postal-only ZIP 30301 uses true city-context camera but never invents polygon',async()=>{
 const {ctrl,calls}=controllerWith();const result=await ctrl.zip('30301');
 assert.equal(result.found,true);assert.equal(result.scope,'city');assert.equal(result.hasOfficialPolygon,false);
 assert.equal(calls.length,1);assert.equal(calls[0].boundary,null);
 assert.ok(calls[0].zoom>=8);
});
test('SIGNAL focus failures propagate instead of claiming a successful ZIP zoom',async()=>{
 const {ctrl,calls}=controllerWith(async()=>{throw new Error('map flight denied')});
 await assert.rejects(ctrl.zip('90210'),/map flight denied/);assert.equal(calls.length,1);
});
test('SIGNAL controller awaits acceptance of focus command before reporting success',async()=>{
 let release; const pending=new Promise(r=>release=r);let resolved=false;
 const {ctrl}=controllerWith(async()=>pending);
 const result=ctrl.zip('10001').then(()=>resolved=true);
 await new Promise(r=>setTimeout(r,30));
 assert.equal(resolved,false,'do not report success before focusing the map');
 release(); await result;assert.equal(resolved,true);
});
test('MapCanvas focus cannot run before mount resolves and does not silently swallow failures',()=>{
 const view=src('components/map/MapCanvas.jsx');
 assert.match(view,/readySignal\.current = true/);
 assert.match(view,/setControllerEpoch\(n => n \+ 1\)/);
 assert.match(view,/status === "ready" && controllerEpoch > 0/);
 assert.match(view,/\[ready, controllerEpoch, camKey, focusKey\]/);
 assert.match(view,/SIGNAL market focus failed/);
 assert.doesNotMatch(view,/\.catch\(\(\) => \{\}\)/);
 const engine=src('components/map/engine/signalEngine.js');
 assert.match(engine,/local_camera_unavailable/);
 assert.doesNotMatch(engine,/return ctl \? ctl\.home\(\) : g2\.home\(\)/);
});
test('results hierarchy uses provider cards before real SIGNAL on mobile; 51/49 desktop',()=>{
 const hero=src('pages/Zip/ZipHero.jsx');const map=src('components/map/MarketMap.jsx');const css=src('index.css');
 assert.match(css,/grid-template-columns: minmax\(0,51%\) minmax\(0,49%\)/);
 assert.ok(hero.indexOf('data-testid="zip-location-header"')<hero.indexOf('data-testid="zip-map-column"'));
 assert.ok(hero.indexOf('data-testid="zip-map-column"')>hero.indexOf('data-testid="zip-shopping-results"'));
 assert.match(css,/height: 288px/);
 assert.match(map,/MapCanvas/);assert.match(map,/basemap = "satellite"/);
 assert.match(map,/zip-mobile-map-controls/);assert.match(map,/MapLegend/);
 assert.doesNotMatch(map,/TechChips/);
});

test('offer cards keep branded ORDER CTA, hide historic price from headline, retain tracked Starlink path',()=>{
 const card=src('components/providers/ProviderCard.jsx');
 const list=src('components/providers/ProviderList.jsx');
 const partners=src('components/providers/CommercialCandidatesPanel.jsx');
 const action=src('components/providers/ProviderAction.jsx');
 assert.match(card,/ProviderMark/);assert.match(card,/ProviderAction/);
 assert.match(card,/!price.historical/);
 assert.match(action,/const label = `Order \$\{name\}`/);
 assert.doesNotMatch(card,/onCompare|onViewCoverage|Why this provider appears|Past advertised from/);
 assert.ok(list.indexOf('<ShoppingFilters')<list.indexOf('featured.map'));
 assert.match(partners,/commercial-starlink-featured/);
 assert.match(partners,/Order \{name\}/);
 assert.match(partners,/getPublicCheckoutHref/);
 assert.doesNotMatch(partners,/Advertised plans from/);
});

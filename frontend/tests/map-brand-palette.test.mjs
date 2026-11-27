import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { NIGHT_NETWORK_COLORS, nightCoveragePaint } from '../src/vendor/signal-engine/src/SignalNightCoverage.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = p => fs.readFileSync(path.join(root,p),'utf8');
const css=src('src/styles/tokens.css');
const vendor=src('src/vendor/signal-engine/src/SignalG2Map.mjs');
const view=src('src/components/map/MapCanvas.jsx');
const colors={fiber:'#0CAD81',cable:'#0891B2',wireless:'#7C3AED'};
const varValue=(name)=>css.match(new RegExp(`--fin-${name}:\\s*(#[0-9a-fA-F]+)`))?.[1];

test('SIGNAL night map coverage colors match Find Internet Now technology tokens',()=>{
 for(const [kind,val] of Object.entries(colors)){
   assert.equal(NIGHT_NETWORK_COLORS[kind],val,kind);
   assert.equal(varValue('tech-'+(kind==='wireless'?'fwa':kind)).toUpperCase(),val.toUpperCase(),kind+' token');
 }
 const paint=JSON.stringify(nightCoveragePaint());
 assert.ok(paint.includes(colors.fiber));assert.ok(paint.includes(colors.cable));
});
test('map controls, satellite underlay, map shell, and site style use one dark navy family',()=>{
 assert.equal(varValue('map-bg').toUpperCase(),'#0B1634');
 assert.equal(varValue('ink').toUpperCase(),'#0B1634');
 assert.match(src('src/vendor/signal-engine/src/SignalV19SatelliteStyle.mjs'),/#0b1634/);
 assert.match(vendor,/#0b1634/);
 assert.match(src('src/index.css'),/\.fin-map-glass[\s\S]*var\(--fin-map-panel\)/);
 assert.match(view,/fin-map-surface/);
 for (const file of ['src/components/map/MarketMap.jsx','src/components/map/MapOverlays.jsx']) {
   assert.match(src(file),/fin-map-glass/,`${file} not themed`);
 }
 assert.match(src('src/components/map/RegionalMap.jsx'),/fin-map-surface/);
 assert.match(src('src/pages/Home/HomeHero.jsx'),/national-network-hero\.webp/);
});
test('fiber/cable lens gradients are distinct semantic colors, preserving original coverage engine',()=>{
 assert.match(vendor,/this\.layerMode==='fiber'\?\[/);
 assert.match(vendor,/this\.layerMode==='cable'\?\[/);
 assert.match(vendor,/g2/i); // The shipped map still contains SIGNAL orchestration in its own module.
 assert.match(src('src/components/map/engine/signalEngine.js'),/SignalG2Map/);
 assert.match(src('src/components/map/engine/signalEngine.js'),/SignalG2Controller/);
});

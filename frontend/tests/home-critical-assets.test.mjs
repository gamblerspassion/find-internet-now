import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {applyRouteDeliveryHints} from '../src/ssr/routeDeliveryHints.mjs';
const require=createRequire(import.meta.url);
const {homeStylesheet}=require('../plugins/home-critical-css.cjs');
test('only unambiguously secondary selectors are removed, retaining mixed and shared rules',()=>{
 const css='.fin-provider-hero{color:red}.fin-area-hero h1,.fin-provider-city-hero h1{color:blue}.fin-provider-hero,.fin-home-search-panel{margin:0}.fin-map-hero{color:green}@media(max-width:600px){.fin-results-ui{display:block}.fin-request-dialog{color:black}}';
 const x=homeStylesheet(css);
 assert.equal(x.removed,3);
 assert.equal(x.css,'.fin-provider-hero,.fin-home-search-panel{margin:0}.fin-map-hero{color:green}@media(max-width:600px){.fin-request-dialog{color:black}}');
});
test('homepage only swaps the main stylesheet, keeping exact full stylesheet fallback',()=>{
 const full='/static/css/main.12345678.css',home='/static/css/fin-home.abcdef0123456789.css';
 const template='<head><link href="'+full+'" rel="stylesheet"><!--FIN_HOME_CSS:'+JSON.stringify({full,home})+'--><!--FIN_ROUTE_ASSETS:{"home":["/static/js/home.abcdef01.js"],"zip":["/static/js/zip.abcdef01.js"]}--></head>';
 const actual=applyRouteDeliveryHints(template,'home');
 assert.ok(actual.includes('href="'+home+'" data-fin-full-css="'+full+'"'));
 assert.ok(actual.includes('/static/js/home.abcdef01.js'));
 assert.ok(!actual.includes('FIN_HOME_CSS'));
 assert.ok(!actual.includes('/static/js/zip.abcdef01.js'));
 const other=applyRouteDeliveryHints(template,'zip');
 assert.ok(other.includes('href="'+full+'"'));
 assert.ok(!other.includes(home));
 assert.ok(!other.includes('data-fin-full-css'));
});

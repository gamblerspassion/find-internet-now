import test from 'node:test';
import assert from 'node:assert/strict';
import {landingFamily,safeLandingFamily,LANDING_FAMILIES} from '../src/analytics/landingFamily.mjs';
import {COMMERCIAL_PATHS} from '../src/content/commercialLandingPages.mjs';
import {TOOL_PATHS} from '../src/content/consumerTools.mjs';
import {STUDY_PATHS} from '../src/content/originalBroadbandStudies.mjs';
import {SERVICE_PATHS,BRAND_EXPANSION_PATHS,PRODUCT_COMPARISON_PATHS} from '../src/content/providerExpansion.mjs';
import {makeLead} from '../../netlify/functions/internet4all-sheet.mjs';
import {currentShopSession} from '../src/analytics/shopEvents.mjs';
import {webcrypto} from 'node:crypto';
import fs from 'node:fs';
test('all expanded routes receive explicit and consistent first-touch families',()=>{
 for(const [paths,family] of [[COMMERCIAL_PATHS,'commercial'],[TOOL_PATHS,'tools'],[STUDY_PATHS,'original-study'],[SERVICE_PATHS,'service'],[BRAND_EXPANSION_PATHS,'provider'],[PRODUCT_COMPARISON_PATHS,'comparison']])for(const p of paths)assert.equal(landingFamily(p),family,p);
 for(const [p,f] of Object.entries({'/internet/oh':'state','/internet/oh/cincinnati':'city','/internet/oh/cincinnati/areas/over-the-rhine':'neighborhood','/internet/oh/cincinnati/spectrum':'provider-city','/providers/spectrum/oh':'provider-state','/zip/45240':'zip','/local-guides/oh/cincinnati/cheap-internet':'local-guide','/find':'availability','/research':'research','/technology/fiber':'technology','/moving':'intent','/':'home'}))assert.equal(landingFamily(p),f,p);
});
test('backend preserves every allowed landing family but never arbitrary strings',()=>{for(const f of LANDING_FAMILIES){assert.equal(safeLandingFamily(f),f);assert.match(makeLead({request_landing_family:f},{receipt:'FIN-TEST1234'}).message,new RegExp('Landing: '+f+'(?:;|$)'));}for(const x of [null,{},'Name: private','/secret?address=private'])assert.equal(safeLandingFamily(x),'other');});
test('first touch persists through navigation and only the category is retained',()=>{const old=globalThis.window;const storage=new Map();globalThis.window={location:{pathname:'/internet-speed-test',search:'?address=PRIVATE'},document:{referrer:'https://www.google.com/search?q=PRIVATE'},crypto:webcrypto,sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}};try{const first=currentShopSession();assert.equal(first.landingFamily,'tools');assert.equal(first.trafficSource,'organic');window.location.pathname='/zip/45240';assert.deepEqual(currentShopSession(),first);assert.ok(!JSON.stringify([...storage]).includes('PRIVATE'));}finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}assert.match(fs.readFileSync(new URL('../src/layouts/MainLayout.jsx',import.meta.url),'utf8'),/useEffect\(\(\) => \{ currentShopSession\(\); \}, \[\]\)/);});

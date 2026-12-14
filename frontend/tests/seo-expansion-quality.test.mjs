import test from 'node:test';import assert from 'node:assert/strict';
import {KEYWORD_MARKETS,UNRESOLVED_KEYWORD_MARKETS,keywordMarket} from '../src/content/keywordMarketPriorities.mjs';
import {localShoppingEvidence,localGuideReady,firstYearCost,LOCAL_GUIDE_PATHS,localTopicEvidence,exactTechnologyPrograms} from '../src/content/localShoppingSeo.mjs';
import {COMMERCIAL_PATHS} from '../src/content/commercialLandingPages.mjs';
import {validPublicPagePath} from '../src/ssr/publicPaths.mjs';
test('keyword priority groups preserve mapped and unresolved separation',()=>{assert.equal(Object.keys(KEYWORD_MARKETS).length,104);assert.equal(UNRESOLVED_KEYWORD_MARKETS.length,3);assert.equal(keywordMarket('NV','las-vegas').rank,1);assert.equal(keywordMarket('XX','unknown'),null);});
test('all nine new shopping routes and bounded local guides pass SSR syntax',()=>{for(const p of ['/cable-internet','/internet-tv-bundles','/satellite-internet','/internet-for-apartments','/prepaid-internet','/internet-installation','/unlimited-internet','/low-income-internet','/internet-for-streaming'])assert.ok(COMMERCIAL_PATHS.includes(p)&&validPublicPagePath(p));assert.equal(LOCAL_GUIDE_PATHS.length,294);assert.ok(LOCAL_GUIDE_PATHS.every(validPublicPagePath));assert.equal(validPublicPagePath('/local-guides/xx/unknown/cheap-internet'),false);});
test('price comparisons retain exact tier and matched ZIP scope',()=>{const e=localShoppingEvidence([{id:'spectrum',brandId:'spectrum',name:'Spectrum',technology:'cable',zips:['45240','00000']}],[],['45240'],'OH');assert.ok(e.priced.length>=2);assert.ok(e.priced.every(p=>p.zips.length===1&&p.zips[0]==='45240'));assert.ok(e.priced.some(p=>p.amount===30&&p.speed===100));assert.equal(localGuideReady(e),false);assert.equal(localShoppingEvidence([],[],[]).priced.length,0);});
test('first-year cost includes promotion expiry and fees',()=>{assert.equal(firstYearCost({intro:30,regular:60,months:6,fees:25,monthlyFees:5}),625);assert.equal(firstYearCost({intro:30,regular:60,months:13}),null);});

import {pageGroupForPath} from '../src/pageGroup.mjs';
import {makePublicationPolicy} from '../src/seo/publicationPolicy.mjs';
test('specialized routes use the real area bundle and remain noindex in staging',()=>{for(const p of LOCAL_GUIDE_PATHS){assert.equal(pageGroupForPath(p),'area');assert.equal(makePublicationPolicy({},'https://findinternetnow.com','staging')(p).noindex,true);}});
test('local topic filters never reuse archived examples or claim copper is fiber',()=>{const e={priced:[{brandId:'a',technology:'dsl',sourceKind:'provider_public_website',amount:20,speed:100,zips:['12345']},{brandId:'b',technology:'fiber',sourceKind:'provider_public_website_and_partner_approved_site_snapshot',amount:40,speed:1000,zips:['12345']}],networks:[{type:'dsl',max:100,zips:1}],zipPrices:[{zip:'12345'}]};assert.equal(localTopicEvidence(e,'fiber-internet').priced.length,0);assert.equal(localTopicEvidence(e,'fastest-internet').priced.length,0);assert.equal(localGuideReady(e,'fiber-internet'),false);});

import {GUIDE_EDITORIAL} from '../src/content/commercialGuideEditorial.mjs';
import {COMMERCIAL_LANDINGS} from '../src/content/commercialLandingPages.mjs';
test('all national intent pages have three visible distinct FAQ questions and distinct research headings',()=>{const q=new Set(),h=new Set();for(const d of Object.values(COMMERCIAL_LANDINGS)){const g=GUIDE_EDITORIAL[d.mode];assert.equal(g.faq.length,2);assert.ok(g.research);for(const [question] of [...g.faq,d.additionalFaq]){assert.ok(!q.has(question),question);q.add(question);}assert.ok(!h.has(d.sectionHeadings.research));h.add(d.sectionHeadings.research);}assert.equal(h.size,21);});

import {LOCAL_GUIDE_PILOT} from '../src/content/localGuidePilot.mjs';
import {localEvidenceInsights} from '../src/content/localShoppingSeo.mjs';
import {DIRECTORY_FACETS} from '../src/content/providerDirectoryFacets.mjs';
test('audited local links include only evidence-ready candidates',()=>{const links=Object.values(LOCAL_GUIDE_PILOT).flat();assert.equal(links.length,39);assert.equal(new Set(links.map(x=>x.path)).size,39);assert.ok(links.every(x=>LOCAL_GUIDE_PATHS.includes(x.path)&&x.brands>=2&&x.zips>=2));assert.equal(LOCAL_GUIDE_PILOT['cable-internet'],undefined);});
test('local affordability insights count matched ZIPs once and never imply home eligibility',()=>{const e={priced:[],zipPrices:[{amount:25},{amount:45},{amount:70}],zipCount:5};assert.deepEqual(localEvidenceInsights(e,'cheap-internet').map(x=>[x.value,x.total]),[[1,3],[2,3],[3,3]]);});
test('provider directory filters retain all source identities and valid reported facets',()=>{assert.equal(Object.keys(DIRECTORY_FACETS).length,350);for(const x of Object.values(DIRECTORY_FACETS)){assert.ok(x.states.every(s=>/^[A-Z]{2}$/.test(s)));assert.ok(x.technologies.every(t=>['fiber','cable','fixed_wireless','dsl','satellite'].includes(t)));}});

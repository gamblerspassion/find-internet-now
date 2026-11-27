import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {visibleCityDecisionRecords,hasCityDecisionSource,cityDecisionInsight,scopeRepairedCityResearch} from '../src/content/cityDecisionResearch.mjs';
import {cityFirstSourceEvidence} from '../src/seo/cityFirstEvidence.mjs';
import {localReportVisible} from '../src/content/localResearchVisibility.mjs';
const cache=new Map(),read=p=>{if(!cache.has(p))cache.set(p,fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{});return cache.get(p);};
const D='public/data/',E='release-evidence/phase2-locked-content/';const queue=read(E+'original-city-queue.json'),plan=read(D+'seo/locked-city-first-manifest.json');
function load(route){const [,_,s,k]=route.split('/'),st=s.toUpperCase();const c=read(D+`city-research/${st}.json`).cities?.[k],g=read(D+`phase2-census-guides/${st}.json`).cities?.[k]||read(D+`phase2-additional-guides/${st}.json`).cities?.[k],u=read(D+`phase2-city-supplements/${st}.json`).cities?.[k],o=g?.newOverview?g.overview:read(D+`overviews/cities_by_state/${st}.json`).cities?.[k];return {c,g,u,o};}
test('each original Phase 2 outstanding city now has an source-based treatment wired to its page, not a new route',()=>{
 assert.equal(queue.length,715);const eligible=new Set(plan.sourceReviewEligiblePaths),city=new Set(plan.familyPaths.city);let leads=0,packets=0,qualifying=0,nearby=0,historical=0,nets=0,speeds=0;
 for(const route of queue){assert.ok(city.has(route));const {c,g,u,o}=load(route);assert.ok(o,route);let decision=cityFirstSourceEvidence(o,c,g,u);assert.equal(eligible.has(route),decision,route);if(decision)qualifying++;
  if(c?.phase2PriorLeadId){leads++;const scoped=scopeRepairedCityResearch(c);assert.ok(localReportVisible(scoped.lead,scoped.lead.zip),route);assert.ok(scoped.supporting.every(f=>localReportVisible(f,f.zip)),route);assert.ok(c.supporting.some(f=>f.id===c.phase2PriorLeadId),route);continue;}
  const research=u?.phase2DecisionResearch;assert.ok(research,route);const rows=visibleCityDecisionRecords(research);assert.ok(rows.length,route);assert.equal(rows.length,research.records.length);packets++;
  for(const r of rows){const insight=cityDecisionInsight(r);assert.ok(insight?.headline&&insight.detail.includes(r.zip),route);assert.ok(r.networkExamples.every(n=>localReportVisible(n,r.zip)));assert.ok(r.speedExamples.every(n=>localReportVisible(n,r.zip)));nets+=r.networkExamples.length;speeds+=r.speedExamples.length;}
  if(research.historicalIdentity){historical++;assert.equal(decision,false,route);}else if(rows.every(r=>r.basis==='NEARBY_ZIP')){nearby++;assert.equal(decision,false,route);}else assert.equal(decision,true,route);
 }
 assert.deepEqual({leads,packets,qualifying,nearby,historical,nets,speeds},{leads:314,packets:401,qualifying:694,nearby:11,historical:10,nets:1546,speeds:1833});assert.equal(plan.familyPaths.city.filter(x=>eligible.has(x)).length,28664);assert.equal(plan.candidateTotal,55781);
});
test('intersection qualification requires a documented place ID and real positive overlap; adjacent reports never qualify a route',()=>{
 const o={zips:[{zip:'12345'}]},n={reporter:'A',technology:'fiber',pct:40,locations:40,universe:100,period:'2025-12-31'};
 const record={zip:'12346',basis:'CENSUS_PLACE_INTERSECTION',networkExamples:[n],speedExamples:[]};const u={historicalPlaceGeoid:'1234567',profiles:[{zip:'12346',placeLandPct:30}],phase2DecisionResearch:{schema:'fin-city-decision-research-v1',placeGeoid:'1234567',records:[record]}};
 assert.equal(hasCityDecisionSource(o,null,u),true);assert.equal(hasCityDecisionSource(o,null,{...u,profiles:[]}),false);assert.equal(hasCityDecisionSource(o,null,{...u,historicalPlaceGeoid:'7654321'}),false);assert.equal(hasCityDecisionSource(o,null,{...u,phase2DecisionResearch:{...u.phase2DecisionResearch,records:[{...record,basis:'NEARBY_ZIP'}]}}),false);
});
test('new decision content is wired into the actual route and existing city supplement, with research only scoping',()=>{const l=fs.readFileSync('src/data/routeLoaders.js','utf8'),c=fs.readFileSync('src/components/research/CensusCityResearch.jsx','utf8'),a=fs.readFileSync('src/pages/Area/AreaPages.jsx','utf8');assert.match(l,/cityContent:scopeRepairedCityResearch\(cityContent\)/);assert.match(l,/zipDeepDive:await extendZipResearch\(\{name:censusGuide.overview.city,zips:transferZips,getRaw:getRawZipResearch\}\), censusGuide, citySupplement/);assert.match(c,/<CityDecisionResearch research=\{content.phase2DecisionResearch\}/);assert.match(a,/<CitySupplementResearch content=\{citySupplement\}/);});

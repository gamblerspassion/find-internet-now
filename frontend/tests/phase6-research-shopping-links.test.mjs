import test from 'node:test';import assert from 'node:assert/strict';
import {researchShoppingLinks,researchShoppingSources,comparisonDecisionLinks} from '../src/content/researchShoppingLinks.mjs';
import {productionPublicationPlan} from '../scripts/production-publication-plan.mjs';
const plan=productionPublicationPlan(process.cwd()),allowed=new Set(plan.candidatePaths);
test('all existing source articles, original studies and decision tools have relevant canonical destinations',()=>{assert.equal(researchShoppingSources.length,12);for(const p of researchShoppingSources){assert.ok(allowed.has(p),p);const links=researchShoppingLinks(p,q=>allowed.has(q));assert.equal(links.length,researchShoppingLinks(p).length,p);assert.ok(links.length>=3,p);assert.ok(links.every(([q,label])=>q!==p&&label.length>8));}});
test('comparison links are evidence-scoped, not unsupported provider availability claims',()=>{assert.ok(comparisonDecisionLinks(['fiber','cable']).some(([p])=>p==='/compare/fiber-vs-cable'));assert.ok(!comparisonDecisionLinks(['fiber']).some(([p])=>p==='/compare/fiber-vs-cable'));assert.equal(comparisonDecisionLinks([],()=>false).length,0);});

#!/usr/bin/env node
/** Audit the comparison SEO release against the actual provider market indexes. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApprovedComparisons, comparisonPath, comparisonPlanHighlights, isComparisonIndexEligible } from '../src/content/comparisonSeo.mjs';
import { getProviderPlanExamples, providerPageRequestOffer } from '../src/content/providerPlans.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const brands=read('public/data/providers/consumer-brands.json').brands;
const index=read('public/data/providers/market-zip-index.json');
const published=read('reports/SEO_PUBLICATION_AUDIT.json');
const selected=buildApprovedComparisons(brands,index);
const report={schema:'fin.comparison-seo-qa.v1',status:'source_complete_not_deployed',releaseDate:'2026-11-16',
  totalComparisons:selected.length,
  plansWithHistoricalExamples:0,requestsAvailable:selected.length*2,
  totalDistinctPairs:new Set(selected.map(({a,b})=>[a,b].sort().join('|'))).size,
  combinedZipOverlapEvidence:selected.reduce((n,x)=>n+x.sharedCount,0),
  pages:selected.map(({a,b,nameA,nameB,sharedCount})=>{
    const aPlans=getProviderPlanExamples(a),bPlans=getProviderPlanExamples(b);
    const each=(id,plans)=>({id,listedExamples:plans.length,featuredPlanIds:comparisonPlanHighlights(plans).map(p=>p.planId),lowestHistoricalMonthly:plans.length?plans[0].priceMonthly:null,requestForm:!plans.length||providerPageRequestOffer(id,brands[id].name,plans)?.sellable===false});
    return {canonical:comparisonPath(a,b),title:`${nameA} vs ${nameB}`,sharedZipAreas:sharedCount,brands:[each(a,aPlans),each(b,bPlans)],indexCandidate:isComparisonIndexEligible(a,b,sharedCount),reversedNoindex:!isComparisonIndexEligible(b,a,sharedCount)};
  })};
report.plansWithHistoricalExamples=report.pages.filter(p=>p.brands.some(b=>b.listedExamples>0)).length;
report.noHistoricalPlanExamples=report.pages.length-report.plansWithHistoricalExamples;
if(selected.length!==27 || report.totalDistinctPairs!==selected.length || selected.some(({a,b,sharedCount})=>!isComparisonIndexEligible(a,b,sharedCount)) || !report.pages.every(p=>p.reversedNoindex && p.indexCandidate && p.brands.every(b=>b.requestForm)) || published.totals.selectedComparisons!==selected.length) throw new Error('Comparison SEO audit fails source or SEO route constraints');
fs.mkdirSync(path.join(root,'reports'),{recursive:true});
fs.writeFileSync(path.join(root,'reports/COMPARISON_SEO_QA_2026-11-16.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'PASS',comparisons:report.totalComparisons,withPriceExamples:report.plansWithHistoricalExamples,withoutPriceExamples:report.noHistoricalPlanExamples,distinctCanonical:report.totalDistinctPairs,sharedZipAreaEvidence:report.combinedZipOverlapEvidence,requestPaths:report.requestsAvailable},null,2));

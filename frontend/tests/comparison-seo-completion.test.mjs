import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { EDITORIAL_COMPARISON_PAIRS, comparisonPath, isComparisonIndexEligible, buildApprovedComparisons, comparisonPlanHighlights, labelSpeed } from '../src/content/comparisonSeo.mjs';
import { scopeSpectrumIndex } from '../src/content/territoryVisibility.mjs';
import { getProviderPlanExamples, providerPageRequestOffer } from '../src/content/providerPlans.mjs';
const here=path.dirname(fileURLToPath(import.meta.url));
const read=(p)=>fs.readFileSync(path.resolve(here,'..',p),'utf8');
const json=p=>JSON.parse(read(p));
const brands=json('public/data/providers/consumer-brands.json').brands;
const index=scopeSpectrumIndex(json('public/data/providers/market-zip-index.json')); 
const publication=json('reports/SEO_PUBLICATION_AUDIT.json');
const report=json('reports/APPROVED_COMPARISON_PAGES.json');

test('all curated comparisons have real overlapping ZIP evidence, one canonical orientation, and no duplicates',()=>{
  const selected=buildApprovedComparisons(brands,index);
  assert.equal(selected.length,91);
  assert.ok(selected.length<=EDITORIAL_COMPARISON_PAIRS.length);
  const unique=new Set();
  for(const {a,b,nameA,nameB,sharedCount} of selected){
    const canonical=comparisonPath(a,b);
    const reverse=comparisonPath(b,a);
    assert.equal(canonical,reverse);
    assert.equal(canonical,`/compare/${a}-vs-${b}`);
    assert.ok(sharedCount>=1,`${a}/${b} lacked shared coverage evidence`);
    assert.ok(nameA&&nameB);
    assert.ok(isComparisonIndexEligible(a,b,sharedCount));
    assert.ok(!isComparisonIndexEligible(b,a,sharedCount),'reversed matchups should not index');
    assert.ok(!unique.has(canonical),'duplicate comparison URL');
    unique.add(canonical);
  }
  assert.ok(!isComparisonIndexEligible('att','nonsense',10_000));
  assert.ok(!isComparisonIndexEligible('att','xfinity',0));
  assert.equal(publication.totals.selectedComparisons,18); // archived source audit
  assert.equal(publication.pathsByFamily.comparison,publication.totals.selectedComparisons);
  assert.equal(report.pairs.length,publication.totals.selectedComparisons);
  assert.equal(publication.totals.allSelectedPaths,42184);
});

test('every selected comparison gives real offer choices or an honest no-price request path',()=>{
  const examples=[];
  for(const {a,b} of buildApprovedComparisons(brands,index)) {
    for(const brand of [a,b]){
      const p=getProviderPlanExamples(brand);
      const high=comparisonPlanHighlights(p);
      assert.ok(high.length<=2);
      const current=p.filter(x=>!x.isHistoricalExample&&!x.marketSpecificPromotion&&!x.isDemo);
      if(current.length){
        assert.ok(high.length>=1);
        assert.ok(high.every(x=>p.some(y=>y.planId===x.planId)));
        const offer=providerPageRequestOffer(brand,brands[brand].name,current);
        assert.equal(offer.sellable,false);
        for(const chosen of high)assert.ok(offer.plans.find(x=>x.planId===chosen.planId));
        examples.push(...high);
      }else {assert.equal(high.length,0);assert.equal(providerPageRequestOffer(brand,brands[brand].name,current),null);}
    }
  }
  assert.ok(examples.length>30);
  assert.equal(labelSpeed(1000),'1 Gig');
  assert.equal(labelSpeed(300),'300 Mbps');
  assert.equal(labelSpeed(null),'Speed varies');
});

test('comparison pages render shopping copy, FAQs, SEO canonicals, local evidence, and order-request handoff',()=>{
  const page=read('src/pages/Compare/ComparePage.jsx');
  const loader=read('src/data/routeLoaders.js');
  const editorial=read('scripts/build-seo-publication.mjs');
  const ssg=read('src/ssr/entry-server.jsx');
  const provider=read('src/components/providers/ProviderShoppingSections.jsx');
  for(const tag of ['ShopperSummary','ComparisonPlanCards','ComparisonGuidance','OnlineRequestDialog','LocationSearch']) assert.ok(page.includes(`<${tag}`),tag);
  for(const id of ['compare-price-cards','compare-shopping-guidance','compare-faq-list','compare-choose-','compare-shopping-summary']) assert.ok(page.includes(id),id);
  assert.match(page,/getProviderPlanExamples\(choice\.id\)/);
  assert.match(page,/initialPlanId=\{request\.planId\}/);
  assert.match(page,/ld\.faq\(faqs\.map/);
  assert.match(page,/noindex=\{!indexEligible\}/);
  assert.match(page,/path=\{canonical\}/);
  assert.match(loader,/buildApprovedComparisons\(providers,index\)/);
  assert.match(editorial,/buildApprovedComparisons\(brands,index\)/);
  assert.match(ssg,/seo\/release-manifest\.json/);
  assert.match(provider,/to=\{comparisonPath\(profile\.id,c\.id\)\}/);
});

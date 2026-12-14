import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { EDITORIAL_COMPARISON_PAIRS, comparisonPath } from '../src/content/comparisonSeo.mjs';
import { comparisonBrandTheme } from '../src/content/comparisonVisualTheme.mjs';
import { providerLogoSources } from '../src/data/providers/logoDev.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=readFileSync(path.join(root,'src/pages/Compare/ComparePage.jsx'),'utf8');
const css=readFileSync(path.join(root,'src/pages/Compare/CompareMatchup.css'),'utf8');
const manifest=JSON.parse(readFileSync(path.join(root,'public/data/seo/release-manifest.json'),'utf8'));
const approved=manifest.familyPaths.comparison;

test('all 18 approved comparison pages are represented by editorial provider pairs',()=>{
  assert.equal(approved.length,18);
  const pairRoutes=new Set(EDITORIAL_COMPARISON_PAIRS.map(([a,b])=>comparisonPath(a,b)));
  for(const route of approved) assert.ok(pairRoutes.has(route),`unexpected approved route ${route}`);
});
test('the comparison directory displays two real brand marks, not just text labels',()=>{
  assert.match(source,/compare-approved-pairs/);
  assert.match(source,/fin-matchup-discovery-brands/);
  assert.match(source,/ProviderMark profile=\{providers.find\(p=>p.id===a\)\|\|\{id:a,name:nameA\}\}/);
  assert.match(source,/ProviderMark profile=\{providers.find\(p=>p.id===b\)\|\|\{id:b,name:nameB\}\}/);
});
test('the index uses the existing provider logo pipeline for all approved matchups',()=>{
  const brandIds=new Set(approved.flatMap(route=>route.replace('/compare/','').split('-vs-')));
  assert.ok(brandIds.size>=8);
  for (const id of brandIds){
    const images=providerLogoSources({id,name:id});
    assert.ok(images.length>0,`no logo URL mapping for ${id}`);
    assert.ok(images[0].startsWith('/')||images[0].startsWith('https://'));
  }
});
test('each discovery card has two different brand color bindings and a VS label',()=>{
  for(const s of ['--fin-match-accent-a','--fin-match-accent-b','comparisonBrandTheme(a)','comparisonBrandTheme(b)','fin-matchup-discovery-vs']) assert.ok(source.includes(s),s);
  const idA='att',idB='frontier';assert.notEqual(comparisonBrandTheme(idA).accent,comparisonBrandTheme(idB).accent);
});
test('discovery navigation stays within canonical website comparison routes',()=>{
  for(const route of approved) assert.match(route,/^\/compare\/[a-z0-9-]+-vs-[a-z0-9-]+$/);
  assert.ok(source.includes('to={comparisonPath(a,b)}'));
  for(const link of source.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)){assert.match(link[0],/href=\{p\.sourceUrl\}/);assert.match(link[0],/rel="noopener noreferrer"/);}
});
test('discovery cards retain the existing source-backed overlap measurement',()=>{
  assert.ok(source.includes('sharedCount.toLocaleString()'));
  assert.ok(source.includes('shared ZIP areas'));
});
test('matchup pages preserve plan details, ZIP comparisons, and FAQs',()=>{
  for(const component of ['ComparisonPlanCards','MatchupSpeedBars','VersusChart','compare-national-technology-table','compare-faq-list','id="shared"']) assert.ok(source.includes(component));
});
test('the provider order buttons still reach the established request dialog',()=>{
  for(const s of ['onClick={()=>onChoose(profile,plan.planId)}','OnlineRequestDialog open={request.open}','providerPageRequestOffer','comparison_request_opened']) assert.ok(source.includes(s),s);
});
test('discovery design is scoped, keyboard-focused, and small-screen responsive',()=>{
  for(const s of ['.fin-matchup-discovery-card:focus-visible','.fin-matchup-discovery-brands','.fin-matchup-discovery-vs','@media(max-width:390px)']) assert.ok(css.includes(s),s);
  assert.doesNotMatch(css,/\.fin-results-shopping|\.fin-results-map-column/);
});
test('discovery effects respect reduced-motion users',()=>{
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.fin-matchup-discovery-card\{transition:none\}\}/);
});
test('ZIP results remain shopping-left and map-right at desktop',()=>{
  const globalCss=readFileSync(path.join(root,'src/index.css'),'utf8');
  assert.match(globalCss,/\.fin-results-shopping\s*\{[^}]*grid-column:\s*1;\s*grid-row:\s*2;/);
  assert.match(globalCss,/\.fin-results-map-column\s*\{[^}]*grid-column:\s*2;/);
});
test('address search and provider logos are shared, not duplicated in comparison components',()=>{
  assert.ok(source.includes('LocationSearch variant="compact"'));
  assert.match(source,/import \{ ProviderMark, TechTag \} from/);
  const logo=readFileSync(path.join(root,'src/data/providers/logoDev.mjs'),'utf8');
  assert.ok(logo.includes('PROVIDER_LOGO_LOCAL_OVERRIDES'));
  assert.ok(logo.includes('logoDevImage'));
});

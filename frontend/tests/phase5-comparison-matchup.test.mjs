import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { comparisonBrandTheme, COMPARISON_BRAND_ACCENTS } from '../src/content/comparisonVisualTheme.mjs';
import { comparisonPlanHighlights, EDITORIAL_COMPARISON_PAIRS } from '../src/content/comparisonSeo.mjs';
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const page=readFileSync(path.join(project,'src/pages/Compare/ComparePage.jsx'),'utf8');
const css=readFileSync(path.join(project,'src/pages/Compare/CompareMatchup.css'),'utf8');

test('matchup route uses two real provider panels with a dramatic VS and existing logos',()=>{
  for (const s of ['MatchupCorner profile={pa}', 'MatchupCorner profile={pb}', 'fin-matchup-vs', 'ProviderMark profile={profile}', 'compare-matchup-hero']) assert.ok(page.includes(s),s);
});
test('visuals honor brand accents without treating branding as ranking evidence',()=>{
  for(const id of ['att','spectrum','xfinity','frontier','brightspeed','verizon','tmobile','metronet','optimum','kinetic','starlink','hughesnet','viasat','altafiber']) {
    const theme=comparisonBrandTheme(id);
    assert.match(theme.accent,/^#[0-9A-F]{6}$/i);
    assert.match(theme.soft,/^#[0-9A-F]{6}$/i);
  }
  assert.equal(Object.keys(COMPARISON_BRAND_ACCENTS).length,14);
  assert.equal(comparisonBrandTheme('__unknown__').accent,'#59DFC0');
});
test('all editorial pair brand identifiers have nonempty theme values',()=>{
  for(const [a,b] of EDITORIAL_COMPARISON_PAIRS) for(const id of [a,b]) assert.ok(comparisonBrandTheme(id).accent);
});
test('source-backed plan highlights select cheapest and fastest without inventing a plan',()=>{
  const plans=[{planId:'slow',priceMonthly:60,downloadMbps:100},{planId:'fast',priceMonthly:90,downloadMbps:2000},{planId:'cheap',priceMonthly:35,downloadMbps:300}];
  assert.deepEqual(comparisonPlanHighlights(plans).map(x=>x.planId),['cheap','fast']);
  assert.deepEqual(comparisonPlanHighlights([]),[]);
  assert.match(page,/comparisonPlanHighlights\(plans\)\[0\]/);
});
test('matchup includes both address entry and unchanged order request form',()=>{
  for(const s of ['compare-matchup-address-search','LocationSearch variant="compact"','compare-hero-search','OnlineRequestDialog open={request.open}', 'providerPageRequestOffer', 'shopEvent(\'comparison_request_opened\'', 'onChoose(profile,plan.planId)']) assert.ok(page.includes(s),s);
});
test('all previously developed substantive comparison sections remain rendered',()=>{
  for(const id of ['quick-compare','plans','which-to-choose','profiles','connection-comparison','shared','faq','compare-market','compare-shopping-summary','compare-national-technology-table','compare-faq-list','VersusChart']) assert.ok(page.includes(id),id);
});
test('existing comparison canonicals and index eligibility remain connected',()=>{
  for(const s of ['isComparisonIndexEligible(', 'comparisonPath(', 'noindex={!indexEligible}','ld.breadcrumbs','ld.faq']) assert.ok(page.includes(s),s);
});
test('on-page navigation links to sections instead of sending visitors away',()=>{
  for(const s of ['href="#quick-compare"','href="#plans"','href="#shared"','href="#faq"']) assert.ok(page.includes(s),s);
  for(const link of page.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)){assert.match(link[0],/href=\{p\.sourceUrl\}/);assert.match(link[0],/rel="noopener noreferrer"/);}
});
test('CSS is comparison-scoped and responsive without ZIP or map overrides',()=>{
  for(const s of ['.fin-matchup-hero','.fin-matchup-corner','.fin-matchup-search-panel','.fin-matchup-speed-bars','@media(max-width:767px)','@media(max-width:360px)']) assert.ok(css.includes(s),s);
  assert.doesNotMatch(css,/\.fin-results-|\.fin-map-surface|\.fin-home-/);
});
test('existing provider picker still supports changing both brands',()=>{
  for(const s of ['data-testid="compare-picker"','data-testid={testId}','navigate(comparisonPath(na, nb))','Compare a different pair of providers']) assert.ok(page.includes(s),s);
});
test('no fake winner badge or guarantee is inserted',()=>{
  assert.doesNotMatch(page,/winner badge|guaranteed winner|overall winner/i);
  assert.ok(page.includes('sharedCount.toLocaleString()'));
});

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const code=p=>readFileSync(resolve(root,p),'utf8');
const manifest=read('public/data/provider-states/manifest.json');

test('provider-state source inventory is national and limited to source-backed brand identities',()=>{
 assert.equal(manifest.schema,'fin.provider-state-manifest.v1');
 assert.equal(manifest.total_states,55);
 assert.equal(manifest.source_provider_state_pairs,330);
 assert.equal(manifest.source_index_candidates,287);
 assert.equal(manifest.index_candidates,257);
 assert.equal(manifest.territory_held_index_candidates,30);
 assert.equal(manifest.lookup_only,43);
 const branding=read('public/data/providers/consumer-brands.json').brands;
 for(const path of manifest.paths) {
  const m=path.match(/^\/providers\/([a-z0-9-]+)\/([a-z]{2})$/);
  assert.ok(m,`malformed provider-state path ${path}`);
  assert.ok(branding[m[1]],`unsupported consumer brand ${m[1]}`);
 }
});
test('every provider-state summary is reproducible from actual provider-city data',()=>{
 let eligible=0,lookup=0;
 for(const state of Object.keys(manifest.by_state)) {
  const joined=read(`public/data/provider-states/${state}.json`);
  const cities=read(`public/data/provider-cities/${state}.json`);
  assert.equal(joined.schema,'fin.provider-state-shard.v1');
  assert.equal(joined.state,state);
  for(const [brand,row] of Object.entries(joined.providers)) {
   assert.equal(row.brand_id,brand);
   assert.equal(row.state,state);
   assert.equal(row.retail_offer_verified,false);
   assert.equal(row.address_qualified_service,false);
   assert.equal(row.city_count,row.cities.length);
   for(const city of row.cities) {
    const underlying=cities.cities[city.city_slug]?.brands?.[brand];
    assert.ok(underlying,`missing ${state} ${city.city_slug} ${brand}`);
    assert.equal(underlying.index_candidate,true);
    assert.equal(underlying.reported_zip_count,city.reported_zip_count);
   }
   for(const contrast of row.within_city_variations) {
    const underlying=cities.cities[contrast.city_slug]?.brands?.[brand];
    assert.ok(underlying.reported_zips.includes(contrast.lower_zip));
    assert.ok(underlying.reported_zips.includes(contrast.higher_zip));
    assert.equal(contrast.source_period,'2025-12-31');
   }
   if(row.index_candidate){ eligible++;if(brand!=="spectrum"||state==="OH")assert.ok(manifest.paths.includes(`/providers/${brand}/${state.toLowerCase()}`)); }
   else lookup++;
  }
 }
 assert.equal(eligible,manifest.source_index_candidates);
 assert.equal(lookup,manifest.lookup_only);
});
test('provider-state research is routed for both client navigation and SSR',()=>{
 assert.match(code('src/App.js'),/providers\/:providerId\/:state/);
 assert.match(code('src/data/routeLoaders.js'),/providerState:\s*\(brand, st\)/);
 assert.match(code('src/data/routeLoaders.js'),/loaders\.providerState\(m\[1\],m\[2\]\)/);
 assert.match(code('src/ssr/entry-server.jsx'),/loader\.key\.startsWith\("providerState:"\)/);
 assert.match(code('src/pages/ProviderState/ProviderStatePage.jsx'),/noindex=\{!isIndexCandidate\}/);
 assert.match(code('src/pages/ProviderState/ProviderStatePage.jsx'),/data-testid="provider-state-source-comparisons"/);
});
test('national SEO publisher and keyword inventory own the same provider-state paths',()=>{
 const seo=read('reports/SEO_PUBLICATION_AUDIT.json');
 const q=read('reports/content-engine/KEYWORD_PAGE_OWNER_RECONCILIATION_QA.json');
 assert.equal(seo.totals.selectedProviderStates,256);
 assert.equal(seo.pathsByFamily.provider_state,256);
 assert.equal(q.route_family_counts.provider_state,256);
 assert.equal(q.current_route_owner_count, seo.totals.allSelectedPaths,'keyword ownership and SEO release must reconcile exactly');
 assert.equal(seo.publicationStatus,'SOURCE_INDEX_APPROVED_PENDING_RENDER_QA');
});

test('public R2 release compiler and Worker both include provider-state data safely',()=>{
  const worker=code('workers/fin-site-data/index.js');
  const compiler=code('scripts/prepare-public-r2-release.py');
  assert.ok(worker.includes('provider-states\\/(?:[A-Z]{2}|manifest)'));
  assert.match(compiler,/'provider-states'/);
});

test('state shopping cards link to evidence-qualified provider-state guides, not only generic profiles',()=>{
 const loader=code('src/data/routeLoaders.js');
 const page=code('src/pages/Area/AreaPages.jsx');
 assert.match(loader,/approvedProviderStateBrands=Object\.keys\(stateGuides\.providers\|\|\{\}\)/);assert.match(loader,/canonicalNavigation\.providerState\(id,st\)/);
 assert.match(page,/approvedProviderStateBrands\.includes\(b\.brandId\)/);
 assert.match(page,/approvedProviderStateBrands=\{res\.data\.approvedProviderStateBrands\}/);
});

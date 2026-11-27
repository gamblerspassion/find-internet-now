import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const x=JSON.parse(fs.readFileSync('public/data/seo/city-first-v1-candidate-manifest.json','utf8'));
test('city-first canonical plan includes exactly the agreed 40,480 unique paths',()=>{
 assert.equal(x.active,false);
 assert.equal(x.publish_to_public_sitemap,false);
 assert.equal(x.candidateTotal,40480);
 assert.equal(x.counts.city,26702);
 assert.equal(x.counts.zip,6563);
 assert.equal(x.counts.provider_city,6849);
 assert.equal(x.routes.length,40480);
 assert.equal(new Set(x.routes.map(r=>r.path)).size,x.routes.length);
 assert.ok(x.routes.every(r=>r.publication==='CANDIDATE_PENDING_CITY_FIRST_RENDER_AND_SEO_QA'));
});
test('the candidate manifest uses one city page as the canonical local center without mass redirecting old ZIPs',()=>{
 const routes=new Set(x.routes.map(r=>r.path));
 assert.ok(routes.has('/internet/oh/forest-park'));
 assert.ok(!routes.has('/zip/45240'));
 assert.ok(routes.has('/internet/oh/cincinnati'));
 assert.ok(routes.has('/zip/45202'));
 assert.equal(x.city_and_local_page_policy.new_neighborhood_urls,0);
 assert.equal(x.city_and_local_page_policy.one_residential_zip_allowed,true);
 assert.equal(x.city_and_local_page_policy.one_commercial_program_allowed,true);
});

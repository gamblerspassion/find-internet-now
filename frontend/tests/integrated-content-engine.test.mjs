import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isZipIndexEligible } from '../src/seo/indexEligibility.js';
const root = path.resolve(import.meta.dirname,'..');
const read = p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const txt = p=>fs.readFileSync(path.join(root,p),'utf8');
test('Research60 is individually triaged, never published as 60 automatic articles',()=>{
 const x=txt('reports/content-engine/RESEARCH60_IN_OUT_DECISIONS.csv').trim().split(/\r?\n/);
 assert.equal(x.length,61);
 for(const id of ['A29','A32','A34','A47','A52'])assert.match(x.find(r=>r.startsWith(id+',')),/HOLD_CROSS_PERIOD_CLAIMS/);
 for(const id of ['A39','A53'])assert.match(x.find(r=>r.startsWith(id+',')),/HOLD_EXTERNAL/);
});
test('ZIP decisions use real source findings, three independent companion questions, and dated research links',()=>{
 const shard=read('public/data/editorial/452.json'); const source=read('public/data/markets/452.json');
 const d=shard.pages['45240'];const market=source.markets['45240'];
 assert.equal(d.decision,'QUALITY_CANDIDATE');
 assert.ok(['geography','network','speed','alternatives'].includes(d.lead_topic));
 assert.ok(d.selected.some(x=>x.question_family==='speed'),'a source-backed speed comparison should appear among distinct questions');
 assert.equal(d.selected.length,4);
 assert.equal(new Set(d.selected.map(x=>x.question_family)).size,4);
 for(const item of d.selected)assert.ok(market.findings.some(f=>f.finding_id===item.finding_id));
 const v11=market.findings.find(f=>f.category==='V11_DOWNLOAD_COMPARISON');
 assert.ok(v11?.finding_id?.startsWith('v11_'),'native V11 evidence must survive bridge regeneration');
 assert.equal(v11.source_period,'2025-12-31');
 assert.ok(v11.evidence_refs.some(ref=>ref.startsWith('V11:2025-12-31:')));

 assert.deepEqual(d.comparison_provider_ids,['spectrum','altafiber']);
 assert.ok(d.research_links.includes('broadband-differences-across-neighboring-zips'));
 assert.equal(d.historical_prices_are_active_offers,false);
});
test('SEO route eligibility uses exact same source-backed editorial decision in page and publication audit',()=>{
 const manifest=read('reports/SEO_PUBLICATION_AUDIT.json');
 const audit=read('reports/content-engine/NATIONAL_INTEGRATED_CONTENT_AUDIT.json');
 assert.equal(audit.zip_examined,41730);
 assert.equal(manifest.totals.selectedZips,audit.decisions.QUALITY_CANDIDATE-manifest.heldReasons['zip:shopping_quality_hold']);
 assert.ok(manifest.heldReasons['zip:editorial_review']<=audit.decisions.EDITORIAL_REVIEW);
 const market=read('public/data/markets/452.json').markets['45240'];
 const e=read('public/data/editorial/452.json').pages['45240'];
 assert.equal(isZipIndexEligible({dataStatus:market.network_data_status,findings:market.findings},{index_candidate:true},e),true);
 assert.equal(isZipIndexEligible({dataStatus:market.network_data_status,findings:market.findings},{index_candidate:true},{...e,decision:'EDITORIAL_REVIEW'}),false);
 assert.match(txt('src/pages/Zip/ZipPage.jsx'),/isZipIndexEligible\(market, shoppingIntelligence, editorialDecision\)/);
 assert.match(txt('scripts/build-seo-publication.mjs'),/isZipIndexEligible\(\{dataStatus:rawRecord.network_data_status,findings:rawRecord.findings\},intelligence,decision\)/);
});
test('Keyword strategy joins two preserved historical inventories without inventing current organic volume',()=>{
 const a=read('reports/content-engine/KEYWORD_INTEGRATION_AUDIT.json');
 assert.equal(a.original_audited_rows,10856);
 assert.equal(a.r9_keyword_rows_from_33_sources,10926);
 assert.equal(a.crossmatched_with_r9,10854);
 assert.equal(a.archived_unmatched_row_count,72);
 assert.equal(a.current_volume_verified,false);
 assert.equal(a.new_unapproved_routes_created,0);
});

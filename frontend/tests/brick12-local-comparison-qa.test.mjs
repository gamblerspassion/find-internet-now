import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
test('All 26,958 Brick12 new local comparison claims passed original-source validation',()=>{
  const qa=read('reports/content-engine/BRICK12_NEW_COMPARISON_SOURCE_AUDIT.json');
  assert.equal(qa.status,'PASS');
  assert.deepEqual(qa.errors,[]);
  assert.equal(qa.zip_records_checked,41730);
  assert.equal(qa.source_contrast_claims_validated,26958);
  assert.ok(qa.same_period_same_denominator_required);
  assert.equal(qa.publication_approved,false);
});
test('Concrete local coverage comparisons preserve operator, evidence, and no unsupported price claim',()=>{
  const market=read('public/data/markets/060.json').markets['06066'];
  const f=market.findings.find(f=>f.category==='LOCAL_FIBER_CABLE_FOOTPRINT_GAP');
  assert.ok(f);
  assert.equal(f.measurements.fiber_network,'frontier');
  assert.equal(f.measurements.cable_network,'xfinity');
  assert.equal(f.measurements.fiber_pct,76.65);
  assert.equal(f.measurements.cable_pct,98.7);
  assert.equal(f.measurements.source_universe,8162);
  assert.ok(f.evidence_refs.some(r=>r.includes('2025-12-31')));
  assert.match(f.consumer_explanation,/address/i);
  assert.ok(!f.consumer_explanation.includes('$'));
});

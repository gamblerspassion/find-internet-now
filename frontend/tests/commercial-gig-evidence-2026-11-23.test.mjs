import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const shards = join(site, 'frontend/public/data/commercial-candidates');
const research = join(site, 'research_inputs/verified-partner-fcc-2026-11-23');
const manifest = JSON.parse(readFileSync(join(site, 'release-evidence/FIN_COMMERCIAL_GIG_EVIDENCE_INTEGRATION_MANIFEST_2026-11-23.json'), 'utf8'));
function csv(path) {
  const lines = readFileSync(path, 'utf8').trimEnd().split(/\r?\n/);
  const columns = lines.shift().split(',');
  // Fields before locality are unquoted names, and source metrics are all numeric.
  return lines.map(line => {
    const fields = line.split(',');
    return Object.fromEntries(columns.map((col, i) => [col, fields[i]]));
  });
}
const patch = csv(join(research,'FIN_NON_VERIZON_MISSING_GIG_EVIDENCE_808_SOURCE_PATCH.csv'));
const unverified = csv(join(research,'FIN_GIG_SPEED_UNVERIFIED_SITE_CANDIDATES_171.csv'));
const key = (provider, state, zip) => [provider,state,zip].join('|');
const expected = new Map(patch.map(r => [key(r.provider,r.state,r.zip),r]));
const reviews = new Set(unverified.map(r => key(r.provider,r.state,r.zip)));
const fileNames = readdirSync(shards).filter(x => /^\d{3}\.json$/.test(x)).sort();
const candidateCounts = new Map(), evidenceCounts = new Map();
const matched = new Set(), reviewed = new Set();
const protectedHash = createHash('sha256');
let total = 0, fios = 0;
for (const name of fileNames) {
  const obj = JSON.parse(readFileSync(join(shards,name),'utf8'));
  assert.equal(obj.schema, 'fin-commercial-candidates-v1');
  const protectedObj = structuredClone(obj);
  protectedHash.update(name+'\n');
  for (const [zip,m] of Object.entries(obj.markets)) {
    assert.equal(zip.length,5);
    for (let i=0; i<m.candidates.length; i++) {
      const c=m.candidates[i], p=protectedObj.markets[zip].candidates[i];
      total++; candidateCounts.set(c.provider,(candidateCounts.get(c.provider)||0)+1);
      const k=key(c.provider,m.state,zip);
      if (Object.hasOwn(c,'fcc_wired_1g_evidence')) {
        const e=c.fcc_wired_1g_evidence;
        assert.equal(e.address_qualified, false);
        assert.equal(e.sales_authorized_by_fcc, false);
        assert.ok(e.reported_location_count_1g>0 && e.max_advertised_download_mbps>=1000);
        evidenceCounts.set(c.provider,(evidenceCounts.get(c.provider)||0)+1);
        if(c.provider==='Verizon Fios') { fios++; assert.equal(e.fcc_provider_id, '131425'); }
      }
      if(expected.has(k)) {
        assert.ok(!matched.has(k),`Duplicate corrected candidate: ${k}`);
        matched.add(k);
        const r=expected.get(k), e=c.fcc_wired_1g_evidence;
        assert.ok(e,`Missing verified source evidence: ${k}`);
        assert.equal(e.reported_location_count_1g,Number(r.fcc_1g_reported_locations));
        assert.equal(e.reported_location_count_2g,Number(r.fcc_2g_reported_locations));
        assert.equal(e.pct_reported_locations_1g,Number(r.fcc_1g_reported_pct));
        assert.equal(e.max_advertised_download_mbps,Number(r.fcc_max_down_mbps));
      }
      if(reviews.has(k)) {
        assert.ok(!reviewed.has(k),`Duplicate speed review: ${k}`);
        reviewed.add(k);
        assert.equal(c.fcc_wired_1g_evidence,undefined,`Unverified candidate claimed FCC gig: ${k}`);
      }
      delete p.fcc_wired_1g_evidence;
    }
  }
  protectedHash.update(JSON.stringify(protectedObj)+'\n');
}

test('National original 116,678 candidate inventory and commercial shard counts are preserved', () => {
  assert.equal(fileNames.length,913);
  assert.equal(total,116678);
  assert.deepEqual(Object.fromEntries(candidateCounts),manifest.candidate_provider_counts);
});
test('All original candidate ordering, status, links, technology and non-evidence fields are unchanged',()=>{
  assert.equal(protectedHash.digest('hex'),manifest.protected_fields_baseline_sha256);
});
test('Exactly 808 previously missing non-Fios wired gigabit records now have strict FCC evidence',()=>{
  assert.equal(expected.size,808);
  assert.equal(matched.size,808);
  for(const [provider,count] of Object.entries(manifest.other_partner_breakdown))
    assert.equal(evidenceCounts.get(provider),count,provider);
});
test('Verizon Fios original 1,609 candidates have only provider 131425 FCC evidence',()=>{
  assert.equal(fios,1609);
  assert.equal(evidenceCounts.get('Verizon Fios'),1609);
});
test('171 T-Mobile Fiber strict-gigabit-unverified candidates remain unconfirmed and order paths unchanged',()=>{
  assert.equal(reviews.size,171);
  assert.equal(reviewed.size,171);
});
test('No unapproved network-only Spectrum/Xfinity ZIPs were added from the wider FCC data',()=>{
  assert.equal(candidateCounts.get('Spectrum'),190);
  assert.equal(candidateCounts.get('Xfinity'),1074);
});
test('Wireless and satellite candidates are not falsely labeled wired gigabit',()=>{
  for(const name of ['Starlink','AT&T Internet Air','T-Mobile Home Internet'])
    assert.equal(evidenceCounts.has(name),false,name);
});

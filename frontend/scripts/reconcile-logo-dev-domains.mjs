/**
 * Optional logo.dev company-domain reconciliation (offline batch, NOT web runtime).
 * Use a freshly rotated SECRET key only in LOGO_DEV_SECRET_KEY in your shell.
 * No secret is written to the output, logs, or browser. Uncertain results stay in
 * a review queue; they are never auto-assigned as a brand logo.
 *
 * Examples:
 *   LOGO_DEV_SECRET_KEY=... node scripts/reconcile-logo-dev-domains.mjs --limit=100
 *   LOGO_DEV_SECRET_KEY=... node scripts/reconcile-logo-dev-domains.mjs --limit=500
 *
 * The output is a review file in reports, not an automatic public mapping.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLogoBrand, safeDomain, KNOWN_DOMAINS, logoDevImage } from '../src/data/providers/logoDev.mjs';

const self = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(self, '..');
const args = process.argv.slice(2);
const limit = Math.max(1, Math.min(2000, Number(args.find(a => a.startsWith('--limit='))?.split('=')[1] || 100)));
const secret = process.env.LOGO_DEV_SECRET_KEY || '';
const dry = args.includes('--dry-run');
if (!dry && !/^sk_[a-zA-Z0-9_-]+$/.test(secret)) {
  console.error('Set LOGO_DEV_SECRET_KEY privately after rotating the exposed secret; use --dry-run for inventory only.');
  process.exit(2);
}
const registry = JSON.parse(fs.readFileSync(path.join(frontend, 'public/data/providers/registry.json'), 'utf8')).providers;
const cleaned = n => normalizeLogoBrand(n).replace(/\b(incorporated|inc|llc|ltd|corp|corporation|co|company|holdings|group|communications|communication)\b/g, '').replace(/[^a-z0-9]+/g,' ').trim();
const candidates = Object.entries(registry)
 .filter(([id, p]) => !p.logo_url && p.name && !KNOWN_DOMAINS[normalizeLogoBrand(p.name)])
 .sort((a,b) => (Number(b[1].market_zip_count)||0) - (Number(a[1].market_zip_count)||0));
const reviewed = [];
let calls=0;
for (const [id,p] of candidates.slice(0, limit)) {
  if (dry) { reviewed.push({ id, name:p.name, coveredZipMarkets:p.market_zip_count, result:'needs_api_lookup' }); continue; }
  const query = new URLSearchParams({q:p.name,method:'match',limit:'5'});
  let data=[];
  let error='';
  try {
    const r=await fetch(`https://api.logo.dev/v2/search?${query}`,{headers:{Authorization:`Bearer ${secret}`}});
    calls++;
    if (!r.ok) { error=`HTTP ${r.status}`; if ([401,402,429].includes(r.status)) break; }
    else data=(await r.json()).data || [];
  } catch(e) { error=e.message; }
  const matches = data.filter(item=>safeDomain(item.domain) && (cleaned(item.name)===cleaned(p.name) || normalizeLogoBrand(item.name)===normalizeLogoBrand(p.name)));
  reviewed.push({ id, name:p.name, coveredZipMarkets:p.market_zip_count,
    result:matches.length === 1 ? 'exact_name_candidate_review' : 'manual_review',
    suggestedDomain:matches.length===1?matches[0].domain:null,
    possibilities:data.map(x=>({name:x.name,domain:x.domain})).slice(0,5), ...(error?{error}:{}) });
  // Avoid rate spikes even if multiple scripts run.
  await new Promise(resolve=>setTimeout(resolve,125));
}
const target = path.join(frontend, 'reports', 'logo-dev-domain-reconciliation.json');
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.writeFileSync(target, JSON.stringify({generatedAt:new Date().toISOString(),status:dry?'dry_run':'needs_human_brand_review',totalRegistryProviders:Object.keys(registry).length,considered:candidates.length,checked:reviewed.length,apiCalls:calls,rows:reviewed},null,2));
console.log(JSON.stringify({out:target,status:dry?'dry_run':'needs_human_brand_review',considered:candidates.length,checked:reviewed.length,apiCalls:calls},null,2));

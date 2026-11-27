/** Offline registry-first logo inventory; never makes a network request. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { logoDevImage, KNOWN_DOMAINS, normalizeLogoBrand, logoDevEnabled } from '../src/data/providers/logoDev.mjs';
const frontend=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const registry=JSON.parse(fs.readFileSync(path.join(frontend,'public/data/providers/registry.json'),'utf8')).providers;
const brands=JSON.parse(fs.readFileSync(path.join(frontend,'public/data/providers/consumer-brands.json'),'utf8')).brands;
const records=[];
for(const [id,p] of Object.entries(registry)){
  const local=Boolean(p.logo_url);
  const domain=KNOWN_DOMAINS[normalizeLogoBrand(p.name)] || '';
  const remote=logoDevImage({id,name:p.name,website:p.website});
  const method=local?'local_asset': remote?(domain||(/(?<![a-zA-Z])\w+\./.test(p.website||''))?'known_domain':'name_lookup'):'initials';
  records.push({id,name:p.name,zipMarkets:Number(p.market_zip_count)||0,method,logoCandidate:local?p.logo_url:remote?remote.replace(/token=[^&]+/,'token=REDACTED'):'',domainVerified:local?'local':'not_live_checked'});
}
const counts={};for(const r of records)counts[r.method]=(counts[r.method]||0)+1;
const report={source:'frontend/public/data/providers/registry.json',registryRecords:records.length,distinctNames:new Set(records.map(r=>normalizeLogoBrand(r.name))).size,consumerBrands:Object.keys(brands).length,counts,note:'Remote candidates are NOT confirmed working logos. CDN verification was unavailable; name lookups may require review.',topMissingLocal:records.filter(r=>r.method!=='local_asset').sort((a,b)=>b.zipMarkets-a.zipMarkets).slice(0,300)};
const outfile=path.join(frontend,'reports','PROVIDER_LOGO_DEV_COVERAGE_AUDIT_2026-11-17.json');
fs.writeFileSync(outfile,JSON.stringify(report,null,2));
console.log(JSON.stringify({file:outfile,...Object.fromEntries(Object.entries(report).filter(([k])=>!['topMissingLocal'].includes(k)))},null,2));
